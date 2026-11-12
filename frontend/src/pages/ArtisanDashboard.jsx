import CitySelect from '../components/CitySelect';
import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { errorMessage } from '../services/api';
import Tabs from '../components/ui/Tabs';
import { StatusBadge } from '../components/ui/Badge';
import ProgressBar from '../components/ui/ProgressBar';
import { SkeletonList, SkeletonStats } from '../components/ui/Skeleton';
import Chat from '../components/Chat';
import ContactsPanel from '../components/ContactsPanel';
import QuoteOpportunities from '../components/quote/QuoteOpportunities';
import PortfolioManager from '../components/artisan/PortfolioManager';
import AvailabilityEditor from '../components/artisan/AvailabilityEditor';
import StatsPanel from '../components/artisan/StatsPanel';
import ReviewsPanel from '../components/artisan/ReviewsPanel';
import AvatarUploader from '../components/AvatarUploader';
import DesbyCard from '../components/DesbyCard';
import KebabMenu from '../components/ui/KebabMenu';
import DangerZone from '../components/DangerZone';
import ForumPanel from '../components/artisan/ForumPanel';
import SubscriptionManager from '../components/SubscriptionManager';
import GuideView from '../components/GuideView';
import GuideBanner from '../components/GuideBanner';
import KycBanner from '../components/KycBanner';
import KycModal from '../components/KycModal';
import { DEFAULT_AVATAR } from '../constants/avatar';
import EmptyFigure from '../components/ui/EmptyFigure';
import TutorialsArtisanPanel from '../components/TutorialsArtisanPanel';

const TABS = [
  { id: 'overview', label: "Vue d'ensemble" },
  { id: 'bookings', label: 'Demandes' },
  { id: 'demandes', label: 'Devis' },
  { id: 'messages', label: 'Messagerie' },
  { id: 'contacts', label: 'Contacts' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'tutorials', label: 'Tutoriels' },
  { id: 'availability', label: 'Disponibilités' },
  { id: 'stats', label: 'Statistiques' },
  { id: 'reviews', label: 'Avis' },
  { id: 'forum', label: 'Forum' },
  { id: 'profile', label: 'Profil' },
  { id: 'subscription', label: 'Abonnement' },
  { id: 'guide', label: 'Guide' },
];

const ArtisanDashboard = () => {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const currentTab = TABS.find((t) => t.id !== 'overview' && pathname.endsWith(`/${t.id}`))?.id || 'overview';
  const changeTab = (id) => navigate(id === 'overview' ? '/artisan/dashboard' : `/artisan/dashboard/${id}`);

  const [bookings, setBookings] = useState(null);
  const [categories, setCategories] = useState([]);

  // Profil
  const profile = user.artisan_profile || user.artisanProfile || {};
  const [form, setForm] = useState({
    first_name: user.first_name,
    last_name: user.last_name,
    city: user.city || '',
    bio: profile.bio || '',
    experience_years: profile.experience_years || 0,
    min: profile.pricing?.min || 0,
    max: profile.pricing?.max || 0,
  });
  const [zones, setZones] = useState(profile.intervention_zones || []);
  const [zoneInput, setZoneInput] = useState('');
  const [catIds, setCatIds] = useState((profile.categories || []).map((c) => c.id));
  const [savingProfile, setSavingProfile] = useState(false);

  // Modales
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [acceptPrice, setAcceptPrice] = useState('');
  const [refuseTarget, setRefuseTarget] = useState(null);
  const [refuseReason, setRefuseReason] = useState('');
  const [busy, setBusy] = useState(false);
  // Code de démarrage d'intervention (envoi au client, exigé à l'activation)
  const [startTarget, setStartTarget] = useState(null);
  const [startPhase, setStartPhase] = useState('request');
  const [startCode, setStartCode] = useState('');
  const [startEta, setStartEta] = useState('15');
  const [startSending, setStartSending] = useState(false);

  // Évaluation du client par le technicien (feature interne)
  const [clientRatingBooking, setClientRatingBooking] = useState(null);
  const [clientRating, setClientRating] = useState(5);
  const [clientRatingComment, setClientRatingComment] = useState('');
  const [clientRatingBusy, setClientRatingBusy] = useState(false);
  const [clientRated, setClientRated] = useState({});
  const [artisanTracking, setArtisanTracking] = useState({}); // bookingId -> { client lat/lng }

  // KYC
  const [kycStatus, setKycStatus] = useState(user.kyc_status || 'none');
  const [health, setHealth] = useState(null); // Santé business (score 100)
  const [kycRejectionReason, setKycRejectionReason] = useState('');
  const [kycModal, setKycModal] = useState(false);

  // Disponibilité en direct (visible immédiatement dans la recherche)
  const [availableNow, setAvailableNow] = useState(true);
  const [toggling, setToggling] = useState(false);
  useEffect(() => { api.get('/artisan/availability').then((r) => setAvailableNow(!!r.data.available_now)).catch(() => {}); }, []);

  const toggleAvailability = async () => {
    setToggling(true);
    try {
      const r = await api.post('/artisan/availability', { available_now: !availableNow });
      setAvailableNow(r.data.available_now);
      toast(r.data.message);
    } catch (e) { toast(errorMessage(e, 'Changement impossible.'), 'error'); } finally { setToggling(false); }
  };

  const loadBookings = useCallback(async () => {
    try {
      const res = await api.get('/bookings');
      setBookings(res.data.bookings);
    } catch (e) {
      setBookings((b) => b || []);
    }
  }, []);

  useEffect(() => { loadBookings(); }, [currentTab, loadBookings]);

  // Suivi client : position GPS partagée par le client (pour trouver le domicile)
  useEffect(() => {
    const tracked = (bookings || []).filter((b) => ['en_attente', 'confirmee', 'en_cours'].includes(b.status));
    if (tracked.length === 0) { setArtisanTracking({}); return; }
    let cancelled = false;
    const fetchAll = async () => {
      const results = await Promise.all(tracked.map((b) =>
        api.get(`/bookings/${b.id}/tracking`).then((r) => [b.id, r.data]).catch(() => [b.id, null])
      ));
      if (cancelled) return;
      const next = {};
      results.forEach(([id, d]) => { if (d) next[id] = d; });
      setArtisanTracking(next);
    };
    fetchAll();
    const iv = setInterval(fetchAll, 30000);
    return () => { cancelled = true; clearInterval(iv); };
  }, [bookings]);
  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data.categories)).catch(() => {}); }, []);
  useEffect(() => {
    api.get('/artisan/health').then((r) => setHealth(r.data)).catch(() => setHealth(false));
  }, []);

  // KYC status
  const prevKycRef = React.useRef(kycStatus);
  const loadKyc = useCallback(async () => {
    try {
      const r = await api.get('/kyc/status');
      setKycStatus((prev) => {
        prevKycRef.current = prev;
        return r.data.kyc_status;
      });
      if (r.data.document?.rejection_reason) setKycRejectionReason(r.data.document.rejection_reason);
    } catch { /* silencieux */ }
  }, []);
  useEffect(() => { loadKyc(); }, [loadKyc]);

  // Toast « Carte Desby prête » dès que le KYC bascule sur approved
  React.useEffect(() => {
    if (prevKycRef.current && prevKycRef.current !== 'approved' && kycStatus === 'approved') {
      toast('Votre carte Desby est prête !', 'success');
    }
  }, [kycStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (fn, okMsg) => {
    setBusy(true);
    try {
      await fn();
      if (okMsg) toast(okMsg);
      loadBookings();
      return true;
    } catch (e) {
      toast(errorMessage(e, "L'action a échoué."), 'error');
      return false;
    } finally { setBusy(false); }
  };

  const confirmAccept = async (e) => {
    e.preventDefault();
    const ok = await act(() => api.patch(`/bookings/${acceptTarget.id}/status`, {
      status: 'confirmee',
      ...(acceptPrice ? { estimated_price: parseFloat(acceptPrice) } : {}),
    }), 'Réservation confirmée.');
    if (ok) { setAcceptTarget(null); setAcceptPrice(''); }
  };

  const confirmRefuse = async (e) => {
    e.preventDefault();
    const ok = await act(() => api.patch(`/bookings/${refuseTarget}/status`, { status: 'annulee', cancellation_reason: refuseReason }), 'Réservation refusée.');
    if (ok) { setRefuseTarget(null); setRefuseReason(''); }
  };

  const startIntervention = (b) => {
    setStartTarget(b);
    setStartPhase('request');
    setStartCode('');
    setStartEta('15');
  };

  const sendStartCode = async () => {
    if (!startTarget) return;
    setStartSending(true);
    try {
      const r = await api.post(`/bookings/${startTarget.id}/entry-code/request`);
      toast(r.data.message || 'Code envoyé au client.', 'success');
      setStartPhase('input');
    } catch (err) {
      toast(errorMessage(err, 'Envoi du code impossible.'), 'error');
    } finally { setStartSending(false); }
  };

  const confirmStart = async (e) => {
    e.preventDefault();
    if (!startTarget) return;
    setStartSending(true);
    let lat = null, lng = null;
    if (navigator.geolocation) {
      try {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000, maximumAge: 60000 });
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } catch { /* géoloc optionnelle */ }
    }
    const eta = Math.max(1, parseInt(startEta, 10) || 15);
    try {
      const r = await api.patch(`/bookings/${startTarget.id}/status`, {
        status: 'en_cours',
        entry_code: startCode,
        eta_minutes: eta,
        latitude: lat,
        longitude: lng,
      });
      toast(r.data.message || `Intervention démarrée — arrivée estimée dans ${eta} min.`, 'success');
      setStartTarget(null);
      loadBookings();
    } catch (err) {
      toast(errorMessage(err, 'Code incorrect ou expiré.'), 'error');
    } finally { setStartSending(false); }
  };

  const downloadDevis = async (b) => {
    try {
      const r = await api.get(`/devis/booking/${b.id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([r.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `desby-devis-${b.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('Devis généré.');
    } catch (e) { toast(errorMessage(e, 'Génération du devis impossible.'), 'error'); }
  };

  const downloadReport = async (b) => {
    try {
      const r = await api.get(`/bookings/${b.id}/intervention-report`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([r.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `desby-intervention-${b.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('Rapport téléchargé.');
    } catch (err) { toast(errorMessage(err, 'Rapport impossible.'), 'error'); }
  };

  const downloadFacture = async (b) => {
    try {
      const r = await api.get(`/invoices/booking/${b.id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([r.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `desby-facture-${b.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('Facture générée.');
    } catch (e) { toast(errorMessage(e, 'Génération de la facture impossible.'), 'error'); }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!catIds.length) return toast('Choisissez au moins un métier.', 'error');
    setSavingProfile(true);
    try {
      await updateProfile({
        first_name: form.first_name,
        last_name: form.last_name,
        city: form.city,
        bio: form.bio,
        experience_years: parseInt(form.experience_years) || 0,
        pricing: { min: parseInt(form.min) || 0, max: parseInt(form.max) || 0, type: 'intervention' },
        intervention_zones: zones,
        category_ids: catIds,
      });
      toast('Profil mis à jour.');
    } catch (err) {
      toast(errorMessage(err, 'Mise à jour impossible.'), 'error');
    } finally { setSavingProfile(false); }
  };

  const addZone = () => {
    const z = zoneInput.trim();
    if (z && !zones.includes(z) && zones.length < 15) setZones([...zones, z]);
    setZoneInput('');
  };

  const sub = user.subscription;
  const list = bookings || [];
  const pending = list.filter((b) => b.status === 'en_attente');
  const planActive = sub && sub.plan !== 'free' && sub.status === 'active';

  const profileChecklist = [
    { ok: !!user.avatar, label: 'Photo de profil', to: 'profile' },
    { ok: !!profile.bio, label: 'Biographie', to: 'profile' },
    { ok: (profile.portfolios || []).length > 0, label: 'Portfolio', to: 'portfolio' },
    { ok: (profile.categories || []).length > 0, label: 'Métiers', to: 'profile' },
  ];
  const done = profileChecklist.filter((c) => c.ok).length;

  return (
    <div className="space-y-6">
      {/* KYC Banner */}
      <KycBanner kycStatus={kycStatus} rejectionReason={kycRejectionReason} onVerify={() => setKycModal(true)} />
      <KycModal open={kycModal} onClose={() => setKycModal(false)} onSuccess={loadKyc} />

      <div className="lg:hidden"><Tabs id="artisan" current={currentTab} onChange={changeTab} tabs={TABS} /></div>

      {/* ============ VUE D'ENSEMBLE ============ */}
      {currentTab === 'overview' && (
        <div className="space-y-6">
          <GuideBanner role="artisan" to="/artisan/dashboard/guide" />
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 space-y-6">
          {bookings === null ? <SkeletonStats /> : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 stagger">
              {[
                { label: 'Demandes reçues', v: list.length, icon: 'fa-inbox', c: 'bg-bordeaux text-white' },
                { label: 'Note moyenne', v: Number(profile.average_rating || 0).toFixed(1), icon: 'fa-star', c: 'bg-sun-soft text-sun' },
                { label: 'Terminées', v: list.filter((b) => b.status === 'terminee').length, icon: 'fa-circle-check', c: 'bg-vert-soft text-vert' },
                { label: 'Formule', v: sub?.plan ? sub.plan : 'free', icon: 'fa-crown', c: 'bg-navy text-white', cap: true },
              ].map((t) => (
                <div key={t.label} className="card card-accent group">
                  <span className={`h-11 w-11 rounded-xl flex items-center justify-center ${t.c}`}><i className={`fa-solid ${t.icon} icon-bob`}></i></span>
                  <div className={`mt-4 font-heading text-4xl font-extrabold ${t.cap ? 'capitalize' : ''}`}>{t.v}</div>
                  <div className="text-sm text-navy/55 mt-1">{t.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* Disponibilité en direct */}
          <div className={`card flex flex-col sm:flex-row sm:items-center justify-between gap-4 !border-2 transition-colors ${availableNow ? '!border-vert bg-vert-soft/50' : '!border-navy/10'}`}>
            <div className="flex items-center gap-4">
              <span className={`h-12 w-12 rounded-2xl flex items-center justify-center text-xl ${availableNow ? 'bg-vert text-white' : 'bg-navy/10 text-navy/50'}`}><i className="fa-solid fa-signal"></i></span>
              <div>
                <h4 className="font-heading font-bold text-lg">{availableNow ? 'Vous êtes disponible' : 'Vous êtes en mission'}</h4>
                <p className="text-sm text-navy/60">{availableNow ? 'Visible comme « Disponible » dans la recherche des clients.' : 'Masqué des résultats « disponibles maintenant » jusqu\'à votre retour.'}</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={availableNow}
              disabled={toggling}
              onClick={toggleAvailability}
              className={`relative h-9 w-20 rounded-full transition-colors duration-300 shrink-0 ${availableNow ? 'bg-vert' : 'bg-navy/25'} disabled:opacity-60`}
            >
              <span className={`absolute top-1 h-7 w-7 rounded-full bg-white shadow transition-all duration-300 ${availableNow ? 'left-11' : 'left-1'}`}></span>
              <span className="sr-only">Basculer ma disponibilité</span>
            </button>
          </div>

          {/* Complétez votre profil */}
          {done < profileChecklist.length && (
            <div className="card">
              <div className="flex items-center justify-between mb-3"><h4 className="font-heading font-bold text-lg"><i className="fa-solid fa-list-check text-bordeaux mr-2"></i>Complétez votre profil</h4><span className="text-sm font-bold text-bordeaux">{done}/{profileChecklist.length}</span></div>
              <div className="h-2 rounded-full bg-vert-soft overflow-hidden mb-4"><ProgressBar value={done} max={profileChecklist.length} bg="bordeaux" height="2" /></div>
              <div className="flex flex-wrap gap-2">
                {profileChecklist.map((c) => (
                  <button key={c.label} onClick={() => changeTab(c.to)} className={`text-sm font-semibold px-3.5 py-2 rounded-full border-2 transition-colors ${c.ok ? 'border-vert-line bg-vert-soft text-vert' : 'border-navy/10 hover:border-bordeaux hover:text-bordeaux'}`}>
                    <i className={`fa-solid ${c.ok ? 'fa-check' : 'fa-plus'} mr-1.5 text-xs`}></i>{c.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {user.artisan_profile?.is_approved === false || profile.is_approved === false ? (
            <div className="card !border-sun/50 bg-sun-soft flex gap-4 items-start">
              <i className="fa-solid fa-hourglass-half text-xl mt-1"></i>
              <div><h4 className="font-heading font-bold text-lg">Votre profil est en cours de validation</h4><p className="text-sm text-navy/70 mt-1">Il ne sera visible des clients qu'après approbation par notre équipe. Complétez-le en attendant !</p></div>
            </div>
          ) : null}

          {/* Aside : checklist & carte pro — déplacées en colonne latérale */}

          {pending.length > 0 && (
            <div className="card !bg-bordeaux brand-surface-bordeaux text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div><h4 className="font-heading text-xl font-bold">{pending.length} demande{pending.length > 1 ? 's' : ''} en attente de réponse</h4><p className="text-sm text-white/70 mt-1">Répondre vite améliore votre visibilité et vos chances d'être choisi.</p></div>
              <button onClick={() => changeTab('bookings')} className="btn-outline !bg-white !border-white !text-bordeaux hover:!bg-navy hover:!text-white hover:!border-navy shrink-0">Voir les demandes</button>
            </div>
          )}
          {/* Dernières demandes reçues */}
          <div className="card">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h4 className="font-heading font-bold text-lg"><i className="fa-solid fa-inbox text-bordeaux mr-2"></i>Dernières demandes reçues</h4>
              <button onClick={() => changeTab('bookings')} className="text-xs font-bold text-bordeaux hover:underline shrink-0">Voir tout <i className="fa-solid fa-arrow-right ml-0.5"></i></button>
            </div>
            {list.length === 0 ? (
              <p className="text-sm text-navy/45 py-6 text-center"><EmptyFigure className="mx-auto mb-2 h-20 w-20" />Aucune demande pour le moment.<br /><span className="text-xs">Complétez votre profil et votre portfolio pour attirer des clients.</span></p>
            ) : (
              <ul className="divide-y divide-navy/5">
                {[...list]
                  .sort((a, b) => new Date(b.created_at || b.scheduled_at) - new Date(a.created_at || a.scheduled_at))
                  .slice(0, 4)
                  .map((b) => (
                    <li key={b.id}>
                      <button onClick={() => changeTab('bookings')} className="w-full flex items-center gap-3 py-3 text-left group">
                        <img src={b.client?.avatar || DEFAULT_AVATAR} alt="" className="h-11 w-11 rounded-xl object-cover shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-sm truncate">{b.client?.first_name} {b.client?.last_name}</span>
                            <StatusBadge status={b.status} />
                            {b.category && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-vert-soft text-vert">{b.category.name}</span>}
                          </span>
                          <span className="block text-xs text-navy/55 truncate mt-1"><i className="fa-solid fa-location-dot text-bordeaux mr-1"></i>{b.address}</span>
                          <span className="block text-[11px] text-navy/40 mt-0.5"><i className="fa-regular fa-calendar mr-1"></i>{new Date(b.scheduled_at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                        </span>
                        <i className="fa-solid fa-chevron-right text-navy/25 group-hover:text-bordeaux group-hover:translate-x-0.5 transition-all shrink-0"></i>
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </div>

          </div>{/* fin col. principale */}

          {/* ===== Colonne latérale ===== */}
          <aside className="xl:col-span-4 space-y-6">
            {/* Santé business */}
            {health && health !== false && (
              <div className="card !bg-vert-pale border-vert-line">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div>
                    <h4 className="font-heading font-bold"><i className="fa-solid fa-heart-pulse text-vert mr-2"></i>Santé business</h4>
                    <p className="text-[11px] text-navy/50">{health.month?.completed ?? 0} intervention{(health.month?.completed ?? 0) > 1 ? 's' : ''} ce mois{health.month?.revenue ? ` · ${Number(health.month.revenue).toLocaleString('fr-FR')} FCFA` : ''}</p>
                  </div>
                  <div className="font-heading text-3xl font-extrabold text-vert">{health.score}<span className="text-sm text-navy/40">/100</span></div>
                </div>
                <ProgressBar value={health.score} max={100} bg={health.score >= 80 ? 'vert' : health.score >= 50 ? 'bordeaux' : 'navy/40'} height="2" />
                {health.suggestions?.length > 0 ? (
                  <ul className="mt-3 space-y-1.5">
                    {health.suggestions.map((sg) => (
                      <li key={sg} className="flex items-center gap-2 text-[11px] font-medium text-navy/65"><i className="fa-solid fa-circle-exclamation text-sun text-xs"></i>{sg}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-vert font-bold mt-3"><i className="fa-solid fa-circle-check mr-1.5"></i>Profil d'élite : tout est au vert.</p>
                )}
              </div>
            )}
            {/* Carte pro — esprit maquette */}
            <div className="card !bg-navy text-white !p-6">
              <div className="text-[10px] font-bold uppercase tracking-[.22em] text-sun">Technicien vérifié</div>
              <div className="flex items-center gap-4 mt-2">
                <img src={user.avatar || DEFAULT_AVATAR} alt="" className="h-14 w-14 rounded-2xl object-cover ring-2 ring-white/25" />
                <div className="min-w-0">
                  <div className="font-heading text-xl font-bold leading-tight truncate">{user.first_name} {user.last_name?.[0]}.</div>
                  <div className="text-xs text-white/70">{user.city || 'Abidjan'}{sub?.plan ? ` · formule ${sub.plan}` : ''}</div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/10 p-3">
                  <div className="flex items-center gap-1.5 text-sun"><i className="fa-solid fa-star text-xs icon-sway"></i><span className="font-heading text-xl font-extrabold text-white">{Number(profile.average_rating || 0).toFixed(1)}</span></div>
                  <div className="text-[10px] text-white/60 mt-0.5">{profile.total_reviews || 0} avis</div>
                </div>
                <div className="rounded-2xl bg-white/10 p-3">
                  <div className="flex items-center gap-1.5 text-sun"><i className="fa-solid fa-briefcase text-xs icon-float"></i><span className="font-heading text-xl font-extrabold text-white">{profile.total_bookings || 0}</span></div>
                  <div className="text-[10px] text-white/60 mt-0.5">missions conclues</div>
                </div>
              </div>
              <button onClick={() => changeTab('profile')} className="mt-4 w-full h-11 rounded-full bg-sun text-navy text-sm font-extrabold hover:bg-white transition-colors"><i className="fa-solid fa-pen mr-2"></i>Gérer mon profil</button>
            </div>


            {/* Passez en Premium — plan free uniquement */}
            {!planActive && (
              <div className="card !bg-gradient-to-br from-bordeaux to-[#4E1522] text-white text-center py-5 relative overflow-hidden">
                <i className="fa-solid fa-gem text-3xl text-sun mb-2"></i>
                <h4 className="font-heading font-bold">Passez au niveau Premium</h4>
                <p className="text-[11px] text-white/70 mt-1 max-w-[230px] mx-auto">Carte Desby avec QR, profil « poster », mise en avant dans la recherche…</p>
                <button onClick={() => changeTab('subscription')} className="mt-3 h-9 px-4 rounded-full bg-sun text-navy text-xs font-extrabold hover:bg-white transition-colors">Découvrir les formules</button>
              </div>
            )}

            {/* Actions rapides */}
            <div className="card">
              <h3 className="font-heading text-lg font-bold mb-1">Actions rapides</h3>
              <p className="text-xs text-navy/45 mb-2">Les essentiels, en un clic.</p>
              <div className="divide-y divide-navy/5">
                {[
                  ['fa-file-signature', 'Voir les demandes de devis', 'demandes'],
                  ['fa-images', 'Gérer mon portfolio', 'portfolio'],
                  ['fa-chart-line', 'Mes statistiques', 'stats'],
                  ['fa-book-open', "Guide d'utilisation", 'guide'],
                ].map(([icon, label, to]) => (
                  <button key={to} onClick={() => changeTab(to)} className="w-full flex items-center gap-3 py-3 group text-left">
                    <span className="h-10 w-10 rounded-xl bg-bordeaux-soft text-bordeaux flex items-center justify-center shrink-0 group-hover:bg-bordeaux group-hover:text-white transition-colors"><i className={`fa-solid ${icon}`}></i></span>
                    <span className="text-sm font-semibold flex-1">{label}</span>
                    <i className="fa-solid fa-arrow-right text-navy/30 group-hover:text-bordeaux group-hover:translate-x-1 transition-all"></i>
                  </button>
                ))}
              </div>
            </div>
          </aside>
          </div>{/* fin grid */}
        </div>
      )}

      {/* ============ DEMANDES ============ */}
      {currentTab === 'bookings' && (
        <div className="space-y-4">
          {bookings === null ? <SkeletonList /> : list.length === 0 ? (
            <div className="card text-center py-16 text-navy/45"><EmptyFigure className="mx-auto mb-3 h-28 w-28" /><p className="font-semibold">Aucune demande reçue pour le moment.</p><p className="text-sm mt-1">Complétez votre profil et votre portfolio pour attirer des clients.</p></div>
          ) : (
            <div className="space-y-4 stagger">
              {list.map((b) => (
                <div key={b.id} className="card flex flex-col md:flex-row justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-heading font-bold text-lg">{b.client.first_name} {b.client.last_name}</span>
                      {b.client_badge && <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-sun-soft text-navy" title="Ce client a un abonnement Premium : répondre en priorité"><i className="fa-solid fa-crown text-sun mr-1"></i>Client Premium</span>}
                      {b.client_loyalty_badge && <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-bordeaux-soft text-bordeaux" title="Client régulier sur Desby"><i className="fa-solid fa-medal mr-1"></i>{b.client_loyalty_badge}</span>}
                      <StatusBadge status={b.status} />
                      {b.category && <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-vert-soft text-vert">{b.category.name}</span>}
                    </div>
                    <p className="text-sm text-navy/70"><i className="fa-solid fa-location-dot text-bordeaux w-5"></i>{b.address}</p>
                    <p className="text-sm text-navy/70"><i className="fa-solid fa-clipboard w-5 text-navy/40"></i>{b.description}</p>
                    <p className="text-sm text-navy/70"><i className="fa-regular fa-calendar w-5 text-navy/40"></i>{new Date(b.scheduled_at).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })}</p>
                    {b.estimated_price && <p className="text-sm font-bold text-bordeaux"><i className="fa-solid fa-coins w-5"></i>{Number(b.estimated_price).toLocaleString('fr-FR')} FCFA</p>}
                    {b.cancellation_reason && <p className="text-xs text-red-600">Motif : {b.cancellation_reason}</p>}
                  </div>
                  <div className="flex md:flex-col flex-wrap items-center gap-1.5 shrink-0 md:w-40">
                    {b.status === 'en_attente' && (
                      <>
                        <button onClick={() => { setAcceptTarget(b); setAcceptPrice(b.estimated_price || ''); }} className="btn-primary !py-2 text-sm sm:!py-2.5 sm:!px-4 sm:min-w-[130px]" title="Accepter la demande"><i className="fa-solid fa-check sm:mr-2"></i><span className="hidden sm:inline">Accepter</span><span className="sm:hidden">OK</span></button>
                        <button onClick={() => setRefuseTarget(b.id)} className="btn-outline !py-2 text-sm sm:!py-2.5 sm:!px-4 sm:min-w-[130px] !border-red-300 !text-red-600 hover:!bg-red-600 hover:!text-white" title="Refuser la demande"><i className="fa-solid fa-xmark sm:mr-2"></i><span className="hidden sm:inline">Refuser</span></button>
                      </>
                    )}
                    {b.status === 'confirmee' && (
                      <button disabled={busy} onClick={() => startIntervention(b)} className="btn-primary !py-2 text-sm sm:!py-2.5 sm:!px-4 sm:min-w-[130px]" title="Démarrer l'intervention"><i className="fa-solid fa-play sm:mr-2"></i><span className="hidden sm:inline">Démarrer</span></button>
                    )}
                    {(b.status === 'confirmee' || b.status === 'terminee') && (
                      <button onClick={() => downloadDevis(b)} className="btn-outline !py-2 text-sm sm:!py-2.5 sm:!px-4 sm:min-w-[130px] !border-bordeaux !text-bordeaux hover:!bg-bordeaux hover:!text-white" title="Générer le devis PDF"><i className="fa-solid fa-file-pdf sm:mr-2"></i><span className="hidden sm:inline">Devis</span></button>
                    )}
                    {b.status === 'terminee' && (
                      <button onClick={() => downloadFacture(b)} className="btn-primary !py-2 text-sm sm:!py-2.5 sm:!px-4 sm:min-w-[130px]" title="Générer la facture PDF"><i className="fa-solid fa-file-invoice-dollar sm:mr-2"></i><span className="hidden sm:inline">Facture</span></button>
                    )}
                    <KebabMenu align="left" ariaLabel="Plus d'actions" actions={[
                      (b.status === 'confirmee' || b.status === 'terminee') && { label: 'Générer le devis', icon: 'fa-file-pdf', onClick: () => downloadDevis(b) },
                      b.status === 'terminee' && { label: 'Rapport intervention', icon: 'fa-file-signature', onClick: () => downloadReport(b) },
                      b.status === 'terminee' && !clientRated[b.id] && { label: 'Noter le client', icon: 'fa-star', onClick: () => { setClientRatingBooking(b); setClientRating(5); setClientRatingComment(''); } },
                    ].filter(Boolean)} />
                    {b.status === 'terminee' && clientRated[b.id] && (
                      <span className="text-xs text-vert font-bold"><i className="fa-solid fa-circle-check mr-1"></i>Évalué</span>
                    )}
                    {b.escrow_status === 'held' && b.status === 'terminee' && (
                      <span className="text-xs text-navy/55 font-semibold self-center">En attente de validation du client pour la libération des fonds.</span>
                    )}
                    {b.status === 'en_cours' && <span className="text-xs text-navy/55 font-semibold self-center">Le client validera la fin des travaux.</span>}
                    {artisanTracking[b.id] && artisanTracking[b.id].client?.latitude && (
                      <div className="w-full rounded-2xl bg-bordeaux-soft p-3 text-navy mt-2">
                        <div className="flex items-center gap-2 font-bold text-bordeaux">
                          <i className="fa-solid fa-location-dot animate-pulse"></i>
                          Position du client partagée
                        </div>
                        <div className="text-sm text-navy/70 mt-1">
                          Le client a partagé sa position pour que vous trouviez son domicile.
                          {artisanTracking[b.id].client?.first_name && <span className="block text-xs text-navy/50 mt-0.5">Partagé par {artisanTracking[b.id].client.first_name}</span>}
                          {artisanTracking[b.id].client?.location_shared_at && (
                            <span className="block text-xs text-navy/50 mt-0.5">
                              <i className="fa-regular fa-clock mr-1"></i>Dernière mise à jour : {new Date(artisanTracking[b.id].client.location_shared_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                          <a
                            href={`https://www.google.com/maps?q=${artisanTracking[b.id].client.latitude},${artisanTracking[b.id].client.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-2 rounded-full bg-bordeaux px-4 py-2 text-xs font-bold text-white hover:bg-bordeaux-dark transition-colors"
                          >
                            <i className="fa-solid fa-map-location-dot"></i> Ouvrir dans Google Maps
                          </a>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const lat = artisanTracking[b.id].client.latitude;
                                const lng = artisanTracking[b.id].client.longitude;
                                navigator.clipboard?.writeText(`${lat}, ${lng}`).then(() => toast('Coordonnées copiées.', 'success')).catch(() => toast('Copie impossible.', 'error'));
                              }}
                              className="inline-flex items-center gap-1.5 rounded-full border border-bordeaux/30 bg-white px-3 py-1.5 text-xs font-bold text-bordeaux hover:bg-bordeaux-soft transition-colors"
                            >
                              <i className="fa-solid fa-copy"></i> Copier
                            </button>
                            <a
                              href={`https://wa.me/?text=${encodeURIComponent('Position du client : https://www.google.com/maps?q=' + artisanTracking[b.id].client.latitude + ',' + artisanTracking[b.id].client.longitude)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 transition-opacity"
                            >
                              <i className="fa-brands fa-whatsapp"></i> WhatsApp
                            </a>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  {b.escrow_status === 'held' && (
                    <p className="text-xs font-semibold text-navy/60 md:w-full"><i className="fa-solid fa-lock text-bordeaux mr-1"></i>Fonds bloqués via escrow — libération après validation client.</p>
                  )}
                  {b.escrow_status === 'disputed' && (
                    <p className="text-xs font-semibold text-red-600 md:w-full"><i className="fa-solid fa-triangle-exclamation mr-1"></i>Litige ouvert par le client — la plateforme examine la situation. Les fonds restent bloqués.</p>
                  )}
                  {b.escrow_status === 'refunded' && (
                    <p className="text-xs font-semibold text-navy/60 md:w-full"><i className="fa-solid fa-rotate-left mr-1"></i>Litige résolu : remboursement du client au titre de la garantie.</p>
                  )}
                  {b.escrow_status === 'released' && (
                    <p className="text-xs font-semibold text-vert md:w-full"><i className="fa-solid fa-circle-check mr-1"></i>Paiement libéré par le client.</p>
                  )}
                  {b.escrow_status === 'reprise' && (
                    <p className="text-xs font-semibold text-bordeaux md:w-full"><i className="fa-solid fa-arrows-rotate mr-1"></i>Reprise confiée à un autre technicien par la plateforme (garantie Satisfait ou Refait).</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {currentTab === 'demandes' && <QuoteOpportunities />}
      {currentTab === 'forum' && <ForumPanel />}
      {currentTab === 'messages' && <Chat partnerKey="client" quickReplies />}
      {currentTab === 'contacts' && <ContactsPanel />}
      {currentTab === 'portfolio' && <PortfolioManager />}
      {currentTab === 'tutorials' && <TutorialsArtisanPanel />}
      {currentTab === 'availability' && <AvailabilityEditor />}
      {currentTab === 'stats' && <StatsPanel />}
      {currentTab === 'reviews' && <ReviewsPanel />}

      {/* ============ PROFIL ============ */}
      {currentTab === 'profile' && (
        <div className="mb-6"><DesbyCard /></div>
      )}

      {currentTab === 'profile' && (
        <form onSubmit={saveProfile} className="card max-w-3xl space-y-6">
          <h3 className="font-heading text-xl font-bold">Mon profil technicien</h3>
          <AvatarUploader />

          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="label-field">Prénom</label><input className="input-field" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} /></div>
            <div><label className="label-field">Nom</label><input className="input-field" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></div>
            <div><label className="label-field">Ville principale</label><CitySelect value={form.city || ''} onChange={(v) => setForm({ ...form, city: v })} /></div>
            <div><label className="label-field">Années d'expérience</label><input type="number" min="0" className="input-field" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} /></div>
            <div><label className="label-field">Tarif minimum (FCFA)</label><input type="number" min="0" className="input-field" value={form.min} onChange={(e) => setForm({ ...form, min: e.target.value })} /></div>
            <div><label className="label-field">Tarif maximum (FCFA)</label><input type="number" min="0" className="input-field" value={form.max} onChange={(e) => setForm({ ...form, max: e.target.value })} /></div>
          </div>

          <div>
            <label className="label-field">Mes métiers *</label>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const on = catIds.includes(c.id);
                return (
                  <button type="button" key={c.id} onClick={() => setCatIds(on ? catIds.filter((x) => x !== c.id) : [...catIds, c.id])}
                    className={`px-4 py-2 rounded-full text-sm font-semibold border-2 transition-all active:scale-95 ${on ? 'bg-bordeaux border-bordeaux text-white' : 'border-vert-line hover:border-bordeaux/40'}`}>
                    {on && <i className="fa-solid fa-check mr-1.5 text-xs"></i>}{c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label-field">Zones d'intervention</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {zones.map((z) => (
                <span key={z} className="inline-flex items-center gap-2 pl-3.5 pr-2 py-1.5 rounded-full bg-vert-soft text-vert text-sm font-semibold">
                  <i className="fa-solid fa-location-dot text-xs"></i>{z}
                  <button type="button" onClick={() => setZones(zones.filter((x) => x !== z))} className="h-5 w-5 rounded-full hover:bg-vert hover:text-white text-xs" aria-label={`Retirer ${z}`}><i className="fa-solid fa-xmark"></i></button>
                </span>
              ))}
              {zones.length === 0 && <span className="text-sm text-navy/40">Aucune zone renseignée.</span>}
            </div>
            <div className="flex gap-2">
              <input className="input-field" placeholder="Ex : Cocody, Marcory…" value={zoneInput} onChange={(e) => setZoneInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addZone(); } }} />
              <button type="button" onClick={addZone} className="btn-outline shrink-0">Ajouter</button>
            </div>
          </div>

          <div><label className="label-field">Biographie & présentation</label><textarea rows={5} className="input-field" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Présentez votre parcours, vos spécialités, votre manière de travailler…" /></div>

          <button disabled={savingProfile} className="btn-primary !py-3">{savingProfile ? 'Enregistrement…' : 'Enregistrer les modifications'}</button>
        </form>
      )}

      {currentTab === 'profile' && (
        <div className="mt-6 space-y-6"><DangerZone /></div>
      )}

      {/* ============ ABONNEMENT ============ */}
      {currentTab === 'subscription' && <SubscriptionManager />}
      {currentTab === 'guide' && <GuideView role="artisan" embedded />}

      {/* ============ MODALES ============ */}
      {clientRatingBooking && (
        <div className="modal-backdrop">
          <form onSubmit={async (e) => {
            e.preventDefault();
            setClientRatingBusy(true);
            try {
              const r = await api.post(`/bookings/${clientRatingBooking.id}/client-review`, { rating: clientRating, comment: clientRatingComment.trim() || undefined });
              toast(r.data.message || 'Client évalué.', 'success');
              setClientRated((m) => ({ ...m, [clientRatingBooking.id]: true }));
              setClientRatingBooking(null);
            } catch (err) {
              toast(errorMessage(err, 'Notation impossible.'), 'error');
            } finally { setClientRatingBusy(false); }
          }} className="modal-panel max-w-md space-y-5">
            <button type="button" onClick={() => setClientRatingBooking(null)} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            <h3 className="font-heading text-2xl font-bold">Noter votre client</h3>
            <p className="text-sm text-navy/60">{clientRatingBooking.client?.first_name} {clientRatingBooking.client?.last_name} — réservation #{clientRatingBooking.id}</p>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setClientRating(n)} aria-label={`${n} étoile${n > 1 ? 's' : ''}`} className="text-4xl transition-transform hover:scale-110">
                  <i className={`fa-${n <= clientRating ? 'solid' : 'regular'} fa-star text-sun`}></i>
                </button>
              ))}
            </div>
            <textarea rows={3} value={clientRatingComment} onChange={(e) => setClientRatingComment(e.target.value)} maxLength={1000} className="input-field" placeholder="Commentaire (facultatif) : ponctualité, sérieux…" />
            <button disabled={clientRatingBusy} className="btn-primary w-full !py-3.5">{clientRatingBusy ? 'Envoi…' : 'Confirmer la note'}</button>
          </form>
        </div>
      )}

      {startTarget && (
        <div className="modal-backdrop">
          {startPhase === 'request' ? (
            <div className="modal-panel max-w-md space-y-5">
              <button type="button" onClick={() => setStartTarget(null)} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
              <span className="h-14 w-14 rounded-2xl bg-bordeaux-soft text-bordeaux flex items-center justify-center text-2xl"><i className="fa-solid fa-key"></i></span>
              <h3 className="font-heading text-2xl font-bold">Démarrer l'intervention</h3>
              <p className="text-sm text-navy/60">Pour des raisons de sécurité, le client doit vous communiquer son <strong>code à 6 chiffres</strong>. Il le recevra par email et dans ses notifications.</p>
              <button onClick={sendStartCode} disabled={startSending} className="btn-primary w-full !py-3.5">{startSending ? 'Envoi…' : 'Envoyer le code au client'}</button>
            </div>
          ) : (
            <form onSubmit={confirmStart} className="modal-panel max-w-md space-y-5">
              <button type="button" onClick={() => setStartTarget(null)} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
              <h3 className="font-heading text-2xl font-bold">Code du client</h3>
              <p className="text-sm text-navy/60">Demandez le code à 6 chiffres au client (il l'a reçu par email et dans ses notifications).</p>
              <div>
                <label className="label-field">Code à 6 chiffres *</label>
                <input autoFocus required inputMode="numeric" pattern="\d{6}" maxLength={6} value={startCode} onChange={(e) => setStartCode(e.target.value.replace(/\D/g, ''))} className="input-field text-center tracking-[.5em] text-2xl font-bold font-mono" placeholder="••••••" />
              </div>
              <div>
                <label className="label-field">Temps estimé d'arrivée (minutes)</label>
                <input type="number" min="1" max="240" value={startEta} onChange={(e) => setStartEta(e.target.value)} className="input-field" />
              </div>
              <button type="button" onClick={sendStartCode} disabled={startSending} className="text-sm font-semibold text-bordeaux hover:underline">{startSending ? 'Renvoi…' : 'Code perdu ? Renvoyer'}</button>
              <button disabled={startSending || startCode.length !== 6} className="btn-primary w-full !py-3.5">{startSending ? 'Envoi…' : 'Confirmer le démarrage'}</button>
            </form>
          )}
        </div>
      )}

      {acceptTarget && (
        <div className="modal-backdrop">
          <form onSubmit={confirmAccept} className="modal-panel max-w-md space-y-5">
            <button type="button" onClick={() => setAcceptTarget(null)} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            <h3 className="font-heading text-2xl font-bold">Accepter la demande</h3>
            <p className="text-sm text-navy/60">Vous pouvez confirmer ou ajuster le tarif qui sera affiché au client.</p>
            <div>
              <label className="label-field">Tarif convenu (FCFA)</label>
              <input type="number" min="0" value={acceptPrice} onChange={(e) => setAcceptPrice(e.target.value)} className="input-field" placeholder="Ex : 25000" />
              {profile.pricing?.min > 0 && <p className="text-xs text-navy/40 mt-1.5">Votre fourchette habituelle : {Number(profile.pricing.min).toLocaleString('fr-FR')} – {Number(profile.pricing.max).toLocaleString('fr-FR')} FCFA</p>}
            </div>
            <button disabled={busy} className="btn-primary w-full !py-3.5">{busy ? 'Confirmation…' : 'Confirmer la réservation'}</button>
          </form>
        </div>
      )}

      {refuseTarget && (
        <div className="modal-backdrop">
          <form onSubmit={confirmRefuse} className="modal-panel max-w-md space-y-5">
            <button type="button" onClick={() => setRefuseTarget(null)} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            <h3 className="font-heading text-2xl font-bold">Refuser la demande</h3>
            <div>
              <label className="label-field">Motif (visible par le client) *</label>
              <textarea required rows={4} value={refuseReason} onChange={(e) => setRefuseReason(e.target.value)} className="input-field" placeholder="Ex : planning complet cette semaine…" />
            </div>
            <button disabled={busy} className="w-full py-3.5 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors">{busy ? 'Envoi…' : 'Confirmer le refus'}</button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ArtisanDashboard;
