import CitySelect from '../components/CitySelect';
import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { errorMessage } from '../services/api';
import Tabs from '../components/ui/Tabs';
import { StatusBadge } from '../components/ui/Badge';
import { SkeletonList, SkeletonStats } from '../components/ui/Skeleton';
import Chat from '../components/Chat';
import KebabMenu from '../components/ui/KebabMenu';
import ContactsPanel from '../components/ContactsPanel';
import DangerZone from '../components/DangerZone';
import ClientQuoteRequests from '../components/quote/ClientQuoteRequests';
import SubscriptionManager from '../components/SubscriptionManager';
import GuideView from '../components/GuideView';
import GuideBanner from '../components/GuideBanner';
import AvatarUploader from '../components/AvatarUploader';
import KycBanner from '../components/KycBanner';
import LoyaltyCard from '../components/LoyaltyCard';
import TutorialsClientPanel from '../components/TutorialsClientPanel';
import KycModal from '../components/KycModal';
import ClientFeaturesSection from '../components/client/illustrations/ClientFeaturesSection';
import ClientIllustrationImage from '../components/client/illustrations/ClientIllustrationImage';
import { getCategoryEmojiFallback } from '../utils/iconHelper';
import { DEFAULT_AVATAR } from '../constants/avatar';

const TABS = [
  { id: 'overview', label: "Vue d'ensemble" },
  { id: 'bookings', label: 'Réservations' },
  { id: 'demandes', label: 'Devis' },
  { id: 'messages', label: 'Messagerie' },
  { id: 'contacts', label: 'Contacts' },
  { id: 'favorites', label: 'Favoris' },
  { id: 'tutorials', label: 'Tutos' },
  { id: 'subscription', label: 'Abonnement' },
  { id: 'profile', label: 'Profil' },
  { id: 'guide', label: 'Guide' },
];

const CRITERIA = [
  ['punctuality_rating', 'Ponctualité'],
  ['quality_rating', 'Qualité du travail'],
  ['value_rating', 'Rapport qualité-prix'],
  ['communication_rating', 'Communication'],
];

const StarPicker = ({ value, onChange, size = 'text-2xl' }) => (
  <div className="flex gap-1">
    {[1, 2, 3, 4, 5].map((n) => (
      <button key={n} type="button" onClick={() => onChange(n)} className={`${size} transition-transform hover:scale-125 active:scale-90 ${n <= value ? 'text-sun' : 'text-navy/15'}`} aria-label={`${n} étoile${n > 1 ? 's' : ''}`}>
        <i className="fa-solid fa-star"></i>
      </button>
    ))}
  </div>
);

const ClientDashboard = () => {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const currentTab = TABS.find((t) => t.id !== 'overview' && pathname.endsWith(`/${t.id}`))?.id || 'overview';
  const changeTab = (id) => navigate(id === 'overview' ? '/dashboard' : `/dashboard/${id}`);

  const [bookings, setBookings] = useState(null);
  const [tracking, setTracking] = useState({});
  const [entryCode, setEntryCode] = useState({});
  const [clientLocationSharedAt, setClientLocationSharedAt] = useState({}); // bookingId -> timestamp ISO
  const [favorites, setFavorites] = useState(null);
  const [categories, setCategories] = useState([]);
  const [searchCategory, setSearchCategory] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [busy, setBusy] = useState(false);

  // Avis
  const [review, setReview] = useState(null); // { bookingId }
  const [ratings, setRatings] = useState({ rating: 5, punctuality_rating: 5, quality_rating: 5, value_rating: 5, communication_rating: 5 });
  const [comment, setComment] = useState('');

  // Annulation
  const [cancel, setCancel] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  // KYC
  const [kycStatus, setKycStatus] = useState(user.kyc_status || 'none');
  const [kycRejectionReason, setKycRejectionReason] = useState('');
  const [kycModal, setKycModal] = useState(false);

  // Fidélisation : palier, badge et remise en cours
  const [loyalty, setLoyalty] = useState(null);
  const loadLoyalty = useCallback(async () => {
    try { const r = await api.get('/loyalty'); setLoyalty(r.data.loyalty); } catch { setLoyalty(null); }
  }, []);

  // Profil
  const [profile, setProfile] = useState({ first_name: user.first_name, last_name: user.last_name, city: user.city || '' });

  const loadBookings = useCallback(async () => {
    try {
      const res = await api.get('/bookings');
      setBookings(res.data.bookings);
    } catch { setBookings((b) => b || []); }
  }, []);

  const loadFavorites = useCallback(async () => {
    try {
      const res = await api.get('/favorites');
      setFavorites(res.data.favorites);
    } catch { setFavorites((f) => f || []); }
  }, []);

  useEffect(() => { loadBookings(); }, [currentTab, loadBookings]);

  // Code de démarrage : conserver la vue côté client sans ouvrir les notifications
  useEffect(() => {
    const targets = (bookings || []).filter((b) => b.status === 'confirmee');
    if (targets.length === 0) { setEntryCode({}); return undefined; }
    let cancelled = false;
    const fetchCodes = () => {
      Promise.all(targets.map((b) =>
        api.get(`/bookings/${b.id}/entry-code/current`).then((r) => [b.id, r.data]).catch(() => [b.id, null])
      )).then((results) => {
        if (cancelled) return;
        const map = {};
        results.forEach(([id, payload]) => { if (payload) map[id] = payload; });
        setEntryCode(map);
      });
    };
    fetchCodes();
    const iv = setInterval(fetchCodes, 20000);
    return () => { cancelled = true; clearInterval(iv); };
  }, [bookings]);
  useEffect(() => { loadLoyalty(); }, [loadLoyalty]);

  useEffect(() => { if (currentTab === 'favorites') loadFavorites(); }, [currentTab, loadFavorites]);
  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data.categories)).catch(() => {}); }, []);

  // KYC status
  const loadKyc = useCallback(async () => {
    try {
      const r = await api.get('/kyc/status');
      setKycStatus(r.data.kyc_status);
      if (r.data.document?.rejection_reason) setKycRejectionReason(r.data.document.rejection_reason);
    } catch { /* silencieux */ }
  }, []);
  useEffect(() => { loadKyc(); }, [loadKyc]);

  const submitReview = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.post('/reviews', { booking_id: review.bookingId, ...ratings, comment });
      toast(res.data.new_contact ? `Merci ! Votre avis est publié et ${res.data.artisan.first_name} fait maintenant partie de vos contacts.` : 'Merci ! Votre avis est publié.');
      setReview(null); setComment('');
      setRatings({ rating: 5, punctuality_rating: 5, quality_rating: 5, value_rating: 5, communication_rating: 5 });
      loadBookings();
    } catch (err) { toast(errorMessage(err, 'Publication impossible.'), 'error'); } finally { setBusy(false); }
  };

  const complete = async (id) => {
    setBusy(true);
    try {
      await api.patch(`/bookings/${id}/status`, { status: 'terminee' });
      toast("Intervention marquée comme terminée.");
      await loadBookings();
      loadLoyalty();
      setReview({ bookingId: id });
    } catch (err) { toast(errorMessage(err, 'Action impossible.'), 'error'); } finally { setBusy(false); }
  };

  const submitCancel = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.patch(`/bookings/${cancel}/status`, { status: 'annulee', cancellation_reason: cancelReason });
      toast('Réservation annulée.');
      setCancel(null); setCancelReason('');
      loadBookings();
    } catch (err) { toast(errorMessage(err, "Annulation impossible."), 'error'); } finally { setBusy(false); }
  };

  const reportDefect = async (b) => {
    if (!window.confirm('Signaler un défaut sur cette intervention ? Les fonds resteront bloqués pour médiation.')) return;
    setBusy(true);
    try {
      const r = await api.post(`/bookings/${b.id}/dispute`);
      toast(r.data.message || 'Litige ouvert.');
      loadBookings();
    } catch (err) { toast(errorMessage(err, 'Signalement impossible.'), 'error'); } finally { setBusy(false); }
  };

  const releaseFunds = async (b) => {
    if (!window.confirm('Valider la fin des travaux et libérer le paiement du technicien ? Cette action est définitive.')) return;
    setBusy(true);
    try {
      const r = await api.post(`/bookings/${b.id}/release`);
      toast(r.data.message || 'Fonds libérés.');
      loadBookings();
    } catch (err) { toast(errorMessage(err, 'Libération impossible.'), 'error'); } finally { setBusy(false); }
  };

  const payBooking = async (b) => {
    setBusy(true);
    try {
      const r = await api.post(`/bookings/${b.id}/pay`);
      if (r.data.checkout_url) {
        window.location.href = r.data.checkout_url;
        return;
      }
      toast('Paiement initialisé.', 'success');
    } catch (err) { toast(errorMessage(err, 'Paiement impossible.'), 'error'); } finally { setBusy(false); }
  };

  const payDeposit = async (b) => {
    setBusy(true);
    try {
      const r = await api.post(`/bookings/${b.id}/pay-deposit`);
      if (r.data.checkout_url) {
        window.location.href = r.data.checkout_url;
        return;
      }
      toast('Acompte initialisé.', 'success');
    } catch (err) { toast(errorMessage(err, "L'acompte est impossible."), 'error'); } finally { setBusy(false); }
  };

  // Le client partage sa position GPS avec le technicien (pour qu'il trouve le domicile)
  const shareClientLocation = async (b) => {
    if (!navigator.geolocation) {
      toast('La géolocalisation n\'est pas disponible sur votre appareil.', 'error');
      return;
    }
    setBusy(true);
    try {
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, maximumAge: 60000 });
      });
      const { latitude, longitude } = pos.coords;
      await api.post(`/bookings/${b.id}/location`, { latitude, longitude });
      setClientLocationSharedAt((prev) => ({ ...prev, [b.id]: new Date().toISOString() }));
      toast('Votre position a été partagée avec le technicien.', 'success');
    } catch (err) {
      toast(errorMessage(err, 'Impossible de partager votre position.'), 'error');
    } finally { setBusy(false); }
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
    } catch (err) { toast(errorMessage(err, 'Génération de la facture impossible.'), 'error'); }
  };

  const removeFavorite = async (artisanId) => {
    try {
      await api.post(`/favorites/${artisanId}/toggle`);
      setFavorites((f) => f.filter((a) => a.id !== artisanId));
      toast('Retiré de vos favoris.');
    } catch (err) { toast(errorMessage(err), 'error'); }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateProfile(profile);
      toast('Profil mis à jour.');
    } catch (err) { toast(errorMessage(err, 'Mise à jour impossible.'), 'error'); } finally { setBusy(false); }
  };

  const search = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchCategory) params.set('category_id', searchCategory);
    if (searchCity) params.set('city', searchCity);
    navigate(`/search?${params.toString()}`);
  };

  const list = bookings || [];
  const liveTracking = Object.values(tracking)[0];

  // Tracking « style VTC » : position + ETA de l'artisan en route (polling 30s)
  useEffect(() => {
    const enCours = (bookings || []).filter((b) => b.status === 'en_cours');
    if (enCours.length === 0) { setTracking({}); return; }
    let cancelled = false;
    const fetchAll = async () => {
      const results = await Promise.all(enCours.map((b) =>
        api.get(`/bookings/${b.id}/tracking`).then((r) => [b.id, r.data]).catch(() => [b.id, null])
      ));
      if (cancelled) return;
      const next = {};
      results.forEach(([id, d]) => { if (d) next[id] = d; });
      setTracking(next);
    };
    fetchAll();
    const iv = setInterval(fetchAll, 30000);
    return () => { cancelled = true; clearInterval(iv); };
  }, [bookings]);
  const nextBooking = list.filter((b) => b.status === 'confirmee').sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))[0];
  const when = (d) => new Date(d).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' });

  return (
    <div className="space-y-6">
      {/* KYC Banner */}
      <KycBanner kycStatus={kycStatus} rejectionReason={kycRejectionReason} onVerify={() => setKycModal(true)} />
      <KycModal open={kycModal} onClose={() => setKycModal(false)} onSuccess={loadKyc} />

      <div className="lg:hidden"><Tabs id="client" current={currentTab} onChange={changeTab} tabs={TABS} /></div>

      {/* ============ VUE D'ENSEMBLE ============ */}
      {currentTab === 'overview' && (
        <div className="space-y-6">
          <GuideBanner role="client" to="/dashboard/guide" />
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 space-y-6">
          {liveTracking && (
            <div className="card !bg-bordeaux brand-surface-bordeaux text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="h-12 w-12 rounded-2xl bg-white/15 flex items-center justify-center text-xl">
                  <i className="fa-solid fa-location-dot animate-pulse"></i>
                </span>
                <div>
                  <div className="font-heading text-lg font-bold">{liveTracking.artisan?.first_name || 'Votre artisan'} est en route</div>
                  <p className="text-sm text-white/75">
                    Arrivée estimée dans <strong className="text-white">{liveTracking.eta_minutes || 15} min</strong>
                    {liveTracking.started_at && ` · départ ${new Date(liveTracking.started_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`}
                  </p>
                </div>
              </div>
              <button onClick={() => changeTab('bookings')} className="btn-outline !border-white/40 !text-white hover:!bg-white hover:!text-bordeaux text-sm">Suivre en direct</button>
            </div>
          )}
          <div className="card !bg-bordeaux brand-surface-bordeaux text-white !p-8 relative overflow-hidden">
            <h3 className="font-heading text-3xl font-bold mb-2">Trouvez un technicien qualifié</h3>
            <p className="text-white/75 text-sm mb-6 max-w-xl">Recherchez par métier et par commune pour réserver une intervention en quelques clics.</p>
            <form onSubmit={search} className="brand-search p-2 rounded-2xl sm:rounded-full flex flex-col sm:flex-row gap-2">
              <select value={searchCategory} onChange={(e) => setSearchCategory(e.target.value)} className="flex-1 px-5 py-3 bg-transparent text-navy focus:outline-none">
                <option value="">Tous les métiers</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{getCategoryEmojiFallback(c.icon)} {c.name}</option>)}
              </select>
              <input value={searchCity} onChange={(e) => setSearchCity(e.target.value)} placeholder="Commune (ex : Cocody)" className="flex-1 px-5 py-3 text-navy bg-transparent focus:outline-none sm:border-l border-navy/10" />
              <button className="btn-primary !px-7"><i className="fa-solid fa-magnifying-glass"></i> Rechercher</button>
            </form>
          </div>

          {bookings === null ? <SkeletonStats count={3} /> : (
            <div className="grid sm:grid-cols-3 gap-5 stagger">
              {[
                { label: 'Réservations', v: list.length, icon: 'fa-calendar', c: 'bg-bordeaux text-white' },
                { label: 'En attente / confirmées', v: list.filter((b) => ['en_attente', 'confirmee'].includes(b.status)).length, icon: 'fa-hourglass-half', c: 'bg-sun-soft text-sun' },
                { label: 'Terminées', v: list.filter((b) => b.status === 'terminee').length, icon: 'fa-circle-check', c: 'bg-vert-soft text-vert' },
              ].map((t) => (
                <div key={t.label} className="card card-accent group">
                  <span className={`h-11 w-11 rounded-xl flex items-center justify-center ${t.c}`}><i className={`fa-solid ${t.icon} icon-bob`}></i></span>
                  <div className="mt-4 font-heading text-4xl font-extrabold">{t.v}</div>
                  <div className="text-sm text-navy/55 mt-1">{t.label}</div>
                </div>
              ))}
            </div>
          )}

          {nextBooking && (
            <div className="card !bg-vert text-white flex flex-col sm:flex-row justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-white/60">Prochaine intervention</div>
                <div className="font-heading text-2xl font-bold mt-1">{nextBooking.artisan.first_name} {nextBooking.artisan.last_name}</div>
                <p className="text-white/80 text-sm mt-1">{nextBooking.category?.name} · {nextBooking.address}</p>
              </div>
              <div className="sm:text-right"><div className="font-bold">{when(nextBooking.scheduled_at)}</div></div>
            </div>
          )}

          <div className="card">
            <div className="flex items-center justify-between mb-4"><h3 className="font-heading text-lg font-bold">Demandes récentes</h3><button onClick={() => changeTab('bookings')} className="text-sm font-semibold text-bordeaux hover:underline">Tout voir</button></div>
            {bookings === null ? <SkeletonList count={2} /> : list.length === 0 ? (
              <p className="text-center py-8 text-navy/45 text-sm">Aucune demande pour le moment. <Link to="/search" className="text-bordeaux font-semibold hover:underline">Trouver un technicien</Link></p>
            ) : (
              <div className="divide-y divide-navy/5">
                {list.slice(0, 5).map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="flex-1 min-w-[160px]"><div className="font-semibold text-sm">{b.artisan.first_name} {b.artisan.last_name}</div><div className="text-xs text-navy/45">{b.category?.name} · {new Date(b.scheduled_at).toLocaleDateString('fr-FR')}</div></div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
          </div>{/* fin col. principale */}

          {/* ===== Colonne latérale ===== */}
          <aside className="xl:col-span-4 space-y-6">
            {/* « Carte » du compte — même esprit que la maquette */}
            <div className="card !bg-bordeaux brand-surface-bordeaux text-white !p-6">
              <div className="text-[10px] font-bold uppercase tracking-[.22em] text-sun">Client vérifié</div>
              <div className="flex items-center gap-4 mt-2">
                <img src={user.avatar || DEFAULT_AVATAR} alt="" className="h-14 w-14 rounded-2xl object-cover ring-2 ring-white/25" />
                <div className="min-w-0">
                  <div className="font-heading text-xl font-bold leading-tight truncate">{user.first_name} {user.last_name?.[0]}.</div>
                  <div className="text-xs text-white/70">{user.city || 'Abidjan'}{user.created_at ? ` · membre depuis ${new Date(user.created_at).getFullYear()}` : ''}</div>
                </div>
              </div>
              <button onClick={() => changeTab('profile')} className="mt-5 w-full h-11 rounded-full bg-white text-bordeaux text-sm font-bold hover:bg-sun hover:text-navy transition-colors"><i className="fa-solid fa-pen mr-2"></i>Gérer mon profil</button>
            </div>

            <LoyaltyCard loyalty={loyalty} />

            {/* Actions rapides */}
            <div className="card">
              <h3 className="font-heading text-lg font-bold mb-1">Actions rapides</h3>
              <p className="text-xs text-navy/45 mb-2">Les essentiels, en un clic.</p>
              <div className="divide-y divide-navy/5">
                {[
                  ['fa-magnifying-glass', 'Trouver un technicien', '/search'],
                  ['fa-file-signature', 'Demander plusieurs devis', '/dashboard/demandes'],
                  ['fa-comments', 'Messagerie', '/dashboard/messages'],
                  ['fa-book-open', "Guide d'utilisation", '/dashboard/guide'],
                ].map(([icon, label, to]) => (
                  <Link key={to} to={to} className="flex items-center gap-3 py-3 group">
                    <span className="h-10 w-10 rounded-xl bg-bordeaux-soft text-bordeaux flex items-center justify-center shrink-0 group-hover:bg-bordeaux group-hover:text-white transition-colors"><i className={`fa-solid ${icon} icon-float`}></i></span>
                    <span className="text-sm font-semibold flex-1">{label}</span>
                    <i className="fa-solid fa-arrow-right text-navy/30 group-hover:text-bordeaux group-hover:translate-x-1 transition-all"></i>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
          </div>{/* fin grid */}
          <ClientFeaturesSection />
        </div>
      )}

      {/* ============ RÉSERVATIONS ============ */}
      {currentTab === 'bookings' && (
        bookings === null ? <SkeletonList /> : list.length === 0 ? (
          <div className="card text-center py-10 sm:py-16 px-6 text-navy/45">
            <div className="max-w-md mx-auto space-y-4">
              <ClientIllustrationImage src="/images/desby/sos-panne.jpg" alt="Cliente signalant une panne avec l'application Desby et un technicien disponible à proximité" icon="fa-bolt" ratio="aspect-[16/10]" loading="lazy" className="max-w-sm mx-auto" />
              <p className="font-semibold text-navy/70">Aucune réservation pour le moment.</p>
              <p className="text-sm text-navy/50">Photographiez la panne : des techniciens vérifiés près de chez vous peuvent intervenir.</p>
              <Link to="/search" className="btn-primary mt-2 inline-flex">Trouver un technicien</Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4 stagger">
            {list.map((b) => (
              <div key={b.id} className="card flex flex-col md:flex-row justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link to={`/artisans/${b.artisan_id}`} className="font-heading font-bold text-lg hover:text-bordeaux">{b.artisan.first_name} {b.artisan.last_name}</Link>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="text-sm text-navy/70"><i className="fa-solid fa-screwdriver-wrench w-5 text-bordeaux"></i>{b.category?.name} — {b.description}</p>
                  <p className="text-sm text-navy/70"><i className="fa-regular fa-calendar w-5 text-navy/40"></i>{when(b.scheduled_at)}</p>
                  {b.estimated_price && <p className="text-sm font-bold text-bordeaux"><i className="fa-solid fa-coins w-5"></i>{Number(b.estimated_price).toLocaleString('fr-FR')} FCFA</p>}
                  {b.cancellation_reason && <p className="text-xs text-red-600">Motif d'annulation : {b.cancellation_reason}</p>}
                  {b.escrow_status === 'held' && (
                    <p className="text-xs font-semibold text-navy/60"><i className="fa-solid fa-shield-halved text-bordeaux mr-1"></i>Paiement sous séquestre — libéré après votre validation.</p>
                  )}
                  {b.escrow_status === 'disputed' && (
                    <p className="text-xs font-semibold text-red-600"><i className="fa-solid fa-triangle-exclamation mr-1"></i>Litige en cours — la plateforme examine votre demande.</p>
                  )}
                  {b.escrow_status === 'refunded' && (
                    <p className="text-xs font-semibold text-vert"><i className="fa-solid fa-rotate-left mr-1"></i>Remboursé au titre de la garantie Satisfait ou Refait.</p>
                  )}
                  {b.escrow_status === 'reprise' && (
                    <p className="text-xs font-semibold text-bordeaux"><i className="fa-solid fa-arrows-rotate mr-1"></i>Reprise planifiée avec un nouveau technicien, à la charge de la plateforme.</p>
                  )}
                  {b.status === 'confirmee' && !entryCode[b.id] && (
                    <div className="rounded-2xl border border-dashed border-navy/15 px-4 py-2 text-[11px] text-navy/55 flex items-center gap-2"><i className="fa-solid fa-key text-navy/40"></i> Votre technicien doit demander un code pour démarrer l'intervention.</div>
                  )}
                  {b.status === 'confirmee' && entryCode[b.id]?.code && (
                    <div className="rounded-2xl bg-sun-soft border-2 border-sun/50 px-4 py-3 space-y-1">
                      <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-widest text-navy/60"><i className="fa-solid fa-key text-sun mr-1"></i> Code de démarrage (à donner au technicien)</div>
                      <div className="flex items-end gap-4 flex-wrap">
                        <div className="font-heading text-4xl sm:text-5xl font-extrabold text-navy tracking-[0.35em] pl-2 select-all" aria-label="Code de démarrage">{entryCode[b.id].code}</div>
                        <div className="text-[11px] text-navy/55 pb-1"><i className="fa-regular fa-clock mr-1"></i>Expire dans <strong>{entryCode[b.id].minutes_left} min</strong></div>
                      </div>
                      <p className="text-[11px] text-navy/45">Le technicien saisit ce code pour démarrer l'intervention. Il s'auto-détruit après usage.</p>
                    </div>
                  )}
                </div>
                <div className="flex md:flex-col flex-wrap gap-2 shrink-0 md:w-44">
                  {['en_attente', 'confirmee'].includes(b.status) && (
                    <button onClick={() => setCancel(b.id)} className="btn-outline !py-2 sm:!py-2.5 sm:!px-4 text-sm !border-red-300 !text-red-600 hover:!bg-red-600 hover:!text-white" title="Annuler la réservation"><i className="fa-solid fa-xmark sm:mr-1.5"></i><span className="hidden sm:inline">Annuler</span></button>
                  )}
                  {b.status === 'en_cours' && (
                    <button disabled={busy} onClick={() => complete(b.id)} className="btn-primary !py-2 sm:!py-2.5 sm:!px-4 text-sm" title="Marquer le travail comme terminé"><i className="fa-solid fa-flag-checkered sm:mr-1.5"></i><span className="hidden sm:inline">Terminer</span></button>
                  )}
                  {b.status === 'en_cours' && tracking[b.id] && (
                    <div className="w-full rounded-2xl bg-bordeaux-soft p-4 text-navy mt-2">
                      <div className="flex items-center gap-2 font-bold text-bordeaux">
                        <i className="fa-solid fa-location-dot animate-pulse"></i>
                        {tracking[b.id].artisan?.first_name || 'Votre artisan'} est en route
                      </div>
                      <div className="text-sm text-navy/70 mt-1">
                        Arrivée estimée dans <strong>{tracking[b.id].eta_minutes || 15} min</strong>
                        {tracking[b.id].started_at && <span className="block text-xs text-navy/50 mt-0.5">Démarré à {new Date(tracking[b.id].started_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>}
                      </div>
                    </div>
                  )}
                  {['confirmee', 'en_cours'].includes(b.status) && (
                    <>
                      <button disabled={busy} onClick={() => shareClientLocation(b)} className="btn-outline !py-2 sm:!py-2.5 text-sm !border-bordeaux !text-bordeaux hover:!bg-bordeaux hover:!text-white w-full">
                        <i className={`fa-solid ${clientLocationSharedAt[b.id] ? 'fa-refresh' : 'fa-location-dot'} mr-1.5`}></i>
                        {clientLocationSharedAt[b.id] ? 'Ma position ✓' : 'Ma position'}
                      </button>
                      {clientLocationSharedAt[b.id] && (
                        <span className="text-[11px] font-semibold text-vert w-full text-center block mt-1">
                          <i className="fa-solid fa-circle-check mr-1"></i>
                          Position partagée{' '}
                          <span className="text-navy/50 font-normal">
                            ({new Date(clientLocationSharedAt[b.id]).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })})
                          </span>
                        </span>
                      )}
                    </>
                  )}
                  {b.status === 'terminee' && !b.review && (
                    <button onClick={() => setReview({ bookingId: b.id })} className="btn-primary !py-2 sm:!py-2.5 sm:!px-4 text-sm" title="Laisser un avis"><i className="fa-solid fa-star sm:mr-1.5"></i><span className="hidden sm:inline">Laisser un avis</span></button>
                  )}
                  {(((b.escrow_status === 'none') || (b.escrow_status === 'held' && Number(b.deposit_amount || 0) > 0)) && ['en_cours', 'terminee'].includes(b.status)) && (() => {
                    const total = Number(b.estimated_price || 0);
                    const deposit = Number(b.deposit_amount || 0);
                    if (deposit > 0) {
                      const remaining = Math.max(0, total - deposit);
                      const pct = Math.min(100, Math.round((deposit / Math.max(1, total)) * 100));
                      return (
                        <div className="w-full">
                          <div className="flex items-center justify-between mb-1"><span className="text-[10px] font-bold uppercase tracking-wide text-vert"><i className="fa-solid fa-circle-check mr-1"></i>Acompte payé</span><span className="text-[10px] text-navy/45">{deposit.toLocaleString('fr-FR')} / {total.toLocaleString('fr-FR')} FCFA</span></div>
                          <div className="h-2 rounded-full bg-vert-soft overflow-hidden mb-2"><div className="h-full bg-vert rounded-full" style={{ width: `${pct}%` }} /></div>
                          <button disabled={busy} onClick={() => payBooking(b)} className="btn-primary !py-2.5 text-sm w-full"><i className="fa-solid fa-shield-halved"></i> Compléter le règlement ({remaining.toLocaleString('fr-FR')} FCFA)</button>
                        </div>
                      );
                    }
                    const half = Math.round(total * 0.5);
                    return (
                      <>
                        {b.status !== 'terminee' && total > 199 && (
                          <button disabled={busy} onClick={() => payDeposit(b)} className="btn-outline !py-2.5 text-sm !border-sun !text-[#a07400] hover:!bg-sun-soft w-full"><i className="fa-solid fa-coins"></i> Payer l'acompte 50 % ({half.toLocaleString('fr-FR')} FCFA)</button>
                        )}
                        <button disabled={busy} onClick={() => payBooking(b)} className="btn-primary !py-2.5 text-sm w-full"><i className="fa-solid fa-shield-halved"></i> Payer l'intervention ({total.toLocaleString('fr-FR')} FCFA)</button>
                      </>
                    );
                  })()}
                  {b.status === 'terminee' && b.escrow_status === 'held' && (
                    <>
                      <KebabMenu align="left" ariaLabel="Signaler un défaut" actions={[
                        { label: 'Signaler un défaut (garantie)', icon: 'fa-triangle-exclamation', onClick: () => reportDefect(b), danger: true },
                      ]} />
                      <button disabled={busy} onClick={() => releaseFunds(b)} className="btn-primary !py-2.5 text-sm"><i className="fa-solid fa-lock-open"></i> Valider & libérer les fonds</button>
                    </>
                  )}
                  {b.status === 'terminee' && (
                    <KebabMenu align="left" ariaLabel="Actions facture / rapport" actions={[
                      { label: 'Télécharger la facture', icon: 'fa-file-invoice-dollar', onClick: () => downloadFacture(b) },
                      { label: "Rapport d'intervention", icon: 'fa-file-signature', onClick: () => downloadReport(b) },
                    ]} />
                  )}
                  {b.review && <span className="text-sm text-vert font-bold self-center"><i className="fa-solid fa-star text-sun"></i> Évalué ({b.review.rating}/5)</span>}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {currentTab === 'demandes' && <ClientQuoteRequests />}
      {currentTab === 'messages' && <Chat partnerKey="artisan" />}
      {currentTab === 'contacts' && <ContactsPanel />}
      {currentTab === 'subscription' && <SubscriptionManager />}
      {currentTab === 'guide' && <GuideView role="client" embedded />}

      {/* ============ FAVORIS ============ */}
      {currentTab === 'favorites' && (
        favorites === null ? <SkeletonList count={3} />
        : favorites.length === 0 ? (
          <div className="card text-center py-10 sm:py-16 px-6 text-navy/45">
            <div className="max-w-md mx-auto space-y-4">
              <ClientIllustrationImage src="/images/desby/multi-services.jpg" alt="Techniciens Desby multi-métiers planifiant des entretiens" icon="fa-screwdriver-wrench" ratio="aspect-[16/10]" loading="lazy" className="max-w-sm mx-auto" />
              <p className="font-semibold text-navy/70">Aucun technicien en favori.</p>
              <p className="text-sm text-navy/50">Cliquez sur le cœur d'un profil pour le retrouver ici — pratique pour les entretiens réguliers.</p>
              <Link to="/search" className="btn-primary mt-2 inline-flex">Parcourir les techniciens</Link>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 stagger">
            {favorites.map((a) => (
              <div key={a.id} className="card card-accent group relative">
                <button onClick={() => removeFavorite(a.id)} className="absolute top-4 right-4 h-9 w-9 rounded-full bg-bordeaux-soft text-bordeaux hover:bg-bordeaux hover:text-white transition-colors" aria-label="Retirer des favoris"><i className="fa-solid fa-heart"></i></button>
                <div className="flex items-center gap-3">
                  <img src={a.avatar || DEFAULT_AVATAR} alt="" className="h-14 w-14 rounded-2xl object-cover" />
                  <div><div className="font-heading font-bold text-lg leading-tight">{a.first_name} {a.last_name}</div><div className="text-xs text-navy/50">{(a.artisan_profile?.categories || []).map((c) => c.name).join(' · ') || 'Technicien'}</div></div>
                </div>
                <div className="flex items-center justify-between mt-5 pt-4 border-t border-navy/5 text-sm">
                  <span className="font-bold"><i className="fa-solid fa-star text-sun mr-1"></i>{Number(a.artisan_profile?.average_rating || 0).toFixed(1)}</span>
                  <span className="text-navy/50"><i className="fa-solid fa-location-dot text-bordeaux mr-1"></i>{a.city || '—'}</span>
                </div>
                <Link to={`/artisans/${a.id}`} className="btn-primary w-full mt-4 !py-2.5 text-sm">Voir le profil</Link>
              </div>
            ))}
          </div>
        )
      )}

      {/* ============ TUTORIELS ============ */}
      {currentTab === 'tutorials' && <TutorialsClientPanel />}

      {/* ============ PROFIL ============ */}
      {currentTab === 'profile' && (
        <form onSubmit={saveProfile} className="card max-w-xl space-y-6">
          <h3 className="font-heading text-xl font-bold">Paramètres du profil</h3>
          <AvatarUploader />
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="label-field">Prénom</label><input className="input-field" value={profile.first_name} onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} /></div>
            <div><label className="label-field">Nom</label><input className="input-field" value={profile.last_name} onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} /></div>
          </div>
          <div><label className="label-field">Téléphone</label><input disabled value={user.phone} className="input-field !bg-vert-pale !text-navy/50 cursor-not-allowed" /></div>
          <div><label className="label-field">Ville de résidence</label><CitySelect value={profile.city || ''} onChange={(v) => setProfile({ ...profile, city: v })} /></div>
          <button disabled={busy} className="btn-primary !py-3">{busy ? 'Enregistrement…' : 'Mettre à jour mon profil'}</button>
        </form>
      )}

      {currentTab === 'profile' && (
        <div className="mt-6 space-y-6"><DangerZone /></div>
      )}

      {/* ============ MODALE AVIS ============ */}
      {review && (
        <div className="modal-backdrop">
          <form onSubmit={submitReview} className="modal-panel max-w-lg space-y-6">
            <button type="button" onClick={() => setReview(null)} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            <div className="text-center"><h3 className="font-heading text-2xl font-bold">Laisser un avis</h3><p className="text-sm text-navy/50 mt-1">Votre retour aide les autres clients à choisir.</p></div>
            <div className="text-center"><div className="text-xs font-bold uppercase tracking-widest text-navy/40 mb-2">Note globale</div><div className="flex justify-center"><StarPicker size="text-4xl" value={ratings.rating} onChange={(n) => setRatings({ ...ratings, rating: n })} /></div></div>
            <div className="grid sm:grid-cols-2 gap-4">
              {CRITERIA.map(([key, label]) => (
                <div key={key} className="space-y-1"><div className="text-xs font-semibold text-navy/60">{label}</div><StarPicker size="text-lg" value={ratings[key]} onChange={(n) => setRatings({ ...ratings, [key]: n })} /></div>
              ))}
            </div>
            <div><label className="label-field">Commentaire</label><textarea rows={4} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Partagez votre expérience avec ce technicien…" className="input-field" /></div>
            <button disabled={busy} className="btn-primary w-full !py-3.5">{busy ? 'Publication…' : "Publier l'avis"}</button>
          </form>
        </div>
      )}

      {/* ============ MODALE ANNULATION ============ */}
      {cancel && (
        <div className="modal-backdrop">
          <form onSubmit={submitCancel} className="modal-panel max-w-md space-y-5">
            <button type="button" onClick={() => setCancel(null)} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            <h3 className="font-heading text-2xl font-bold">Annuler la réservation</h3>
            <div><label className="label-field">Motif *</label><textarea required rows={3} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} className="input-field" placeholder="Ex : imprévu, problème résolu…" /></div>
            <button disabled={busy} className="w-full py-3.5 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors">{busy ? 'Annulation…' : "Confirmer l'annulation"}</button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ClientDashboard;
