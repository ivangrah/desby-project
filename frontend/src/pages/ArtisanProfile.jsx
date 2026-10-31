import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { errorMessage } from '../services/api';
import { Skeleton } from '../components/ui/Skeleton';
import NotFound from './errors/NotFound';

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const TABS = [['about', 'À propos'], ['portfolio', 'Portfolio'], ['pricing', 'Tarifs'], ['reviews', 'Avis']];
const CRITERIA = [['punctuality_rating', 'Ponctualité'], ['quality_rating', 'Qualité'], ['value_rating', 'Prix'], ['communication_rating', 'Communication']];

const toDateInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

const Stars = ({ n }) => <span className="text-sun">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={`fa-${i <= Math.round(n) ? 'solid' : 'regular'} fa-star text-sm`}></i>)}</span>;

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
  const [lightbox, setLightbox] = useState(null); // { images, index }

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

  useEffect(() => {
    setState('loading');
    api.get(`/artisans/${id}`)
      .then((res) => { setArtisan(res.data.artisan); setForm((f) => ({ ...f, category_id: res.data.artisan.categories?.[0]?.id || '' })); setState('ok'); })
      .catch((e) => setState(e.response?.status === 404 ? 'missing' : 'error'));
  }, [id]);

  useEffect(() => {
    if (!isClient || !artisan) return;
    api.get('/favorites/ids').then((r) => setIsFav(r.data.ids.includes(artisan.user_id))).catch(() => {});
  }, [isClient, artisan]);

  // Créneaux libres du jour choisi
  useEffect(() => {
    if (!form.date || !artisan) return;
    setLoadingSlots(true);
    setForm((f) => ({ ...f, time: '' }));
    api.get(`/artisans/${artisan.user_id}/slots`, { params: { date: form.date } })
      .then((r) => setSlots(r.data.slots))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [form.date, artisan]);

  // « Réserver à nouveau » depuis les contacts : la fenêtre de réservation s'ouvre directement
  useEffect(() => {
    if (state === 'ok' && searchParams.get('book') === '1' && isClient) {
      setDone(false); setOpen(true);
      searchParams.delete('book'); setSearchParams(searchParams, { replace: true });
    }
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const requireLogin = () => {
    toast('Connectez-vous pour continuer.', 'info');
    navigate('/login');
  };

  const toggleFav = async () => {
    if (!isAuthenticated) return requireLogin();
    try {
      const r = await api.post(`/favorites/${artisan.user_id}/toggle`);
      setIsFav(r.data.is_favorite);
      toast(r.data.message);
    } catch (e) { toast(errorMessage(e), 'error'); }
  };

  const share = async () => {
    const url = window.location.href;
    const text = `Découvrez ${artisan.user.first_name} ${artisan.user.last_name} sur Desby`;
    if (navigator.share) { try { await navigator.share({ title: text, url }); return; } catch { return; } }
    try { await navigator.clipboard.writeText(url); toast('Lien copié dans le presse-papiers.'); } catch { window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank'); }
  };

  // Ouvre la messagerie directement sur la discussion avec cet artisan (aucun message n'est envoyé à sa place)
  const contact = () => {
    if (!isAuthenticated) return requireLogin();
    navigate(`/dashboard/messages?with=${artisan.user_id}`);
  };

  const openPrice = () => {
    if (!isAuthenticated) return requireLogin();
    setOffer({ amount: '', booking_id: '', note: '' });
    setPriceOpen(true);
    api.get(`/contacts/${artisan.user_id}/bookings`).then((r) => {
      setOpenBookings(r.data.bookings);
      if (r.data.bookings.length === 1) setOffer((o) => ({ ...o, booking_id: String(r.data.bookings[0].id) }));
    }).catch(() => setOpenBookings([]));
  };

  const submitOffer = async (e) => {
    e.preventDefault();
    const amount = parseInt(offer.amount, 10);
    if (!amount || amount < 1) return toast('Indiquez un montant valide.', 'error');
    setPriceSaving(true);
    try {
      await api.post('/messages', {
        artisan_id: artisan.user_id,
        offer_amount: amount,
        booking_id: offer.booking_id || undefined,
        content: offer.note.trim() || undefined,
      });
      toast(`Offre envoyée à ${artisan.user.first_name}. Retrouvez la réponse dans votre messagerie.`);
      setPriceOpen(false);
      navigate(`/dashboard/messages?with=${artisan.user_id}`);
    } catch (err) { toast(errorMessage(err, "L'offre n'a pas pu être envoyée."), 'error'); } finally { setPriceSaving(false); }
  };

  const openBooking = () => {
    if (!isAuthenticated) return requireLogin();
    setDone(false);
    setOpen(true);
  };

  const submitBooking = async (e) => {
    e.preventDefault();
    if (!form.time) return toast('Choisissez un créneau horaire.', 'error');
    setSaving(true);
    try {
      await api.post('/bookings', {
        artisan_id: artisan.user_id,
        category_id: form.category_id,
        description: form.description,
        address: form.address,
        scheduled_at: `${form.date} ${form.time}:00`,
        estimated_price: form.price ? parseFloat(form.price) : undefined,
      });
      setDone(true);
      setForm((f) => ({ ...f, description: '', address: '', date: '', time: '', price: '' }));
      setSlots(null);
    } catch (err) { toast(errorMessage(err, 'Réservation impossible.'), 'error'); } finally { setSaving(false); }
  };

  if (state === 'loading') {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="card flex gap-6"><Skeleton className="h-28 w-28 !rounded-2xl" /><div className="flex-1 space-y-3"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-4 w-1/4" /><Skeleton className="h-4 w-1/2" /></div></div>
        <Skeleton className="h-72" />
      </div>
    );
  }
  if (state === 'missing') return <NotFound />;
  if (state === 'error') {
    return (
      <div className="max-w-xl mx-auto py-24 text-center space-y-4 px-4">
        <i className="fa-solid fa-triangle-exclamation text-5xl text-bordeaux"></i>
        <h2 className="font-heading text-2xl font-bold">Impossible de charger ce profil</h2>
        <p className="text-navy/60">Vérifiez votre connexion puis réessayez.</p>
        <button onClick={() => window.location.reload()} className="btn-primary">Réessayer</button>
      </div>
    );
  }

  const u = artisan.user;
  const plan = u.subscription?.plan;
  const paid = plan && plan !== 'free';
  const portfolios = artisan.portfolios || [];
  const availability = (artisan.availabilities || []).filter((a) => a.is_available);
  const minDate = toDateInput(new Date());

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* En-tête */}
      <section className="card !p-6 sm:!p-8 flex flex-col md:flex-row gap-8 items-start relative animate-fade-up">
        {paid && <span className="absolute top-5 right-5 bg-bordeaux text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"><i className="fa-solid fa-crown text-sun mr-1.5"></i>{plan}</span>}
        {u.avatar ? <img src={u.avatar} alt="" className="h-28 w-28 rounded-3xl object-cover ring-4 ring-white shadow-card shrink-0" /> : (
          <div className="h-28 w-28 rounded-3xl bg-navy text-white flex items-center justify-center font-heading font-bold text-4xl shrink-0">{u.first_name[0]}{u.last_name[0]}</div>
        )}
        <div className="flex-grow space-y-4 min-w-0">
          <div>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold flex flex-wrap items-center gap-3">
              {u.first_name} {u.last_name}
              {artisan.verification_status === 'verified' && <span className="text-xs bg-vert-soft text-vert font-bold px-2.5 py-1 rounded-full uppercase tracking-wide"><i className="fa-solid fa-circle-check mr-1"></i>Vérifié</span>}
            </h1>
            <p className="text-navy/60 font-semibold mt-1">{artisan.categories?.map((c) => c.name).join(' · ') || 'Artisan'}</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
            <span><i className="fa-solid fa-star text-sun mr-1.5"></i><strong>{Number(artisan.average_rating).toFixed(1)}</strong> ({artisan.total_reviews} avis)</span>
            <span><i className="fa-solid fa-business-time text-bordeaux mr-1.5"></i><strong>{artisan.experience_years} ans</strong> d'expérience</span>
            <span><i className="fa-solid fa-location-dot text-bordeaux mr-1.5"></i>{u.city || 'Côte d\'Ivoire'}</span>
            <span><i className="fa-solid fa-flag-checkered text-vert mr-1.5"></i>{artisan.total_bookings} intervention{artisan.total_bookings > 1 ? 's' : ''}</span>
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            {canAct && <button onClick={openBooking} className="btn-primary"><i className="fa-regular fa-calendar-check"></i> Réserver</button>}
            {canAct && <button onClick={contact} className="btn-outline"><i className="fa-regular fa-comment"></i> Contacter</button>}
            {canAct && <button onClick={openPrice} className="btn-outline !border-bordeaux !text-bordeaux hover:!bg-bordeaux hover:!text-white"><i className="fa-solid fa-tag"></i> Proposer un prix</button>}
            {canAct && <button onClick={toggleFav} className={`h-12 w-12 rounded-full border-2 transition-all active:scale-90 ${isFav ? 'bg-bordeaux border-bordeaux text-white' : 'border-navy/15 hover:border-bordeaux hover:text-bordeaux'}`} aria-label="Favori"><motion.i key={String(isFav)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500 }} className={`fa-${isFav ? 'solid' : 'regular'} fa-heart`} /></button>}
            <button onClick={share} className="h-12 w-12 rounded-full border-2 border-navy/15 hover:border-navy hover:bg-navy hover:text-white transition-colors" aria-label="Partager"><i className="fa-solid fa-share-nodes"></i></button>
          </div>
        </div>
      </section>

      {/* Onglets */}
      <section className="card !p-0 overflow-hidden">
        <div className="flex border-b border-navy/5 overflow-x-auto p-2 gap-1">
          {TABS.map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`relative px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${tab === k ? 'text-white' : 'text-navy/55 hover:text-navy'}`}>
              {tab === k && <motion.span layoutId="profile-tab" className="absolute inset-0 rounded-full bg-navy" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
              <span className="relative">{label}{k === 'portfolio' ? ` (${portfolios.length})` : k === 'reviews' ? ` (${artisan.reviews?.length || 0})` : ''}</span>
            </button>
          ))}
        </div>

        <div className="p-6 sm:p-8 animate-fade-up" key={tab}>
          {tab === 'about' && (
            <div className="space-y-8">
              <div><h3 className="font-heading text-xl font-bold mb-2">Biographie</h3><p className="text-navy/70 leading-relaxed whitespace-pre-line">{artisan.bio || "Cet artisan n'a pas encore rédigé sa présentation."}</p></div>
              <div className="grid sm:grid-cols-2 gap-8 pt-6 border-t border-navy/5">
                <div>
                  <h4 className="font-heading text-lg font-bold mb-3">Zones d'intervention</h4>
                  <div className="flex flex-wrap gap-2">
                    {artisan.intervention_zones?.length > 0 ? artisan.intervention_zones.map((z) => <span key={z} className="bg-vert-soft text-vert font-semibold text-sm px-3 py-1.5 rounded-full"><i className="fa-solid fa-location-dot mr-1.5 text-xs"></i>{z}</span>) : <span className="text-sm text-navy/40">Non précisé</span>}
                  </div>
                </div>
                <div>
                  <h4 className="font-heading text-lg font-bold mb-3">Disponibilités</h4>
                  {availability.length > 0 ? (
                    <ul className="space-y-1.5 text-sm">
                      {[1, 2, 3, 4, 5, 6, 0].map((n) => { const a = availability.find((x) => x.day_of_week === n); return (
                        <li key={n} className={`flex justify-between ${a ? '' : 'text-navy/30'}`}><span className="font-semibold">{DAYS[n]}</span><span>{a ? `${a.start_time.slice(0, 5)} – ${a.end_time.slice(0, 5)}` : 'Fermé'}</span></li>
                      ); })}
                    </ul>
                  ) : <span className="text-sm text-navy/40">Du lundi au dimanche, selon accord.</span>}
                </div>
              </div>
            </div>
          )}

          {tab === 'portfolio' && (
            portfolios.length === 0 ? <div className="text-center py-14 text-navy/40"><i className="fa-regular fa-images text-5xl mb-3 block"></i>Aucune réalisation publiée pour le moment.</div> : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 stagger">
                {portfolios.map((p) => (
                  <button key={p.id} onClick={() => setLightbox({ images: p.images, index: 0, title: p.title })} className="text-left rounded-2xl overflow-hidden bg-vert-pale group shadow-soft hover:shadow-card transition-shadow">
                    <div className="relative h-52 overflow-hidden">
                      <img src={p.images?.[0]} alt={p.title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                      {p.images?.length > 1 && <span className="absolute bottom-3 right-3 bg-navy/80 text-white text-xs font-bold px-2.5 py-1 rounded-full"><i className="fa-regular fa-images mr-1"></i>{p.images.length}</span>}
                    </div>
                    <div className="p-4"><h4 className="font-heading font-bold">{p.title}</h4>{p.description && <p className="text-sm text-navy/55 mt-1 line-clamp-2">{p.description}</p>}</div>
                  </button>
                ))}
              </div>
            )
          )}

          {tab === 'pricing' && (
            <div className="max-w-md rounded-2xl overflow-hidden border border-navy/5">
              <table className="w-full text-sm">
                <thead className="bg-vert-soft"><tr><th className="px-5 py-3 text-left">Prestation</th><th className="px-5 py-3 text-left">Tarif estimé</th></tr></thead>
                <tbody className="divide-y divide-navy/5 font-medium">
                  <tr><td className="px-5 py-4">Intervention</td><td className="px-5 py-4 font-bold text-bordeaux">{artisan.pricing?.min > 0 || artisan.pricing?.max > 0 ? `${Number(artisan.pricing.min).toLocaleString('fr-FR')} – ${Number(artisan.pricing.max).toLocaleString('fr-FR')} FCFA` : 'Sur devis'}</td></tr>
                  <tr><td className="px-5 py-4">Déplacement</td><td className="px-5 py-4 font-bold text-vert">Selon la distance</td></tr>
                </tbody>
              </table>
              <p className="text-xs text-navy/40 p-4 bg-vert-pale">Le prix final est confirmé par l'artisan lors de l'acceptation de votre demande.</p>
            </div>
          )}

          {tab === 'reviews' && (
            artisan.reviews?.length ? (
              <div className="divide-y divide-navy/5">
                {artisan.reviews.map((r) => (
                  <div key={r.id} className="py-6 first:pt-0 space-y-3">
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex items-center gap-3"><div className="h-11 w-11 rounded-xl bg-navy text-white flex items-center justify-center font-heading font-bold text-sm">{r.client.first_name[0]}{r.client.last_name[0]}</div><div><div className="font-semibold">{r.client.first_name} {r.client.last_name[0]}.</div><div className="text-xs text-navy/40">{new Date(r.created_at).toLocaleDateString('fr-FR', { dateStyle: 'long' })}</div></div></div>
                      <div className="text-right"><Stars n={r.rating} /><div className="text-xs font-bold mt-0.5">{r.rating}/5</div></div>
                    </div>
                    {r.comment && <p className="text-navy/70 leading-relaxed">{r.comment}</p>}
                    <div className="flex flex-wrap gap-2">{CRITERIA.filter(([k]) => r[k]).map(([k, l]) => <span key={k} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-vert-pale">{l} {r[k]}/5</span>)}</div>
                    {r.artisan_reply && <div className="bg-vert-pale rounded-xl p-4 ml-4 border-l-4 border-bordeaux"><span className="text-xs font-bold text-bordeaux block mb-1">Réponse de l'artisan</span><p className="text-sm text-navy/70">{r.artisan_reply}</p></div>}
                  </div>
                ))}
              </div>
            ) : <div className="text-center py-14 text-navy/40"><i className="fa-regular fa-star text-5xl mb-3 block"></i>Aucun avis pour le moment.</div>
          )}
        </div>
      </section>

      {/* Galerie plein écran */}
      <AnimatePresence>
        {lightbox && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[120] bg-navy/95 flex flex-col items-center justify-center p-4" onClick={() => setLightbox(null)}>
            <button className="absolute top-5 right-5 h-11 w-11 rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            <motion.img key={lightbox.index} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} src={lightbox.images[lightbox.index]} alt={lightbox.title} className="max-h-[78vh] max-w-full rounded-2xl object-contain" onClick={(e) => e.stopPropagation()} />
            <p className="text-white font-heading font-bold mt-4">{lightbox.title} {lightbox.images.length > 1 && <span className="text-white/50 font-body font-medium text-sm">· {lightbox.index + 1}/{lightbox.images.length}</span>}</p>
            {lightbox.images.length > 1 && (
              <div className="flex gap-3 mt-4" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => setLightbox({ ...lightbox, index: (lightbox.index - 1 + lightbox.images.length) % lightbox.images.length })} className="btn-outline !bg-transparent !text-white !border-white/30 hover:!bg-white hover:!text-navy"><i className="fa-solid fa-arrow-left"></i></button>
                <button onClick={() => setLightbox({ ...lightbox, index: (lightbox.index + 1) % lightbox.images.length })} className="btn-outline !bg-transparent !text-white !border-white/30 hover:!bg-white hover:!text-navy"><i className="fa-solid fa-arrow-right"></i></button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Proposer un prix */}
      {priceOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setPriceOpen(false)}>
          <form onSubmit={submitOffer} className="modal-panel max-w-md space-y-5">
            <button type="button" onClick={() => setPriceOpen(false)} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            <div>
              <span className="h-12 w-12 rounded-2xl bg-bordeaux text-white flex items-center justify-center text-lg mb-3"><i className="fa-solid fa-tag"></i></span>
              <h3 className="font-heading text-2xl font-bold">Proposer un prix à {u.first_name}</h3>
              <p className="text-sm text-navy/50 mt-1">Votre offre arrive dans sa messagerie : il peut l'accepter, la refuser ou faire une contre-proposition.</p>
            </div>

            {artisan.pricing?.min > 0 && (
              <div className="rounded-xl bg-vert-pale px-4 py-3 text-sm flex items-center gap-3"><i className="fa-solid fa-circle-info text-vert"></i><span>Tarif habituel : <strong>{Number(artisan.pricing.min).toLocaleString('fr-FR')} – {Number(artisan.pricing.max).toLocaleString('fr-FR')} FCFA</strong></span></div>
            )}

            <div>
              <label className="label-field">Votre prix (FCFA) *</label>
              <div className="relative"><input autoFocus required type="number" min="1" inputMode="numeric" value={offer.amount} onChange={(e) => setOffer({ ...offer, amount: e.target.value })} placeholder="Ex : 20000" className="input-field !pr-16 text-lg font-bold" /><span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-navy/40">FCFA</span></div>
            </div>

            <div>
              <label className="label-field">Pour quelle intervention ?</label>
              <select value={offer.booking_id} onChange={(e) => setOffer({ ...offer, booking_id: e.target.value })} className="input-field">
                <option value="">Discussion libre (pas encore de réservation)</option>
                {openBookings.map((b) => <option key={b.id} value={b.id}>Réservation #{b.id} · {b.category || 'Intervention'} · {new Date(b.scheduled_at).toLocaleDateString('fr-FR')}{b.estimated_price ? ` · ${Number(b.estimated_price).toLocaleString('fr-FR')} FCFA` : ''}</option>)}
              </select>
              <p className="text-xs text-navy/40 mt-1.5">{offer.booking_id ? "S'il accepte, le prix de cette réservation sera mis à jour automatiquement." : "Sans réservation, c'est une simple discussion de prix : vous pourrez réserver ensuite."}</p>
            </div>

            <div><label className="label-field">Message (facultatif)</label><textarea rows={3} maxLength={200} value={offer.note} onChange={(e) => setOffer({ ...offer, note: e.target.value })} placeholder="Ex : Je suis un ancien client, pouvez-vous faire un geste ?" className="input-field" /></div>

            <button disabled={priceSaving} className="btn-primary w-full !py-3.5">{priceSaving ? 'Envoi…' : "Envoyer l'offre"}</button>
          </form>
        </div>
      )}

      {/* Réservation */}
      {open && (
        <div className="modal-backdrop">
          <div className="modal-panel max-w-lg">
            <button onClick={() => setOpen(false)} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>

            {done ? (
              <div className="text-center space-y-4 py-6">
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }} className="h-20 w-20 mx-auto rounded-full bg-vert-soft text-vert flex items-center justify-center text-4xl"><i className="fa-solid fa-check"></i></motion.span>
                <h3 className="font-heading text-2xl font-bold">Demande envoyée !</h3>
                <p className="text-sm text-navy/60">{u.first_name} a été notifié et pourra confirmer ou refuser ce créneau. Vous serez prévenu dès sa réponse.</p>
                <button onClick={() => { setOpen(false); navigate('/dashboard/bookings'); }} className="btn-primary">Suivre mes demandes</button>
              </div>
            ) : (
              <form onSubmit={submitBooking} className="space-y-5">
                <div><h3 className="font-heading text-2xl font-bold">Réserver {u.first_name}</h3><p className="text-sm text-navy/50 mt-1">Choisissez un créneau parmi ses disponibilités.</p></div>

                {artisan.categories?.length > 1 && (
                  <div><label className="label-field">Métier concerné</label>
                    <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input-field">{artisan.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                )}

                <div>
                  <label className="label-field">Date *</label>
                  <input type="date" required min={minDate} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="input-field" />
                </div>

                {form.date && (
                  <div>
                    <label className="label-field">Créneau horaire *</label>
                    {loadingSlots ? <div className="flex gap-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-11 w-20 !rounded-full" />)}</div> : slots?.length ? (
                      <div className="flex flex-wrap gap-2">
                        {slots.map((s) => (
                          <button key={s.time} type="button" disabled={!s.available} onClick={() => setForm({ ...form, time: s.time })}
                            className={`px-4 py-2.5 rounded-full text-sm font-semibold border-2 transition-all active:scale-95 ${form.time === s.time ? 'bg-bordeaux border-bordeaux text-white' : s.available ? 'border-vert-line hover:border-bordeaux' : 'border-transparent bg-vert-pale text-navy/25 line-through cursor-not-allowed'}`}>{s.time}</button>
                        ))}
                      </div>
                    ) : <p className="text-sm text-navy/50 bg-vert-pale rounded-xl p-3">Aucun créneau libre ce jour-là. Essayez une autre date.</p>}
                  </div>
                )}

                <div><label className="label-field">Adresse complète *</label><input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Ex : Cocody Angré, Rue L14, Villa 12" className="input-field" /></div>
                <div><label className="label-field">Description du besoin *</label><textarea required minLength={10} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Décrivez précisément le problème (10 caractères minimum)" className="input-field" /></div>
                <div><label className="label-field">Budget indicatif (FCFA, facultatif)</label><input type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Ex : 25000" className="input-field" /></div>

                <button disabled={saving} className="btn-primary w-full !py-3.5">{saving ? 'Envoi…' : 'Envoyer la demande'}</button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ArtisanProfile;
