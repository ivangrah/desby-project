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
import { DEFAULT_AVATAR } from '../constants/avatar';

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
const requireAuth = (me, navigate, toast, inlineToast = true) => {
  if (!me) {
    if (inlineToast) toast('Connectez-vous pour effectuer cette action.', 'info');
    navigate('/login', { state: { from: window.location.pathname } });
    return false;
  }
  return true;
};

const startConversation = async (artisanUserId, navigate, toast, me) => {
  if (!requireAuth(me, navigate, toast)) return;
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
  const isOwner = !!artisan && me?.role === 'artisan' && me?.id === artisan.user_id;
  const canAct = !isOwner;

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
    if (!isAuthenticated) {
      toast('Connectez-vous pour réserver ce technicien.', 'info');
      navigate('/login', { state: { from: `/artisans/${id}` } });
      return;
    }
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
            {/* ===== Profil standard — plan gratuit ===== */}
            {!artisan.can_view_poster ? (
              <div className="rounded-3xl bg-[#FBF8F3] border border-navy/10 shadow-soft p-6 sm:p-8 mb-6">
                <div className="flex flex-wrap items-start justify-between gap-6">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-bordeaux">Technicien Desby</p>
                    <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-navy mt-1">{[artisan.user?.first_name, artisan.user?.last_name].filter(Boolean).join(' ')}</h2>
                    <p className="mt-1 text-sm text-navy/55">{artisan.categories?.[0]?.name || 'Technicien'} · {artisan.user?.city}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Stars n={artisan.average_rating || 0} />
                      <span className="text-xs text-navy/50">({artisan.total_reviews || 0} avis)</span>
                    </div>
                  </div>
                  <img src={artisan.user?.avatar || DEFAULT_AVATAR} alt="" className="h-36 w-36 rounded-2xl object-cover ring-4 ring-white shadow-card" />
                </div>
                <p className="text-sm text-navy/65 leading-relaxed mt-4">{artisan.bio || 'Ce artisan n’a pas encore renseigné de présentation.'}</p>
                {canAct && (
                  <div className="flex flex-col sm:flex-row gap-3 mt-5">
                    <button onClick={() => requireAuth(me, navigate, toast) && setOpen(true)} className="btn-primary flex-1 !py-4"><i className="fa-solid fa-calendar-check mr-2"></i>Réserver</button>
                    <button onClick={() => startConversation(artisan.user_id, navigate, toast, me)} className="btn-outline flex-1 !py-4"><i className="fa-regular fa-comment-dots mr-2"></i>Discuter</button>
                  </div>
                )}
                <p className="text-[11px] text-navy/40 mt-3">Le profil premium avec poster CV est réservé aux formules Pro et Premium — tarifs affichés dans <a href="/pricing" className="text-bordeaux font-semibold hover:underline">Offres Techniciens</a>.</p>
              </div>
            ) : (
            <div className="overflow-hidden rounded-3xl shadow-card border border-navy/10 bg-[#FBF8F3] text-navy mb-6">
              {/* Tête d'affiche */}
              <div className="relative px-6 sm:px-10 pt-8 sm:pt-10 pb-6 text-center">
                {/* Motifs de fond pois/cercle */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-60" aria-hidden="true">
                  <circle cx="7%" cy="12%" r="90" fill="#E9E2D6" />
                  <circle cx="93%" cy="20%" r="70" fill="#E9E2D6" />
                  <circle cx="50%" cy="130%" r="150" fill="#E9E2D6" opacity="0.6" />
                </svg>
                <p className="relative text-[10px] sm:text-xs font-bold uppercase tracking-[0.22em] text-bordeaux">Desby · Technicien certifié</p>
                <h2 className="relative font-heading text-4xl sm:text-6xl lg:text-7xl font-extrabold uppercase leading-[0.95] tracking-tight mt-2 text-navy">{[artisan.user?.first_name, artisan.user?.last_name].filter(Boolean).join(' ') || 'Technicien Desby'}</h2>
                <h2 className="relative font-heading text-5xl sm:text-6xl lg:text-7xl font-extrabold uppercase leading-[0.9] tracking-tight text-bordeaux">{(artisan.categories?.[0]?.name || 'certifié')}</h2>
                {/* Bandeau spécialité */}
                <div className="relative inline-flex items-center gap-4 bg-bordeaux text-white px-6 sm:px-10 py-2 sm:py-3 mt-4 shadow-glow">
                  <i className="fa-solid fa-certificate text-sun"></i>
                  <span className="font-heading text-sm sm:text-lg font-extrabold uppercase tracking-[0.12em]">TECHNICIEN CERTIFIÉ DESBCY</span>
                  <i className="fa-solid fa-certificate text-sun"></i>
                </div>
                <p className="relative mt-3 text-xs text-navy/60 uppercase tracking-[0.18em]">— Technicien {artisan.categories?.[0]?.name || 'certifié'} — Secteur {artisan.user?.city || 'Abidjan'} —</p>
              </div>

              {/* Corps : checklist à gauche + photo à droite */}
              <div className="relative grid lg:grid-cols-2 gap-6 items-end px-6 sm:px-10 pb-4">
                <div className="space-y-4">
                  {/* PROFIL CERTIFIÉ */}
                  <div className="inline-flex items-center gap-2 bg-vert-soft text-vert text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.16em] px-3 py-1.5 rounded-md"><i className="fa-solid fa-circle-check"></i>Profil certifié</div>
                  <ul className="space-y-2 text-[13px] sm:text-[15px] text-navy/85">
                    {[
                      artisan.verification_status === 'verified' ? 'Identité vérifiée (KYC Desby)' : 'Profil artisan',
                      `${artisan.experience_years || 0} an${(artisan.experience_years || 0) > 1 ? 's' : ''} d'expérience${artisan.pricing?.min > 0 ? ' — tarifs affichés' : ''}`,
                      `${artisan.total_bookings || 0} mission${(artisan.total_bookings || 0) > 1 ? 's' : ''} conclue${artisan.total_bookings > 1 ? 's' : ''} sur Desby`,
                      `${(artisan.reviews || []).length || 0} avis client${(artisan.reviews || []).length > 1 ? 's' : ''} — note ${Number(artisan.average_rating || 0).toFixed(1)}/5`,
                      artisan.guarantee ? 'Garantie Satisfait ou Refait — 30 jours' : 'Interventions suivies en direct',
                    ].map((line, i) => (
                      <li key={i} className="flex items-start gap-2"><i className="fa-solid fa-circle-check text-vert text-sm mt-[2px]"></i><span>{line}</span></li>
                    ))}
                  </ul>

                  {/* GARANTIES */}
                  <div className="inline-flex items-center gap-2 bg-sun-soft text-[#a07400] text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.16em] px-3 py-1.5 rounded-md mt-3"><i className="fa-solid fa-shield-halved"></i>Ce que je garantis</div>
                  <ul className="space-y-2 text-[13px] sm:text-[15px] text-navy/85">
                    {[
                      artisan.guarantee ? 'Garantie Satisfait ou Refait 30 j (reprise ou remboursement)' : 'Intervention suivie du début à la fin',
                      'Devis détaillé avant l’intervention',
                      'Paiement sécurisé : les fonds sont bloqués jusqu’à validation',
                      'Suivi direct de la localisation le jour J',
                    ].map((line, i) => (
                      <li key={i} className="flex items-start gap-2"><i className="fa-solid fa-circle-check text-sun text-sm mt-[2px]"></i><span>{line}</span></li>
                    ))}
                  </ul>
                </div>

                {/* Photo de profil cutout */}
                <div className="relative h-80 sm:h-96 lg:h-[26rem] mx-auto w-full max-w-sm flex items-end justify-center">
                  {/* Halo dégradé derrière la silhouette */}
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-64 sm:w-72 h-64 sm:h-72 rounded-full bg-gradient-to-br from-vert-soft via-vert-pale to-sun-soft blur-2xl" />
                  {artisan.user?.avatar
                    ? <img src={artisan.user.avatar} alt={`${artisan.user?.first_name} ${artisan.user?.last_name}`} className="relative h-full w-auto max-w-full object-contain object-bottom drop-shadow-2xl" />
                    : <div className="relative h-48 w-48 sm:h-64 sm:w-64 lg:h-72 lg:w-72 rounded-full overflow-hidden ring-8 ring-white/90 shadow-2xl"><img src={DEFAULT_AVATAR} alt="Technicien Desby" className="h-full w-full object-cover object-top" /></div>}
                  {/* Badge ville */}
                  <span className="absolute top-2 right-2 sm:-right-2 inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-navy bg-white/95 ring-1 ring-bordeaux/20 px-3 py-1.5 rounded-full shadow-soft"><i className="fa-solid fa-location-dot text-bordeaux"></i>{artisan.user?.city || 'Abidjan'}</span>

                  {/* Chips identité */}
                  <div className="absolute -bottom-5 left-0 right-0 flex flex-wrap items-center justify-center gap-2">
                    {artisan.categories?.[0]?.name && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-bordeaux text-white px-3 py-1.5 text-[10px] sm:text-[11px] font-bold uppercase"><i className="fa-solid fa-screwdriver-wrench"></i>{artisan.categories[0].name}</span>
                    )}
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] sm:text-[11px] font-bold uppercase ${artisan.verification_status === 'verified' ? 'bg-vert text-white' : 'bg-sun text-navy'}`}><i className="fa-solid fa-shield-halved"></i>{artisan.verification_status === 'verified' ? 'KYC vérifié' : 'KYC en cours'}</span>

                    {/* Téléphone masqué public */}
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur border border-navy/10 px-3 py-1.5 text-[10px] sm:text-[11px] font-bold text-navy shadow-soft"><i className="fa-solid fa-phone text-bordeaux"></i>{artisan.phone_masked || '+225 •• •• •• ••'}</span>

                    {/* Discuter (quick) */}
                    {canAct && (
                      <button onClick={() => startConversation(artisan.user_id, navigate, toast, me)} type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-bordeaux text-white shadow-glow hover:bg-navy transition-colors" aria-label="Discuter" title="Discuter"><i className="fa-solid fa-comments"></i></button>
                    )}
                  </div>
                </div>
              </div>

              {/* Bandeau de stats + CTA (comme le bas de l'affiche) */}
              <div className="relative bg-navy text-white">
                <div className="grid grid-cols-3 divide-x divide-white/10">
                  {[
                    ['fa-coins', Number(artisan.average_rating || 0).toFixed(1) + '/5', 'Note moyenne', 'text-sun'],
                    ['fa-briefcase', String(artisan.total_bookings || 0), 'Missions conclues', 'text-vert'],
                    ['fa-shield-halved', artisan.guarantee ? '30 JOURS' : 'SUIVI', 'Garantie certifiée', 'text-bordeaux'],
                  ].map(([icon, value, label, tint]) => (
                    <div key={label} className="flex flex-col items-center justify-center py-3 sm:py-4 px-2">
                      <i className={`fa-solid ${icon} ${tint} text-base sm:text-lg mb-1`}></i>
                      <div className="font-heading text-lg sm:text-2xl font-extrabold">{value}</div>
                      <div className="text-[9px] sm:text-[11px] uppercase tracking-wide text-white/55 mt-0.5 text-center">{label}</div>
                    </div>
                  ))}
                </div>
                {canAct && (
                  <div className="border-t border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row justify-center gap-3">
                    <button onClick={() => requireAuth(me, navigate, toast) && setOpen(true)} className="w-full sm:w-auto inline-flex items-center justify-center gap-3 rounded-full bg-sun text-navy px-10 py-4 text-base sm:text-lg font-extrabold uppercase tracking-wider hover:brightness-110 transition-all shadow-glow">
                      Réserver maintenant<i className="fa-solid fa-arrow-right"></i>
                    </button>
                    <button onClick={() => startConversation(artisan.user_id, navigate, toast, me)} className="w-full sm:w-auto inline-flex items-center justify-center gap-3 rounded-full border-2 border-white/25 text-white px-10 py-4 text-base sm:text-lg font-extrabold uppercase tracking-wider hover:bg-white/10 hover:border-white/40 transition-all">
                      Discuter<i className="fa-regular fa-comment-dots"></i>
                    </button>
                  </div>
                )}
              </div>
            </div>

            )}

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

              {tab === 'portfolio' && artisan.portfolios?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {artisan.portfolios.map((p, i) => (
                    <figure key={p.id} className="rounded-2xl overflow-hidden border border-navy/10 bg-vert-pale shadow-soft group hover:shadow-card hover:-translate-y-0.5 transition-all duration-300">
                      {p.image ? (
                        <img src={p.image} alt={p.description || 'Réalisation'} className="w-full h-52 object-cover cursor-pointer group-hover:scale-105 transition-transform duration-500" onClick={() => setLightbox({ images: artisan.portfolios.map((x) => x.image), index: i })} />
                      ) : (
                        <div className="w-full h-52 bg-vert-soft flex items-center justify-center text-vert"><i className="fa-solid fa-image text-3xl"></i></div>
                      )}
                      <figcaption className="p-3 text-xs text-navy/70 leading-snug">{p.description || 'Réalisation artisanale'}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
              {tab === 'portfolio' && !artisan.portfolios?.length && (
                <div className="text-center py-12 text-navy/45"><i className="fa-solid fa-images text-3xl mb-3 block text-navy/15"></i>Aucune réalisation publiée pour l'instant.</div>
              )}

              {tab === 'pricing' && artisan.pricing?.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {artisan.pricing.map((p) => (
                    <div key={p.id} className="rounded-2xl border border-navy/10 bg-vert-pale p-5 flex flex-col gap-2 relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1 h-full bg-bordeaux" />
                      <h4 className="font-bold text-navy">{p.name}</h4>
                      <p className="text-navy/60 text-sm leading-snug">{p.description || 'Prestation sur ce chantier uniquement.'}</p>
                      <p className="font-heading text-2xl font-extrabold text-bordeaux mt-auto">{p.price === 0 ? 'Gratuit' : Number(p.price).toLocaleString('fr-FR') + ' FCFA'}</p>
                      <span className="text-[10px] uppercase tracking-wide text-navy/40 font-semibold">Prix indicatif · estimation réelle après visite</span>
                    </div>
                  ))}
                </div>
              ) : tab === 'pricing' && (
                <div className="text-center py-12 text-navy/45"><i className="fa-solid fa-tags text-3xl mb-3 block text-navy/15"></i>Aucune offre de prix publiée pour l'instant.</div>
              )}

              {tab === 'reviews' && artisan.reviews?.length > 0 ? (
                <div className="space-y-4">
                  {/* Résumé note */}
                  <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-navy/10 bg-vert-pale p-4">
                    <div className="font-heading text-4xl font-extrabold text-bordeaux">{Number(artisan.average_rating || 0).toFixed(1)}</div>
                    <div className="flex-1 min-w-[160px]">
                      <Stars n={artisan.average_rating || 0} />
                      <div className="text-xs text-navy/50 mt-0.5">{artisan.total_reviews || 0} avis vérifié{artisan.total_reviews > 1 ? 's' : ''}</div>
                    </div>
                  </div>

                  {artisan.reviews.map((r) => (
                    <div key={r.id} className="p-4 rounded-2xl border border-navy/10 bg-white shadow-soft">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <img src={r.client?.avatar || DEFAULT_AVATAR} alt="" className="h-9 w-9 rounded-full object-cover ring-1 ring-navy/10" />
                          <div>
                            <div className="font-semibold text-sm">{[r.client?.first_name, r.client?.last_name].filter(Boolean).join(' ') || 'Client vérifié'}</div>
                            <div className="text-[11px] text-navy/45">{r.created_at ? new Date(r.created_at).toLocaleDateString('fr-FR', { dateStyle: 'long' }) : ''}</div>
                          </div>
                        </div>
                        <Stars n={r.rating} />
                      </div>
                      <p className="mt-3 text-navy/80 leading-relaxed">{r.comment}</p>
                      {r.artisan_reply && <div className="mt-3 pl-3 border-l-2 border-bordeaux/25 text-sm text-navy/65"><strong className="text-bordeaux">Réponse du technicien :</strong> {r.artisan_reply}</div>}
                    </div>
                  ))}
                </div>
              ) : tab === 'reviews' && (
                <div className="text-center py-12 text-navy/45"><i className="fa-regular fa-star text-3xl mb-3 block text-navy/15"></i>Aucun avis pour l'instant.</div>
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
        {canAct && artisan && !artisanLoading && state === 'ok' && (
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
