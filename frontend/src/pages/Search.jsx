import { ALL_PLACES } from '../data/geo';
import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import AnimatedPage from '../components/AnimatedPage';
import PageHeader from '../components/PageHeader';
import { SkeletonCard } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCategories, useFavorites } from '../hooks/useApi';
import { getCategoryIcon } from '../utils/iconHelper';

const BADGE_COLOR = {
  vert: 'bg-vert-soft text-vert',
  sun: 'bg-sun-soft text-navy',
  bordeaux: 'bg-bordeaux-soft text-bordeaux',
};

const Search = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();
  const { favIds, toggle: toggleFav } = useFavorites();
  const { categories, isLoading: categoriesLoading, skeletonKey: categoriesSkeleton } = useCategories();
  const [artisans, setArtisans] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedCat, setSelectedCat] = useState(searchParams.get('category_id') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [minRating, setMinRating] = useState(searchParams.get('rating') || '0');
  const [minExp, setMinExp] = useState(searchParams.get('experience') || '0');
  const [verified, setVerified] = useState(searchParams.get('verified') === 'true');
  const [available, setAvailable] = useState(searchParams.get('available') === 'true');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  // Recherche vocale (Web Speech API, fr-FR)
  const recognitionRef = useRef(null);
  const [listening, setListening] = useState(false);
  const voiceSupported = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const toggleVoice = () => {
    if (!voiceSupported) { toast("La recherche vocale n'est pas supportée par ce navigateur.", 'info'); return; }
    if (listening) { try { recognitionRef.current?.stop(); } catch { /* déjà arrêtée */ } return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = 'fr-FR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript || '';
      if (text) { setSearchQuery(text); toast(`Recherche vocale : « ${text} »`, 'success'); }
    };
    rec.onerror = (ev) => {
      toast(ev.error === 'not-allowed' ? "Microphone refusé : autorisez l'accès au micro." : 'La recherche vocale a échoué.', 'error');
      setListening(false);
    };
    rec.onend = () => setListening(false);
    rec.start();
    setListening(true);
  };
  const [sort, setSort] = useState(searchParams.get('sort') || '');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeCount = [selectedCat, city.trim(), Number(minRating) > 0, Number(minExp) > 0, verified, available, searchQuery.trim(), sort].filter(Boolean).length;

  // Charger les artisans selon les filtres
  useEffect(() => {
    const fetchArtisans = async () => {
      // Note: récupération artisanale via l'API directe pour la pagination
      // Les hooks useApi couvrent les cas simples ; les listes paginées utilisent
      // l'API directe avec gestion loading locale.
      if (true) {
        // TODO: Remplacer par un hook useArtisansPagination quand disponible
        const params = {
          page,
          category_id: searchParams.get('category_id') || undefined,
          city: searchParams.get('city') || undefined,
          rating: searchParams.get('rating') || undefined,
          experience: searchParams.get('experience') || undefined,
          verified: searchParams.get('verified') || undefined,
          available: searchParams.get('available') || undefined,
          search: searchParams.get('search') || undefined,
          sort: searchParams.get('sort') || undefined,
        };

        // Supprimer les clés indéfinies
        Object.keys(params).forEach(key => params[key] === undefined && delete params[key]);

        // Utilisation directe de l'API pour la pagination lourde
        // TODO: extraire en useArtisansPagination plus tard
        const apiRef = window.__desbyApi || (() => import('../services/api'));
        import('../services/api').then((mod) => {
          const api2 = mod.default;
          api2.get('/artisans', { params }).then((response) => {
            setArtisans(response.data.artisans.data);
            setTotalPages(response.data.artisans.last_page);
            setTotal(response.data.artisans.total ?? response.data.artisans.data.length);
          }).catch((e) => {
            console.error("Erreur de récupération des artisans", e);
          });
        });
      }
    };
    fetchArtisans();
  }, [searchParams, page]);

  // 2. Pousse les filtres dans l'URL (debounce 400 ms) — les résultats se (ré)actualisent en direct
  const skipPush = useRef(true);
  useEffect(() => {
    if (skipPush.current) { skipPush.current = false; return undefined; }
    const t = setTimeout(() => {
      const params = {};
      if (selectedCat) params.category_id = selectedCat;
      if (city) params.city = city;
      if (minRating !== '0') params.rating = minRating;
      if (minExp !== '0') params.experience = minExp;
      if (verified) params.verified = 'true';
      if (available) params.available = 'true';
      if (searchQuery) params.search = searchQuery;
      if (sort) params.sort = sort;
      setSearchParams(params, { replace: true });
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [selectedCat, city, minRating, minExp, verified, available, searchQuery, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  // Application immédiate (bouton)
  const applyFilters = () => {
    const params = {};
    if (selectedCat) params.category_id = selectedCat;
    if (city) params.city = city;
    if (minRating !== '0') params.rating = minRating;
    if (minExp !== '0') params.experience = minExp;
    if (verified) params.verified = 'true';
    if (available) params.available = 'true';
    if (searchQuery) params.search = searchQuery;
    if (sort) params.sort = sort;

    setSearchParams(params, { replace: true });
    setPage(1);
  };

  const handleClearFilters = () => {
    setSelectedCat('');
    setCity('');
    setMinRating('0');
    setMinExp('0');
    setVerified(false);
    setAvailable(false);
    setSearchQuery('');
    setSort('');
    setSearchParams({});
    setPage(1);
  };

  return (
    <AnimatedPage>
      <PageHeader eyebrow="Annuaire" title="Trouver un technicien" subtitle="Filtrez par métier, commune, note et expérience pour trouver le bon professionnel." icons={['fa-magnifying-glass', 'fa-location-dot', 'fa-star']} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col lg:flex-row gap-8">
        
        {/* Barre latérale des filtres */}
        <aside className="w-full lg:w-72 shrink-0 lg:sticky lg:top-28 h-fit">
          {/* Mobile : le panneau se déplace */}
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="lg:hidden w-full flex items-center justify-between bg-white rounded-2xl shadow-soft px-5 py-4 font-heading font-bold text-lg"
            aria-expanded={filtersOpen}
          >
            <span className="flex items-center gap-3"><i className="fa-solid fa-sliders text-bordeaux"></i>Filtres{activeCount > 0 && <span className="h-6 min-w-[1.5rem] px-1.5 rounded-full bg-bordeaux text-white text-xs font-bold flex items-center justify-center">{activeCount}</span>}</span>
            <i className={`fa-solid fa-chevron-down text-sm text-navy/40 transition-transform duration-300 ${filtersOpen ? 'rotate-180' : ''}`}></i>
          </button>

          <form
            onSubmit={(e) => { e.preventDefault(); applyFilters(); setFiltersOpen(false); }}
            className={`${filtersOpen ? 'block' : 'hidden'} lg:block mt-3 lg:mt-0 bg-white rounded-3xl shadow-card border border-navy/5 overflow-hidden`}
          >
            {/* En-tête */}
            <div className="flex items-center justify-between px-6 py-5 bg-vert-pale border-b border-navy/5">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-xl bg-bordeaux text-white flex items-center justify-center"><i className="fa-solid fa-sliders"></i></span>
                <div>
                  <h2 className="font-heading text-xl font-bold leading-tight">Filtres</h2>
                  <p className="text-xs text-navy/45">{activeCount > 0 ? `${activeCount} actif${activeCount > 1 ? 's' : ''}` : 'Affinez votre recherche'}</p>
                </div>
              </div>
              {activeCount > 0 && (
                <button type="button" onClick={handleClearFilters} className="text-xs font-bold text-bordeaux hover:bg-bordeaux hover:text-white px-3 py-1.5 rounded-full transition-colors">
                  Effacer
                </button>
              )}
            </div>

            <div className="p-6 space-y-7">
              {/* Recherche texte */}
              <div>
                <label className="filter-label" htmlFor="f-search">Recherche</label>
                <div className="relative">
                  <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-navy/30 text-sm"></i>
                  <input id="f-search" type="text" placeholder="Nom, spécialité…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="input-field !pl-11 !pr-10 !py-2.5 text-sm" />
                  {voiceSupported && (
                    <button type="button" onClick={toggleVoice} aria-pressed={listening} aria-label={listening ? 'Arrêter la dictée' : 'Recherche vocale'} title={listening ? 'Arrêter la dictée' : 'Dicter votre recherche'} className={`absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full flex items-center justify-center transition-all ${listening ? 'bg-bordeaux text-white shadow-glow animate-pulse' : 'text-navy/40 hover:text-bordeaux hover:bg-bordeaux-soft'}`}>
                      <i className={`fa-solid ${listening ? 'fa-stop' : 'fa-microphone'} text-sm`}></i>
                    </button>
                  )}
                </div>
              </div>

              {/* Métier : pastilles */}
              <div>
                <label className="filter-label">Métier</label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const on = String(selectedCat) === String(cat.id);
                    return (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => setSelectedCat(on ? '' : String(cat.id))}
                        className={`inline-flex items-center gap-2 pl-2.5 pr-3.5 py-2 rounded-full text-xs font-bold border-2 transition-all duration-300 active:scale-95 ${on ? 'bg-bordeaux border-bordeaux text-white shadow-soft' : 'border-navy/10 text-navy/70 hover:border-bordeaux/50 hover:text-bordeaux'}`}
                        aria-pressed={on}
                      >
                        <span className={`text-[11px] ${on ? 'text-white' : 'text-bordeaux'}`}>{getCategoryIcon(cat.icon)}</span>{cat.name}
                      </button>
                    );
                  })}
                  {categories.length === 0 && [...Array(5)].map((_, i) => <span key={i} className="h-8 w-20 rounded-full bg-vert-soft animate-pulse"></span>)}
                </div>
              </div>

              {/* Localisation */}
              <div>
                <label className="filter-label" htmlFor="f-city">Ville / commune</label>
                <div className="relative">
                  <i className="fa-solid fa-location-dot absolute left-4 top-1/2 -translate-y-1/2 text-vert text-sm"></i>
                  <input id="f-city" list="city-suggestions" type="text" placeholder="Cocody, Bouaké…" value={city} onChange={(e) => setCity(e.target.value)} className="input-field !pl-11 !py-2.5 text-sm" />
                </div>
              </div>

              {/* Note minimale : étoiles cliquables */}
              <div>
                <div className="flex items-center justify-between"><label className="filter-label !mb-0">Note minimale</label><span className="text-xs font-bold text-bordeaux">{Number(minRating) > 0 ? `${minRating} et plus` : 'Toutes'}</span></div>
                <div className="flex gap-1 mt-2.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} onClick={() => setMinRating(Number(minRating) === n ? '0' : String(n))} className="text-2xl transition-transform hover:scale-125 active:scale-90" aria-label={`${n} étoile${n > 1 ? 's' : ''} minimum`}>
                      <i className={`fa-solid fa-star ${n <= Number(minRating) ? 'text-sun' : 'text-navy/15'}`}></i>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-navy/35 mt-1.5 pl-1">Années d'expérience minimum</p>
              </div>

              {/* Expérience : segments */}
              <div>
                <label className="filter-label">Expérience</label>
                <div className="grid grid-cols-5 gap-1 p-1 bg-vert-pale rounded-full">
                  {[['0', 'Tous'], ['1', '1+'], ['3', '3+'], ['5', '5+'], ['10', '10+']].map(([v, l]) => (
                    <button type="button" key={v} onClick={() => setMinExp(v)} className={`py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${minExp === v ? 'bg-bordeaux text-white shadow-soft' : 'text-navy/50 hover:text-navy'}`}>{l}</button>
                  ))}
                </div>
                <p className="text-[11px] text-navy/35 mt-1.5 pl-1">Années d'expérience minimum</p>
              </div>

              {/* Vérifiés : interrupteur */}
              <button type="button" onClick={() => setVerified(!verified)} className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border-2 text-left transition-colors ${verified ? 'border-vert bg-vert-soft/60' : 'border-navy/10 hover:border-vert/40'}`} role="switch" aria-checked={verified}>
                <span className={`h-9 w-9 rounded-xl flex items-center justify-center text-sm transition-colors ${verified ? 'bg-vert text-white' : 'bg-vert-soft text-vert'}`}><i className="fa-solid fa-circle-check"></i></span>
                <span className="flex-1"><span className="block text-sm font-bold">Techniciens vérifiés</span><span className="block text-[11px] text-navy/45">Dossier validé par Desby</span></span>
                <span className={`relative h-6 w-11 rounded-full transition-colors duration-300 ${verified ? 'bg-vert' : 'bg-navy/20'}`}>
                  <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${verified ? 'right-0.5' : 'left-0.5'}`} />
                </span>
              </button>

              {/* Disponibilité en direct : interrupteur */}
              <button type="button" onClick={() => setAvailable(!available)} className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border-2 text-left transition-colors ${available ? 'border-vert bg-vert-soft/60' : 'border-navy/10 hover:border-vert/40'}`} role="switch" aria-checked={available}>
                <span className={`h-9 w-9 rounded-xl flex items-center justify-center text-sm transition-colors ${available ? 'bg-vert text-white' : 'bg-vert-soft text-vert'}`}><i className="fa-solid fa-signal"></i></span>
                <span className="flex-1"><span className="block text-sm font-bold">Disponibles maintenant</span><span className="block text-[11px] text-navy/45">Techniciens en ligne, prêts à intervenir</span></span>
                <span className={`relative h-6 w-11 rounded-full transition-colors duration-300 ${available ? 'bg-vert' : 'bg-navy/20'}`}>
                  <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${available ? 'right-0.5' : 'left-0.5'}`} />
                </span>
              </button>

              {/* Tri */}
              <div>
                <label className="filter-label" htmlFor="f-sort">Trier par</label>
                <div className="relative">
                  <i className="fa-solid fa-arrow-down-wide-short absolute left-4 top-1/2 -translate-y-1/2 text-navy/30 text-sm pointer-events-none"></i>
                  <select id="f-sort" value={sort} onChange={(e) => setSort(e.target.value)} className="input-field !pl-11 !py-2.5 text-sm appearance-none cursor-pointer">
                    <option value="">Recommandés</option>
                    <option value="rating">Meilleures notes</option>
                    <option value="experience">Plus d'expérience</option>
                    <option value="price_asc">Tarif croissant</option>
                    <option value="price_desc">Tarif décroissant</option>
                  </select>
                  <i className="fa-solid fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-navy/30 text-xs pointer-events-none"></i>
                </div>
              </div>
            </div>

            <div className="px-6 py-5 bg-vert-pale border-t border-navy/5">
              <button type="submit" className="btn-primary w-full !py-3"><i className="fa-solid fa-magnifying-glass"></i> Afficher les résultats</button>
            </div>
          </form>
        </aside>

        {/* Liste des résultats */}
        <section className="flex-grow space-y-6">
          <div className="flex justify-between items-center bg-white p-4 rounded-md border border-vert-soft shadow-soft">
            <div className="text-sm font-semibold text-navy">
              {categoriesLoading ? 'Chargement des métiers...' : `${total} technicien(s) trouvé(s)`}
            </div>
          </div>

          {categoriesLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => <SkeletonCard key={i} lines={3} />)}
            </div>
          ) : artisans.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {artisans.map((artisan, idx) => (
                <motion.div
                  key={artisan.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: idx * 0.04 }}
                  whileHover={{ y: -6, scale: 1.02, boxShadow: '0 12px 30px rgba(0,0,0,0.06)' }}
                  whileTap={{ scale: 0.98 }}
                  className="card card-accent group border border-vert-soft flex flex-col justify-between p-6 bg-white relative"
                >
                  {user?.role === 'client' && (
                    <button onClick={(e) => toggleFav(e, artisan.user_id)} className={`absolute top-3 left-3 h-9 w-9 rounded-full z-10 transition-all active:scale-90 ${favIds.includes(artisan.user_id) ? 'bg-bordeaux text-white' : 'bg-white text-navy/40 shadow-soft hover:text-bordeaux'}`} aria-label="Favori">
                      <i className={`fa-${favIds.includes(artisan.user_id) ? 'solid' : 'regular'} fa-heart`}></i>
                    </button>
                  )}
                  {/* Premium indicator */}
                  {artisan.user?.subscription?.plan && artisan.user.subscription.plan !== 'free' && (
                    <span className="absolute top-3 right-3 bg-bordeaux text-white px-2 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider flex items-center">
                      <i className="fa-solid fa-crown mr-1 text-sun"></i> {artisan.user.subscription.plan}
                    </span>
                  )}

                  <div className="space-y-4">
                    {/* Header info */}
                    <div className="flex items-center space-x-3">
                      {artisan.user?.avatar ? (
                        <img
                          src={artisan.user.avatar}
                          alt="Avatar"
                          className="h-12 w-12 rounded-full border border-bordeaux/20 object-cover shrink-0"
                        />
                      ) : (
                        <div className="h-12 w-12 bg-vert-soft rounded-full flex items-center justify-center font-bold text-navy tracking-wider border border-vert-line shrink-0">
                          {artisan.user.first_name[0]}{artisan.user.last_name[0]}
                        </div>
                      )}
                      <div>
                        <h4 className="font-heading text-lg font-bold text-navy leading-tight">
                          {artisan.user.first_name} {artisan.user.last_name}
                        </h4>
                        <div className="flex items-center space-x-1.5 mt-0.5">
                          <span className="text-xs text-navy/60 font-medium">
                            {artisan.categories?.[0]?.name || 'Technicien'}
                          </span>
                          {artisan.verification_status === 'verified' && (
                            <span className="text-[10px] bg-vert/10 text-vert font-bold px-1.5 py-0.5 rounded-full">
                              Vérifié
                            </span>
                          )}
                          {artisan.available_now && (
                            <span className="text-[10px] bg-vert text-white font-bold px-1.5 py-0.5 flex items-center gap-1">
                              <span className="h-1.5 w-1.5 rounded-full bg-white"></span>Disponible
                            </span>
                          )}
                        </div>
                        {artisan.badges?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {artisan.badges.map((b) => (
                              <span key={b.code} className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${BADGE_COLOR[b.color] || 'bg-navy/5 text-navy'}`}>
                                <i className={`fa-solid ${b.icon}`}></i> {b.label}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bio */}
                    <p className="text-xs text-navy/60 line-clamp-3 leading-relaxed">
                      {artisan.bio || 'Aucune biographie fournie.'}
                    </p>

                    {/* Meta information */}
                    <div className="flex justify-between items-center text-xs text-navy/70 pt-2 border-t border-vert-soft">
                      <div className="flex items-center">
                        <i className="fa-solid fa-star text-sun mr-1"></i>
                        <span className="font-bold mr-1">{artisan.average_rating}</span>
                        <span className="text-navy/45">({artisan.total_reviews})</span>
                      </div>
                      <div className="flex items-center">
                        <i className="fa-solid fa-location-dot text-bordeaux mr-1"></i>
                        <strong>{artisan.user.city || 'Abidjan'}</strong>
                      </div>
                    </div>
                  </div>

                  {artisan.guarantee && (
                    <div className="mt-4 flex items-center gap-2 px-3 py-2 rounded-xl bg-sun-soft text-navy text-[11px] font-bold">
                      <i className="fa-solid fa-shield-halved text-bordeaux"></i>
                      Intervention garantie 30 jours
                    </div>
                  )}

                  <div className="pt-4">
                    <Link to={`/artisans/${artisan.user_id}`} className="btn-primary w-full py-2 block text-center rounded-md font-semibold text-xs">
                      Voir le Profil
                    </Link>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="bg-white p-12 text-center rounded-md border border-vert-soft shadow-soft text-navy/45 space-y-2">
              <i className="fa-solid fa-magnifying-glass text-4xl text-bordeaux/60 animate-float"></i>
              <h3 className="font-heading text-2xl font-bold text-navy">Aucun technicien trouvé</h3>
              <p className="text-sm text-navy/45">Essayez de modifier vos filtres ou de faire une recherche plus large.</p>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center space-x-2 pt-6">
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i + 1)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-all duration-300 ${
                    page === i + 1
                      ? 'bg-bordeaux border-bordeaux text-white shadow-soft'
                      : 'bg-white border-vert-soft text-navy hover:bg-vert-soft'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </section>
        </div>
      </div>
    </AnimatedPage>
  );
};

export default Search;