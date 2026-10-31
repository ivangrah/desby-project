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
import ContactsPanel from '../components/ContactsPanel';
import PortfolioManager from '../components/artisan/PortfolioManager';
import AvailabilityEditor from '../components/artisan/AvailabilityEditor';
import StatsPanel from '../components/artisan/StatsPanel';
import ReviewsPanel from '../components/artisan/ReviewsPanel';
import AvatarUploader from '../components/AvatarUploader';
import SubscriptionManager from '../components/SubscriptionManager';
import GuideView from '../components/GuideView';
import GuideBanner from '../components/GuideBanner';

const TABS = [
  { id: 'overview', label: "Vue d'ensemble" },
  { id: 'bookings', label: 'Demandes' },
  { id: 'messages', label: 'Messagerie' },
  { id: 'contacts', label: 'Contacts' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'availability', label: 'Disponibilités' },
  { id: 'stats', label: 'Statistiques' },
  { id: 'reviews', label: 'Avis' },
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

  const loadBookings = useCallback(async () => {
    try {
      const res = await api.get('/bookings');
      setBookings(res.data.bookings);
    } catch (e) {
      setBookings((b) => b || []);
    }
  }, []);

  useEffect(() => { loadBookings(); }, [currentTab, loadBookings]);
  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data.categories)).catch(() => {}); }, []);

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
      toast(err.message || 'Mise à jour impossible.', 'error');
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
      <div className="lg:hidden"><Tabs id="artisan" current={currentTab} onChange={changeTab} tabs={TABS} /></div>

      {/* ============ VUE D'ENSEMBLE ============ */}
      {currentTab === 'overview' && (
        <div className="space-y-6">
          <GuideBanner role="artisan" to="/artisan/dashboard/guide" />
          {bookings === null ? <SkeletonStats /> : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 stagger">
              {[
                { label: 'Demandes reçues', v: list.length, icon: 'fa-inbox', c: 'bg-bordeaux text-white' },
                { label: 'Note moyenne', v: Number(profile.average_rating || 0).toFixed(1), icon: 'fa-star', c: 'bg-sun-soft text-sun' },
                { label: 'Terminées', v: list.filter((b) => b.status === 'terminee').length, icon: 'fa-circle-check', c: 'bg-vert-soft text-vert' },
                { label: 'Formule', v: sub?.plan ? sub.plan : 'free', icon: 'fa-crown', c: 'bg-navy text-white', cap: true },
              ].map((t) => (
                <div key={t.label} className="card card-accent group">
                  <span className={`h-11 w-11 rounded-xl flex items-center justify-center ${t.c}`}><i className={`fa-solid ${t.icon} icon-wiggle`}></i></span>
                  <div className={`mt-4 font-heading text-4xl font-extrabold ${t.cap ? 'capitalize' : ''}`}>{t.v}</div>
                  <div className="text-sm text-navy/55 mt-1">{t.label}</div>
                </div>
              ))}
            </div>
          )}

          {user.artisan_profile?.is_approved === false || profile.is_approved === false ? (
            <div className="card !border-sun/50 bg-sun-soft flex gap-4 items-start">
              <i className="fa-solid fa-hourglass-half text-xl mt-1"></i>
              <div><h4 className="font-heading font-bold text-lg">Votre profil est en cours de validation</h4><p className="text-sm text-navy/70 mt-1">Il ne sera visible des clients qu'après approbation par notre équipe. Complétez-le en attendant !</p></div>
            </div>
          ) : null}

          {done < profileChecklist.length && (
            <div className="card">
              <div className="flex items-center justify-between mb-3"><h4 className="font-heading font-bold text-lg">Complétez votre profil</h4><span className="text-sm font-bold text-bordeaux">{done}/{profileChecklist.length}</span></div>
              <div className="h-2 rounded-full bg-vert-soft overflow-hidden mb-4"><div className="h-full bg-bordeaux rounded-full transition-all duration-700" style={{ width: `${(done / profileChecklist.length) * 100}%` }}></div></div>
              <div className="flex flex-wrap gap-2">
                {profileChecklist.map((c) => (
                  <button key={c.label} onClick={() => changeTab(c.to)} className={`text-sm font-semibold px-3.5 py-2 rounded-full border-2 transition-colors ${c.ok ? 'border-vert-line bg-vert-soft text-vert' : 'border-navy/10 hover:border-bordeaux hover:text-bordeaux'}`}>
                    <i className={`fa-solid ${c.ok ? 'fa-check' : 'fa-plus'} mr-1.5 text-xs`}></i>{c.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {pending.length > 0 && (
            <div className="card !bg-bordeaux text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div><h4 className="font-heading text-xl font-bold">{pending.length} demande{pending.length > 1 ? 's' : ''} en attente de réponse</h4><p className="text-sm text-white/70 mt-1">Répondre vite améliore votre visibilité et vos chances d'être choisi.</p></div>
              <button onClick={() => changeTab('bookings')} className="btn-outline !bg-white !border-white !text-bordeaux hover:!bg-navy hover:!text-white hover:!border-navy shrink-0">Voir les demandes</button>
            </div>
          )}
        </div>
      )}

      {/* ============ DEMANDES ============ */}
      {currentTab === 'bookings' && (
        <div className="space-y-4">
          {bookings === null ? <SkeletonList /> : list.length === 0 ? (
            <div className="card text-center py-16 text-navy/45"><i className="fa-regular fa-envelope-open text-5xl mb-4 block"></i><p className="font-semibold">Aucune demande reçue pour le moment.</p><p className="text-sm mt-1">Complétez votre profil et votre portfolio pour attirer des clients.</p></div>
          ) : (
            <div className="space-y-4 stagger">
              {list.map((b) => (
                <div key={b.id} className="card flex flex-col md:flex-row justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-heading font-bold text-lg">{b.client.first_name} {b.client.last_name}</span>
                      {b.client_badge && <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-sun-soft text-navy" title="Ce client a un abonnement Premium : répondre en priorité"><i className="fa-solid fa-crown text-sun mr-1"></i>Client Premium</span>}
                      <StatusBadge status={b.status} />
                      {b.category && <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-vert-soft text-vert">{b.category.name}</span>}
                    </div>
                    <p className="text-sm text-navy/70"><i className="fa-solid fa-location-dot text-bordeaux w-5"></i>{b.address}</p>
                    <p className="text-sm text-navy/70"><i className="fa-solid fa-clipboard w-5 text-navy/40"></i>{b.description}</p>
                    <p className="text-sm text-navy/70"><i className="fa-regular fa-calendar w-5 text-navy/40"></i>{new Date(b.scheduled_at).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })}</p>
                    {b.estimated_price && <p className="text-sm font-bold text-bordeaux"><i className="fa-solid fa-coins w-5"></i>{Number(b.estimated_price).toLocaleString('fr-FR')} FCFA</p>}
                    {b.cancellation_reason && <p className="text-xs text-red-600">Motif : {b.cancellation_reason}</p>}
                  </div>
                  <div className="flex md:flex-col flex-wrap gap-2 shrink-0 md:w-44">
                    {b.status === 'en_attente' && (
                      <>
                        <button onClick={() => { setAcceptTarget(b); setAcceptPrice(b.estimated_price || ''); }} className="btn-primary !py-2.5 text-sm"><i className="fa-solid fa-check"></i> Accepter</button>
                        <button onClick={() => setRefuseTarget(b.id)} className="btn-outline !py-2.5 text-sm !border-red-300 !text-red-600 hover:!bg-red-600 hover:!text-white"><i className="fa-solid fa-xmark"></i> Refuser</button>
                      </>
                    )}
                    {b.status === 'confirmee' && (
                      <button disabled={busy} onClick={() => act(() => api.patch(`/bookings/${b.id}/status`, { status: 'en_cours' }), 'Intervention démarrée.')} className="btn-primary !py-2.5 text-sm"><i className="fa-solid fa-play"></i> Démarrer</button>
                    )}
                    {b.status === 'en_cours' && <span className="text-xs text-navy/55 font-semibold self-center">Le client validera la fin des travaux.</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {currentTab === 'messages' && <Chat partnerKey="client" quickReplies />}
      {currentTab === 'contacts' && <ContactsPanel />}
      {currentTab === 'portfolio' && <PortfolioManager />}
      {currentTab === 'availability' && <AvailabilityEditor />}
      {currentTab === 'stats' && <StatsPanel />}
      {currentTab === 'reviews' && <ReviewsPanel />}

      {/* ============ PROFIL ============ */}
      {currentTab === 'profile' && (
        <form onSubmit={saveProfile} className="card max-w-3xl space-y-6">
          <h3 className="font-heading text-xl font-bold">Mon profil artisan</h3>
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

      {/* ============ ABONNEMENT ============ */}
      {currentTab === 'subscription' && <SubscriptionManager />}
      {currentTab === 'guide' && <GuideView role="artisan" embedded />}

      {/* ============ MODALES ============ */}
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
