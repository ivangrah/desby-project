import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

// Masque un numéro pour les visiteurs non autorisés : +225 07 47 •• •• ••
const maskPhone = (phone) => {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return '••••••';
  const prefix = phone.slice(0, 6);
  return `${prefix} •• •• ••`;
};
import { useToast } from '../context/ToastContext';
import { useFavorites, useApi } from '../hooks/useApi';
import { Skeleton } from '../components/ui/Skeleton';
import NotFound from './errors/NotFound';
import { gsap } from 'gsap';

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const TABS = [['about', 'À propos'], ['portfolio', 'Portfolio'], ['pricing', 'Tarifs'], ['reviews', 'Avis']];
const CRITERIA = [['punctuality_rating', 'Ponctualité'], ['quality_rating', 'Qualité'], ['value_rating', 'Prix'], ['communication_rating', 'Communication']];

const toDateInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

const Stars = ({ n }) => <span className="text-sun">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={`fa-${i <= Math.round(n) ? 'solid' : 'regular'} fa-star text-sm`}></i>)}</span>;

let api2 = null; // cache du module api chargé dynamiquement

const initApi = async () => {
  const mod = await import('../services/api');
  api2 = mod.default;
};

// Démarrer une conversation avec l'artisan (ouvre la messagerie)
const startConversation = async (artisanUserId, navigate, toast) => {
  try {
    const r = await api2.post('/conversations/start', { user_id: artisanUserId });
    toast('Conversation ouverte.', 'success');
    navigate(`/dashboard/messages?with=${artisanUserId}`);
  } catch (err) {
    if (err?.response?.status === 403) {
      toast('Votre identité doit être vérifiée pour discuter.', 'error');
    } else {
      toast('Impossible de démarrer la discussion.', 'error');
    }
  }
};

const ArtisanProfile = () => {
  const { id } = useParams();
  const { isAuthenticated, user: me } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [artisan, setArtisan] = useState(null);
  const [state, setState] = useState('loading'); // loading | ok | missing
  const [tab, setTab] = useState('about');
  const [isFav, setIsFav] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [pfFilter, setPfFilter] = useState('');

  // Réservation
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ category_id: '', description: '', address: '', date: '', time: '', price: '' });
  const [slots, setSlots] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Proposer un prix
  const [priceOpen, setPriceOpen] = useState(false);
  const [priceSaving, setPriceSaving] = useState(false);
  const [openBookings, setOpenBookings] = useState([]);
  const [offer, setOffer] = useState({ amount: '', booking_id: '', note: '' });

  const isClient = me?.role === 'client';
  const canAct = !me || isClient;

  // ─── Récupération de l'artisan ───
  const { data: artisanData, isLoading: artisanLoading, refresh: refreshArtisan } = useApi();
  useEffect(() => {
    if (!id) return;
    initApi().then(() => {
      artisanLoading && setState('loading');
      api2.get(`/artisans/${id}`).then(
        (res) => { setArtisan(res.data.artisan); setForm((f) => ({ ...f, category_id: res.data.artisan.categories?.[0]?.id || '' })); setState('ok'); }
      ).catch((e) => setState(e.response?.status === 404 ? 'missing' : 'error'));
    });
  }, [id, artisanLoading]);

  // ─── Favoris ───
  const { favIds, toggle: toggleFav, skeletonKey: favSkeleton } = useFavorites();
  useEffect(() => {
    if (!isClient || !artisan) return;
  }, [isClient, artisan]);

  useEffect(() => {
    if (!artisan || !isClient) { setIsFav(false); return; }
    setIsFav(!!favIds?.includes(artisan.user_id));
  }, [artisan, favIds, isClient]);

  const handleToggleFav = async () => {
    if (!isClient) { navigate('/login'); return; }
    setIsFav((prev) => !prev);
    try {
      await toggleFav(artisan.user_id);
      toast(isFav ? 'Retiré des favoris.' : 'Ajouté aux favoris.', 'success');
    } catch (err) {
      setIsFav((prev) => !prev);
      toast('Impossible de mettre à jour les favoris.', 'error');
    }
  };

  // Lightbox : navigation au clavier (flèches + Échap)
  useEffect(() => {
    if (!lightbox) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowLeft') setLightbox((lb) => lb && { ...lb, index: (lb.index - 1 + lb.images.length) % lb.images.length });
      if (e.key === 'ArrowRight') setLightbox((lb) => lb && { ...lb, index: (lb.index + 1) % lb.images.length });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  // Créneaux libres du jour choisi
  useEffect(() => {
    if (!form.date || !artisan) return;
    setLoadingSlots(true);
    setForm((f) => ({ ...f, time: '' }));
    api2.get(`/artisans/${artisan.user_id}/slots`, { params: { date: form.date } })
      .then((r) => setSlots(r.data.slots))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [form.date, artisan]);

  // ─── Proposer un prix / Réserver ───
  const handlePriceSubmit = async (e) => {
    e.preventDefault();
    if (!form.description || form.description.trim().length < 10) {
      toast('Décrivez votre besoin (au moins 10 caractères).', 'error');
      return;
    }
    if (!form.address || !form.date || !form.time) {
      toast('Date, heure et adresse sont obligatoires.', 'error');
      return;
    }
    setPriceSaving(true);
    try {
      const scheduledAt = `${form.date}T${form.time}`;
      const r = await api2.post('/bookings', {
        artisan_id: artisan.user_id,
        category_id: form.category_id,
        description: form.description,
        address: form.address,
        scheduled_at: scheduledAt,
        estimated_price: form.price ? Number(form.price) : undefined,
      });
      setOffer(r.data);
      setPriceOpen(false);
      setOpen(false);
      toast(r.data.message || 'Proposition envoyée !', 'success');
    } catch (err) {
      toast(err?.response?.data?.message || 'Erreur lors de la proposition de prix', 'error');
    } finally {
      setPriceSaving(false);
    }
  };

  // ─── Onglets ───
  const switchTab = (newTab) => {
    setTab(newTab);
  };

  // ─── Stars ───
  const renderStars = (rating) => (
    <span className="text-sun">
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={`fa-${i <= Math.round(rating) ? 'solid' : 'regular'} fa-star text-sm`}></i>
      ))}
    </span>
  );

  return (
    <section id="artisan-profile" className="brand-surface-bordeaux bg-bordeaux text-white">
      <div className="max-w-6xl mx-auto px-6 py-20 lg:py-24 relative z-10">
        {/* En-tête artiste */}
        {!artisan ? (
          state === 'missing' ? (
            <NotFound />
          ) : state === 'error' ? (
            <div className="text-center py-20">
              <p className="text-white/65">Impossible de charger le profil.</p>
              <button onClick={() => refreshArtisan()} className="btn-primary mt-4">Réessayer</button>
            </div>
          ) : (
            <div className="text-center py-20">
              <Skeleton className="h-64 w-32 mx-auto mb-4" />
              <Skeleton className="h-6 w-4/5 mx-auto mb-2" />
              <Skeleton className="h-6 w-3/4 mx-auto mb-2" />
            </div>
          )
        ) : (
          <>
            {/* ===== Profil « CV » : photo complète + informations ===== */}
            <div className="grid lg:grid-cols-12 gap-6 mb-6">
              {/* Colonne photo (gauche) */}
              <div className="lg:col-span-4 relative rounded-3xl overflow-hidden bg-navy shadow-card border border-navy/10 min-h-[26rem] sm:min-h-[30rem] flex flex-col">
                {artisan.user?.avatar ? (
                  <img
                    src={artisan.user.avatar}
                    alt={artisan.user?.first_name}
                    className="absolute inset-0 h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-navy">
                    <span className="font-heading text-7xl font-extrabold text-white/90">{artisan.user?.first_name?.[0]}{artisan.user?.last_name?.[0]}</span>
                  </div>
                )}
                {/* Voile bas : lisibilité du nom */}
                <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-navy/95 via-navy/55 to-transparent" />
                {/* Badge vérifié flottant */}
                {artisan.verification_status === 'verified' && (
                  <span className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-vert px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-glow"><i className="fa-solid fa-shield-halved"></i>Vérifié</span>
                )}
                <div className="relative mt-auto p-6 text-white">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sun">Technicien Desby</p>
                  <h2 className="font-heading text-3xl sm:text-4xl font-extrabold leading-[1.05] mt-1">{artisan.user?.first_name}<br />{artisan.user?.last_name}</h2>
                  <p className="mt-2 text-sm text-white/85 flex items-center gap-1.5"><i className="fa-solid fa-location-dot text-sun"></i>{artisan.user?.city || 'Abidjan'}</p>
                  <div className="flex items-center gap-2 mt-3">
                    {renderStars(artisan.average_rating || 0)}
                    <span className="text-xs text-white/80"><strong className="text-white">{Number(artisan.average_rating || 0).toFixed(1)}</strong> · {artisan.total_reviews || 0} avis</span>
                  </div>
                </div>
              </div>

              {/* Colonne CV (droite) */}
              <div className="lg:col-span-8 rounded-3xl bg-white text-navy p-6 sm:p-7 flex flex-col shadow-card border border-navy/5">
                {/* Métiers */}
                <div className="flex flex-wrap gap-2">
                  {(artisan.categories || []).slice(0, 4).map((c) => (
                    <span key={c.id} className="inline-flex items-center gap-1.5 rounded-full bg-bordeaux-soft text-bordeaux px-3.5 py-1.5 text-xs font-extrabold"><i className={`fa-solid ${c.icon || 'fa-screwdriver-wrench'} text-[10px]`}></i>{c.name}</span>
                  ))}
                </div>

                {/* Bio */}
                <p className="mt-4 text-navy/75 leading-relaxed">{artisan.bio || 'Ce technicien n’a pas encore rédigé sa présentation.'}</p>

                {/* Chiffres-clés façon CV */}
                <div className="grid grid-cols-3 gap-3 sm:gap-4 mt-6 border-t border-navy/10 pt-6">
                  {[
                    [String(artisan.experience_years || 0), 'Années d’expérience'],
                    [String(artisan.total_bookings || 0), 'Missions conclues'],
                    [artisan.guarantee ? '30 j' : '—', 'Garantie incluse'],
                  ].map(([v, l]) => (
                    <div key={l} className="rounded-2xl bg-vert-pale border border-vert-line px-3 py-4 text-center">
                      <div className="font-heading text-2xl sm:text-3xl font-extrabold text-bordeaux">{v}</div>
                      <div className="text-[10px] sm:text-[11px] text-navy/55 font-semibold mt-1">{l}</div>
                    </div>
                  ))}
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-2 mt-5 text-[11px]">
                  {(artisan.badges || []).map((b) => (
                    <span key={b.code} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold ${b.color === 'vert' ? 'bg-vert-soft text-vert' : b.color === 'sun' ? 'bg-sun-soft text-navy' : 'bg-bordeaux-soft text-bordeaux'}`}>
                      <i className={`fa-solid ${b.icon}`}></i>{b.label}
                    </span>
                  ))}
                  {artisan.total_bookings > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-navy text-white px-3 py-1.5 font-bold"><i className="fa-solid fa-briefcase text-sun"></i>{artisan.total_bookings} mission{artisan.total_bookings > 1 ? 's' : ''}</span>
                  )}
                </div>

                {/* Boutons d'action (client seulement) */}
                {isClient && (
                  <div className="flex flex-col sm:flex-row gap-3 mt-7">
                    <button
                      onClick={() => startConversation(artisan.user_id, navigate, toast)}
                      className="btn-primary flex-1 py-4 text-base font-bold flex items-center justify-center gap-2"
                    >
                      <i className="fa-solid fa-comment-dots"></i> Discuter avec {artisan.user?.first_name}
                    </button>
                    <button
                      onClick={() => setOpen(true)}
                      className="flex-1 rounded-full bg-navy text-white py-4 text-base font-bold hover:bg-bordeaux transition-colors flex items-center justify-center gap-2"
                    >
                      <i className="fa-solid fa-calendar-check"></i> Réserver
                    </button>
                    <button
                      onClick={handleToggleFav}
                      className={`w-16 h-16 sm:w-14 sm:h-14 self-center sm:self-auto shrink-0 rounded-2xl flex items-center justify-center transition-all ${isFav ? 'bg-sun text-navy' : 'border-2 border-navy/10 text-navy/60 hover:border-bordeaux hover:text-bordeaux'}`}
                      aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                    >
                      <i className="fa-solid fa-star text-xl"></i>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Onglets */}
            <div className="border-b border-navy/10 mb-8">
              <div className="flex gap-4 pt-2">
                {TABS.map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => switchTab(key)}
                    className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
                      tab === key ? 'bg-bordeaux text-white' : 'text-navy/60 hover:text-navy'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Contenu par onglet (carte blanche pour une lecture parfaite) */}
            <div className="bg-white rounded-2xl p-6 md:p-8 border border-navy/10 shadow-soft mt-6">
              <AnimatePresence>
                {tab === 'about' && (
                  <div className="space-y-6">
                    <p className="text-navy/80 leading-relaxed">
                      {artisan.bio || 'Aucune biographie fournie.'}
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-navy/60">Années d'expérience</p>
                        <p className="font-bold text-xl text-navy">{artisan.experience_years || 0}</p>
                      </div>
                      <div>
                        <p className="text-sm text-navy/60">Garantie</p>
                        <p className="font-bold text-xl text-bordeaux">{artisan.guarantee ? '30 jours' : 'Non incluse'}</p>
                      </div>
                    </div>
                  </div>
                )}

              {tab === 'portfolio' && artisan.portfolios?.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {artisan.portfolios.map((p, i) => (
                    <div
                      key={p.id}
                      className="rounded-xl overflow-hidden border border-navy/10 group hover:shadow-card transition-all duration-300"
                    >
                      {p.image ? (
                        <img
                          src={p.image}
                          alt={p.description || 'Portfolio'}
                          className="w-full h-48 object-cover cursor-pointer hover:scale-105 transition-transform"
                          onClick={() => setLightbox({ images: artisan.portfolios.map((x) => x.image), index: i })}
                        />
                      ) : (
                        <div className="w-full h-48 bg-vert-soft flex items-center justify-center text-white/45" />
                      )}
                      <div className="p-3 text-center text-white/65">{p.description || ''}</div>
                    </div>
                  ))}
                </div>
              ) : tab === 'portfolio' && (
                <div className="flex items-center justify-center py-12">
                  <Skeleton className="h-64 w-32 mx-auto mb-4" />
                  <p className="text-white/65">Aucun portfolio pour l'instant.</p>
                </div>
              )}

              {tab === 'pricing' && artisan.pricing?.length > 0 ? (
                <div className="grid grid-cols-2 gap-4">
                  {artisan.pricing.map((p, i) => (
                    <div key={p.id} className="rounded-xl border border-navy/10 p-4">
                      <h4 className="font-bold text-white">{p.name}</h4>
                      <p className="text-white/65 text-sm">{p.description}</p>
                      <p className="font-bold text-xl">{p.price === 0 ? '0 FCFA' : Number(p.price).toLocaleString('fr-FR') + ' FCFA'}</p>
                    </div>
                  ))}
                </div>
              ) : tab === 'pricing' && (
                <div className="flex items-center justify-center py-12">
                  <Skeleton className="h-32 w-48 mx-auto mb-4" />
                  <p className="text-white/65">Aucune offre de prix pour l'instant.</p>
                </div>
              )}

              {tab === 'reviews' && artisan.reviews?.length > 0 ? (
                <div className="space-y-4">
                  {artisan.reviews.map((r, i) => (
                    <div key={r.id} className="p-4 rounded-xl border border-navy/10 bg-white/20">
                      <div className="flex items-center space-x-3 mb-2">
                        <Stars n={r.rating} />
                        <span className="text-white/65">{r.client_name}</span>
                      </div>
                      <p className="text-white/75 leading-relaxed">{r.comment}</p>
                      <p className="text-xs text-white/45">{r.created_at ? new Date(r.created_at).toLocaleDateString('fr-FR') : ''}</p>
                    </div>
                  ))}
                </div>
              ) : tab === 'reviews' && (
                <div className="py-12 text-center">
                  <Skeleton className="h-32 w-48 mx-auto mb-4" />
                  <p className="text-white/65">Aucun avis pour l'instant.</p>
                </div>
              )}

              {tab === 'bookings' && (
                <div className="space-y-4">
                  {artisan.bookings?.length > 0 ? (
                    artisan.bookings.map((b, i) => (
                      <div key={b.id} className="p-4 rounded-xl border border-navy/10 bg-white/20">
                        <p className="font-bold">{b.service_type}</p>
                        <p className="text-xs text-white/65">{b.date}</p>
                      </div>
                    ))
                  ) : (
                    <div className="py-12 text-center">
                      <Skeleton className="h-32 w-48 mx-auto mb-4" />
                      <p className="text-white/65">Aucune réservation pour l'instant.</p>
                    </div>
                  )}
                </div>
              )}
            </AnimatePresence>
          </div></>
        )}

        {/* Formulaire de réservation (client seulement) */}
        {isClient && artisan && !artisanLoading && state === 'ok' && (
          <div className="brand-card mt-12 rounded-2xl border border-navy/10 p-6 md:p-8 max-w-md bg-white/90">
            <h3 className="font-heading text-xl font-bold text-navy mb-4 flex items-center gap-2">
              <i className="fa-solid fa-calendar-check text-bordeaux"></i> Réserver ce technicien
            </h3>
            <form onSubmit={handlePriceSubmit} className="space-y-3">
              <input
                type="hidden"
                name="artisan_user_id"
                defaultValue={artisan.user_id}
              />
              <input
                type="hidden"
                name="category_id"
                defaultValue={form.category_id || artisan.categories?.[0]?.id || ''}
              />
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-navy/60">Date</label>
                  <input
                    type="date"
                    name="date"
                    defaultValue={form.date}
                    className="input-field"
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-navy/60">Heure</label>
                  <input
                    type="time"
                    name="time"
                    defaultValue={form.time}
                    className="input-field"
                    onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-navy/60">Adresse du chantier</label>
                <input
                  type="text"
                  name="address"
                  defaultValue={form.address}
                  className="input-field"
                  placeholder="Ex: 15 Rue du Commerce, Cocody"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-navy/60">Description du besoin</label>
                <input
                  type="text"
                  name="description"
                  defaultValue={form.description}
                  className="input-field"
                  placeholder="Décrivez brièvement votre besoin"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-navy/60">Prix proposé (FCFA)</label>
                <input
                  type="number"
                  name="price"
                  defaultValue={form.price}
                  className="input-field"
                  placeholder="0"
                />
              </div>
              <button type="submit" className="btn-primary py-3 text-sm">
                {saving ? 'Envoi en cours…' : 'Envoyer la proposition'}
              </button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
};

export default ArtisanProfile;
