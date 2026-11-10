import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api, { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { safeUrl } from '../utils/safeUrl';
import { useToast } from '../context/ToastContext';
import { DEFAULT_AVATAR } from '../constants/avatar';

const REPLIES = ['Bonjour, je suis disponible.', 'Je passe demain, à quelle heure ?', 'Pouvez-vous envoyer une photo ?', 'Merci, à bientôt !'];
const timeOf = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const fcfa = (n) => `${Number(n).toLocaleString('fr-FR')} FCFA`;

const OFFER_STATUS = {
  pending: ['En attente de réponse', 'bg-sun-soft text-navy'],
  accepted: ['Acceptée', 'bg-vert-soft text-vert'],
  declined: ['Refusée ou remplacée', 'bg-red-50 text-red-600'],
};

const Avatar = ({ p, size = 'h-11 w-11' }) => (
  <img src={p?.avatar || DEFAULT_AVATAR} alt="" className={`${size} rounded-xl object-cover shrink-0`} />
);

// Fenêtre « Nouvelle discussion » : contacts habituels + recherche
function NewChat({ open, onClose, onPick, role }) {
  const toast = useToast();
  const [contacts, setContacts] = useState(null);
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [starting, setStarting] = useState(null);

  useEffect(() => {
    if (!open) return;
    setQ(''); setResults(null);
    api.get('/contacts').then((r) => setContacts(r.data.contacts)).catch(() => setContacts([]));
  }, [open]);

  useEffect(() => {
    if (q.trim().length < 2) { setResults(null); return undefined; }
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const r = await api.get('/contacts/search', { params: { q: q.trim() } });
        setResults(r.data.results);
      } catch { setResults([]); } finally { setSearching(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const pick = async (u) => {
    setStarting(u.id);
    try {
      const r = await api.post('/conversations/start', { user_id: u.id });
      onPick(r.data.conversation);
      onClose();
    } catch (e) { toast(errorMessage(e, 'Impossible de démarrer la discussion.'), 'error'); } finally { setStarting(null); }
  };

  const Row = ({ u }) => (
    <button onClick={() => pick(u)} disabled={starting === u.id} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-vert-pale text-left transition-colors">
      <Avatar p={u} />
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-sm truncate">{u.first_name} {u.last_name}</div>
        <div className="text-xs text-navy/45 truncate">
          {u.categories?.length ? u.categories.join(' · ') : u.role === 'client' ? 'Client' : 'Technicien'}{u.city ? ` · ${u.city}` : ''}
        </div>
      </div>
      <div className="flex flex-col items-end gap-1 shrink-0">
        {u.is_contact ? <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-vert text-white"><i className="fa-solid fa-handshake mr-1"></i>{u.deals} marché{u.deals > 1 ? 's' : ''}</span>
          : u.bookings > 0 && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-vert-soft text-vert">{u.bookings} réservation{u.bookings > 1 ? 's' : ''}</span>}
        {u.is_favorite && <span className="text-[11px] font-bold text-bordeaux"><i className="fa-solid fa-heart"></i> Favori</span>}
        {u.has_conversation && <span className="text-[11px] text-navy/40">Discussion existante</span>}
      </div>
      {starting === u.id && <i className="fa-solid fa-spinner animate-spin text-bordeaux"></i>}
    </button>
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24 }} className="bg-white rounded-2xl w-full max-w-lg shadow-elevated max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-6 pb-3 relative">
              <button onClick={onClose} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
              <h3 className="font-heading text-2xl font-bold">Nouvelle discussion</h3>
              <p className="text-sm text-navy/50 mt-1">{role === 'client' ? 'Écrivez à un technicien que vous connaissez, ou cherchez-en un pour négocier un prix.' : 'Écrivez à un de vos clients, par exemple pour convenir d’un tarif.'}</p>
              <div className="relative mt-4">
                <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-navy/30"></i>
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={role === 'client' ? 'Nom, métier ou ville…' : 'Nom ou ville du client…'} className="input-field !pl-11" />
              </div>
            </div>

            <div className="overflow-y-auto px-3 pb-4 min-h-[180px]">
              {q.trim().length >= 2 ? (
                <>
                  <div className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-widest text-navy/40">Résultats</div>
                  {searching && results === null ? <p className="text-center text-sm text-navy/40 py-8"><i className="fa-solid fa-spinner animate-spin mr-2"></i>Recherche…</p>
                    : results?.length ? results.map((u) => <Row key={u.id} u={u} />)
                    : <p className="text-center text-sm text-navy/40 py-8">Aucun résultat pour « {q} ».</p>}
                </>
              ) : (
                <>
                  {contacts === null ? <p className="text-center text-sm text-navy/40 py-8"><i className="fa-solid fa-spinner animate-spin mr-2"></i>Chargement…</p> : (
                    <>
                      {contacts.some((u) => u.is_contact) && (
                        <>
                          <div className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-widest text-vert"><i className="fa-solid fa-handshake mr-1"></i>Mes contacts de confiance</div>
                          {contacts.filter((u) => u.is_contact).map((u) => <Row key={u.id} u={u} />)}
                        </>
                      )}
                      {contacts.some((u) => !u.is_contact) && (
                        <>
                          <div className="px-3 pt-3 pb-1 text-[11px] font-bold uppercase tracking-widest text-navy/40">Autres personnes en lien avec vous</div>
                          {contacts.filter((u) => !u.is_contact).map((u) => <Row key={u.id} u={u} />)}
                        </>
                      )}
                      {contacts.length === 0 && <p className="text-center text-sm text-navy/40 py-8 px-6">{role === 'client' ? 'Vous n’avez pas encore de contact. Tapez un nom ou un métier ci-dessus pour trouver un technicien.' : 'Vos clients apparaîtront ici dès qu’ils vous auront contacté ou réservé.'}</p>}
                    </>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Messagerie partagée client / artisan : nouvelle discussion, négociation de prix, pièces jointes, non lus
export default function Chat({ partnerKey, quickReplies = false }) {
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [loadedList, setLoadedList] = useState(false);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [quoting, setQuoting] = useState(null);
  const [loading, setLoading] = useState(false);
  const [newChat, setNewChat] = useState(false);

  // Messages vocaux (MediaRecorder)
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const cancelRecordRef = useRef(false);
  const startedAtRef = useRef(0);

  // Offre de prix
  const [offerOpen, setOfferOpen] = useState(false);
  const [offer, setOffer] = useState({ amount: '', booking_id: '', note: '' });
  const [bookings, setBookings] = useState([]);

  // Devis détaillé (technicien uniquement) : lignes + total + pièce jointe PDF
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quote, setQuote] = useState({ items: [{ label: '', qty: 1, unit_price: 0 }], note: '' });
  const [quoteFile, setQuoteFile] = useState(null);

  // ── Conclure le marché (client) ──
  const [concludeOpen, setConcludeOpen] = useState(false);
  const [concluding, setConcluding] = useState(false);
  const [categories, setCategories] = useState([]);
  const [concludeForm, setConcludeForm] = useState({ address: '', price: '', date: '', time: '', description: '', category_id: '' });
  const [concludedBooking, setConcludedBooking] = useState(null);
  const [sharingLocation, setSharingLocation] = useState(false);
  const [locationShared, setLocationShared] = useState(false);

  const fileRef = useRef(null);
  const bottom = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get('/conversations');
      setConversations(res.data.conversations);
    } catch (e) { /* silencieux */ } finally { setLoadedList(true); }
  }, []);

  useEffect(() => {
    loadConversations();
    const t = setInterval(loadConversations, 10000);
    return () => clearInterval(t);
  }, [loadConversations]);

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.categories || [])).catch(() => {});
  }, []);

  // Durée d'enregistrement + coupure automatique à 60 s
  useEffect(() => {
    if (!recording) return undefined;
    const iv = setInterval(() => {
      const secs = Math.floor((Date.now() - startedAtRef.current) / 1000);
      setElapsed(secs);
      if (secs >= 60) stopRecording();
    }, 200);
    return () => clearInterval(iv);
  }, [recording]); // eslint-disable-line react-hooks/exhaustive-deps

  const blobToFile = (blob) => {
    const type = blob.type || 'audio/webm';
    const ext = /ogg/.test(type) ? 'ogg' : /mp4/.test(type) ? 'm4a' : /mpeg/.test(type) ? 'mp3' : 'webm';
    return new File([blob], `voix-${Date.now()}.${ext}`, { type });
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) { toast("L'enregistrement vocal n'est pas supporté par ce navigateur.", 'error'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      cancelRecordRef.current = false;
      rec.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (cancelRecordRef.current) return;
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        send({ content: '', file: blobToFile(blob) });
      };
      recorderRef.current = rec;
      startedAtRef.current = Date.now();
      setElapsed(0);
      setRecording(true);
      rec.start();
    } catch (err) {
      toast(err?.name === 'NotAllowedError' ? "Microphone refusé : autorisez l'accès au micro." : "Impossible d'enregistrer l'audio.", 'error');
    }
  };

  const stopRecording = () => {
    cancelRecordRef.current = false;
    try { recorderRef.current?.stop(); } catch { /* déjà arrêté */ }
    recorderRef.current = null;
    setRecording(false);
    setElapsed(0);
  };

  const cancelRecording = () => {
    cancelRecordRef.current = true;
    try { recorderRef.current?.stop(); } catch { /* déjà arrêté */ }
    recorderRef.current = null;
    setRecording(false);
    setElapsed(0);
    toast('Message vocal annulé.', 'info');
  };

  useEffect(() => {
    if (categories.length && !concludeForm.category_id) {
      setConcludeForm((f) => ({ ...f, category_id: categories[0].id }));
    }
  }, [categories]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = useCallback((conv) => {
    setActive(conv);
    setOfferOpen(false);
    setConversations((cs) => (cs.some((c) => c.id === conv.id) ? cs.map((c) => (c.id === conv.id ? { ...c, unread_count: 0 } : c)) : [{ ...conv, unread_count: 0 }, ...cs]));
  }, []);

  const handleConclude = async (e) => {
    e.preventDefault();
    if (!concludeForm.description || concludeForm.description.trim().length < 10) {
      toast('Décrivez le besoin (au moins 10 caractères).', 'error'); return;
    }
    if (!concludeForm.address || !concludeForm.date || !concludeForm.time) {
      toast('Lieu, date et heure sont obligatoires.', 'error'); return;
    }
    setConcluding(true);
    try {
      const r = await api.post('/bookings', {
        artisan_id: active.artisan.id,
        category_id: concludeForm.category_id || categories[0]?.id,
        description: concludeForm.description,
        address: concludeForm.address,
        scheduled_at: `${concludeForm.date}T${concludeForm.time}`,
        estimated_price: concludeForm.price ? Number(concludeForm.price) : undefined,
      });
      const booking = r.data.booking;
      setConcludedBooking(booking);
      // Annonce dans la conversation
      try {
        await api.post('/messages', { conversation_id: active.id, content: `✅ Marché conclu — RDV le ${concludeForm.date} à ${concludeForm.time}, ${concludeForm.address}${concludeForm.price ? ', ' + concludeForm.price + ' FCFA' : ''}. Réservation #${booking.id}.` });
      } catch { /* silencieux */ }
      toast('Marché conclu — réservation créée.', 'success');
    } catch (err) {
      toast(errorMessage(err, 'Impossible de conclure le marché.'), 'error');
    } finally {
      setConcluding(false);
    }
  };

  const shareLocationForLatest = async () => {
    if (concludedBooking) { shareLocation(); return; }
    if (!active) return;
    try {
      const r = await api.get(`/contacts/${active.artisan.id}/bookings`);
      const list = r.data.bookings || [];
      if (!list.length) { toast('Aucune réservation en cours avec ce technicien. Concluez d\'abord un marché.', 'info'); return; }
      const b = list[0];
      setConcludedBooking(b);
      setLocationShared(false);
      // déclenche le partage immédiatement
      if (!navigator.geolocation) { toast('Géolocalisation non supportée.', 'error'); return; }
      setSharingLocation(true);
      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          await api.post(`/bookings/${b.id}/location`, { latitude: pos.coords.latitude, longitude: pos.coords.longitude });
          setConcludedBooking({ ...b, latitude: pos.coords.latitude, longitude: pos.coords.longitude, location_shared_at: new Date().toISOString() });
          setLocationShared(true);
          toast('Position partagée avec le technicien.', 'success');
        } catch (e) { toast(errorMessage(e, 'Impossible de partager la position.'), 'error'); }
        finally { setSharingLocation(false); }
      }, (err) => {
      setSharingLocation(false);
      const msg = err?.code === 1 ? 'Permission refusée : autorisez la localisation dans votre navigateur.'
        : err?.code === 2 ? 'Position indisponible (GPS/réseau). Réessayez.'
        : err?.code === 3 ? 'Délai dépassé. Réessayez.'
        : 'Position non disponible.';
      toast(msg, 'error');
    }, { timeout: 15000, enableHighAccuracy: false, maximumAge: 60000 });
    } catch (e) { toast(errorMessage(e, 'Impossible de récupérer les réservations.'), 'error'); }
  };

  const shareLocation = () => {
    if (!concludedBooking) return;
    if (!navigator.geolocation) { toast('Géolocalisation non supportée par ce navigateur.', 'error'); return; }
    setSharingLocation(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        await api.post(`/bookings/${concludedBooking.id}/location`, { latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setConcludedBooking((b) => b ? { ...b, latitude: pos.coords.latitude, longitude: pos.coords.longitude, location_shared_at: new Date().toISOString() } : b);
        setLocationShared(true);
        toast('Votre position a été partagée avec le technicien.', 'success');
      } catch (e) { toast(errorMessage(e, 'Impossible de partager la position.'), 'error'); }
      finally { setSharingLocation(false); }
    }, (err) => {
      setSharingLocation(false);
      const msg = err?.code === 1 ? 'Permission refusée : autorisez la localisation dans votre navigateur.'
        : err?.code === 2 ? 'Position indisponible (GPS/réseau). Réessayez.'
        : err?.code === 3 ? 'Délai dépassé. Réessayez.'
        : 'Position non disponible.';
      toast(msg, 'error');
    }, { timeout: 15000, enableHighAccuracy: false, maximumAge: 60000 });
  };

  // Lien direct « ?with=ID » (depuis le profil d'un artisan) : ouvre la discussion avec cette personne
  useEffect(() => {
    const withId = params.get('with');
    if (!withId) return;
    api.post('/conversations/start', { user_id: Number(withId) })
      .then((r) => open(r.data.conversation))
      .catch((e) => toast(errorMessage(e, 'Discussion impossible.'), 'error'))
      .finally(() => { params.delete('with'); setParams(params, { replace: true }); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Messages de la conversation ouverte : rafraîchis toutes les 3 s
  useEffect(() => {
    if (!active) return undefined;
    let stop = false;
    const fetchMessages = async () => {
      try {
        const res = await api.get(`/conversations/${active.id}/messages`);
        if (!stop) setMessages(res.data.messages);
      } catch (e) { /* silencieux */ }
    };
    setMessages([]);
    setLoading(true);
    fetchMessages().finally(() => !stop && setLoading(false));
    const t = setInterval(fetchMessages, 3000);
    return () => { stop = true; clearInterval(t); };
  }, [active?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length]);

  // Réservations négociables, chargées à l'ouverture du panneau « Proposer un prix »
  useEffect(() => {
    if (!offerOpen || !active) return;
    api.get(`/conversations/${active.id}/bookings`).then((r) => {
      setBookings(r.data.bookings);
      setOffer((o) => ({ ...o, booking_id: o.booking_id || (r.data.bookings.length === 1 ? String(r.data.bookings[0].id) : '') }));
    }).catch(() => setBookings([]));
  }, [offerOpen, active?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async ({ content, file } = {}) => {
    const body = content ?? text;
    if ((!body || !body.trim()) && !file) return;
    setSending(true);
    try {
      let res;
      const quoteId = quoting?.id;
      if (file) {
        const fd = new FormData();
        fd.append('conversation_id', active.id);
        if (body) fd.append('content', body);
        fd.append('attachment', file);
        if (quoteId) fd.append('reply_to_id', quoteId);
        res = await api.post('/messages', fd);
      } else {
        res = await api.post('/messages', { conversation_id: active.id, content: body, reply_to_id: quoteId || undefined });
      }
      const created = res.data.data;
      const withQuote = quoting ? { ...created, reply_to: quoting._snapshot } : created;
      setMessages((prev) => [...prev, withQuote]);
      setText('');
      setQuoting(null);
      loadConversations();
    } catch (e) {
      toast(errorMessage(e, "Le message n'a pas pu être envoyé."), 'error');
    } finally { setSending(false); }
  };

  // Index des messages par id (pour le rendu des citations)
  const byId = useMemo(() => Object.fromEntries(messages.map((m) => [m.id, m])), [messages]);

  const startQuote = (m) => {
    const snippet = {
      id: m.id,
      sender_name: m.sender_id === user.id ? 'Vous' : `${partner(active)?.first_name} ${partner(active)?.last_name?.[0] ?? ''}.`.trim(),
      snippet: String(m.content || (m.type === 'image' ? '📷 Image' : m.type === 'quote' ? 'Devis' : m.type === 'offer' ? 'Offre' : m.type === 'audio' ? '🎤 Message vocal' : m.type === 'video' ? '📹 Appel vidéo' : 'Message')).replace(/\s+/g, ' ').slice(0, 90),
    };
    setQuoting({ ...m, _snapshot: snippet });
  };

  // Appel vidéo (Pro technicien / Premium client) — ouvre un salon Jitsi et le copie dans la discussion
  const startVideoCall = async () => {
    try {
      const r = await api.post(`/conversations/${active.id}/video-call`);
      const { room_url } = r.data;
      window.open(room_url, '_blank', 'noopener,noreferrer');
      const r2 = await api.get(`/conversations/${active.id}/messages`);
      setMessages(r2.data.messages || []);
      loadConversations();
      toast('Salon créé — votre interlocuteur a été notifié.', 'success');
    } catch (e) {
      toast(errorMessage(e, "Appel vidéo impossible."), 'error');
    }
  };

  const sendOffer = async (e) => {
    e.preventDefault();
    const amount = parseInt(offer.amount, 10);
    if (!amount || amount < 1) return toast('Indiquez un montant valide.', 'error');
    setSending(true);
    try {
      const res = await api.post('/messages', {
        conversation_id: active.id,
        offer_amount: amount,
        booking_id: offer.booking_id || undefined,
        content: offer.note.trim() || undefined,
      });
      setMessages((prev) => [...prev.map((m) => (m.type === 'offer' && m.offer_status === 'pending' ? { ...m, offer_status: 'declined' } : m)), res.data.data]);
      setOffer({ amount: '', booking_id: '', note: '' });
      setOfferOpen(false);
      loadConversations();
      toast('Offre envoyée.');
    } catch (err) { toast(errorMessage(err, "L'offre n'a pas pu être envoyée."), 'error'); } finally { setSending(false); }
  };

  const quoteTotal = () => quote.items.reduce((s, it) => s + (Number(it.qty || 0) * Number(it.unit_price || 0)), 0);

  const addQuoteItem = () => setQuote({ ...quote, items: [...quote.items, { label: '', qty: 1, unit_price: 0 }] });

  const updateQuoteItem = (i, field, value) => {
    const items = [...quote.items];
    items[i][field] = value;
    setQuote({ ...quote, items });
  };

  const removeQuoteItem = (i) => {
    if (quote.items.length <= 1) return;
    setQuote({ ...quote, items: quote.items.filter((_, k) => k !== i) });
  };

  const sendQuote = async (e) => {
    e.preventDefault();
    const items = quote.items.filter((it) => it.label.trim() && Number(it.qty) > 0);
    if (items.length === 0) return toast('Ajoutez au moins une ligne au devis.', 'error');
    const file = quoteFile;
    if (!file || file.type !== 'application/pdf') return toast('Joignez le document PDF du devis.', 'error');
    setSending(true);
    try {
      const fd = new FormData();
      fd.append('conversation_id', active.id);
      if (quote.note.trim()) fd.append('content', quote.note.trim());
      fd.append('attachment', file);
      items.forEach((it, i) => {
        fd.append(`quote_items[${i}][label]`, it.label.trim());
        fd.append(`quote_items[${i}][qty]`, String(it.qty));
        fd.append(`quote_items[${i}][unit_price]`, String(it.unit_price));
      });
      const res = await api.post('/messages', fd);
      setMessages((prev) => [...prev, res.data.data]);
      setQuote({ items: [{ label: '', qty: 1, unit_price: 0 }], note: '' });
      setQuoteFile(null);
      setQuoteOpen(false);
      setText('');
      loadConversations();
      toast('Devis envoyé.');
    } catch (err) { toast(errorMessage(err, "Le devis n'a pas pu être envoyé."), 'error'); } finally { setSending(false); }
  };

  const respond = async (m, action) => {
    try {
      const r = await api.post(`/messages/${m.id}/offer`, { action });
      setMessages((prev) => prev.map((x) => (x.id === m.id ? r.data.data : x)));
      toast(r.data.message);
    } catch (err) { toast(errorMessage(err, 'Action impossible.'), 'error'); }
  };

  const downloadDevis = async (m) => {
    try {
      const r = await api.get(`/artisan/devis/${m.id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([r.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `desby-devis-${m.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('Devis généré.');
    } catch (err) { toast(errorMessage(err, 'Génération du devis impossible.'), 'error'); }
  };

  const counter = (m) => {
    setOffer({ amount: '', booking_id: m.booking_id ? String(m.booking_id) : '', note: '' });
    setOfferOpen(true);
  };

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) return toast('Le fichier ne doit pas dépasser 2 Mo.', 'error');
    send({ content: '', file: f });
  };

  const pickQuoteFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.type !== 'application/pdf') return toast('Le fichier doit être au format PDF.', 'error');
    if (f.size > 2 * 1024 * 1024) return toast('Le fichier ne doit pas dépasser 2 Mo.', 'error');
    setQuoteFile(f);
  };

  const partner = (c) => c[partnerKey];
  const preview = (c) => {
    const m = c.last_message;
    if (!m) return 'Débuter la discussion';
    if (m.type === 'offer') return `💰 Offre : ${fcfa(m.offer_amount)}`;
    if (m.type === 'quote') return `🧾 Devis : ${fcfa(m.offer_amount)}`;
    if (m.type === 'audio') return '🎤 Message vocal';
    if (m.type !== 'text') return '📎 Pièce jointe';
    return m.content;
  };

  const hasPending = messages.some((m) => (m.type === 'offer' || m.type === 'quote') && m.offer_status === 'pending');
  const selectedBooking = bookings.find((b) => String(b.id) === String(offer.booking_id));

  return (
    <div className="card !p-0 flex h-[600px] overflow-hidden">
      {/* Liste */}
      <div className={`${active ? 'hidden sm:flex' : 'flex'} w-full sm:w-80 sm:border-r border-navy/5 flex-col`}>
        <div className="p-3 border-b border-navy/5">
          <button onClick={() => setNewChat(true)} className="btn-primary w-full !py-2.5 text-sm"><i className="fa-solid fa-pen-to-square"></i> Nouvelle discussion</button>
        </div>
        <div className="overflow-y-auto flex-1">
          {conversations.map((c) => {
            const p = partner(c);
            return (
              <button key={c.id} onClick={() => open(c)} className={`w-full p-4 text-left flex items-center gap-3 transition-colors border-b border-navy/5 ${active?.id === c.id ? 'bg-bordeaux-soft/50' : 'hover:bg-vert-pale'}`}>
                <Avatar p={p} />
                <div className="flex-grow min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-sm truncate ${c.unread_count ? 'font-extrabold' : 'font-semibold'}`}>{p.first_name} {p.last_name}</span>
                    {c.unread_count > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-bordeaux text-white text-[11px] font-bold flex items-center justify-center">{c.unread_count}</span>}
                  </div>
                  <div className={`text-xs truncate mt-0.5 ${c.unread_count ? 'text-navy font-semibold' : 'text-navy/45'}`}>{preview(c)}</div>
                </div>
              </button>
            );
          })}
          {loadedList && conversations.length === 0 && (
            <div className="text-center py-14 px-6">
              <div className="h-16 w-16 mx-auto rounded-2xl bg-bordeaux-soft flex items-center justify-center mb-4">
                <i className="fa-regular fa-comments text-2xl text-bordeaux"></i>
              </div>
              <p className="font-heading font-bold text-navy">Aucune discussion pour le moment</p>
              <p className="text-sm text-navy/50 mt-1 max-w-[220px] mx-auto">Démarrez une conversation pour négocier un tarif ou poser une question.</p>
              <button onClick={() => setNewChat(true)} className="btn-primary mt-4 !py-2.5 text-sm"><i className="fa-solid fa-pen-to-square"></i> Nouvelle discussion</button>
            </div>
          )}
        </div>
      </div>

      {/* Conversation */}
      <div className={`${active ? 'flex' : 'hidden sm:flex'} flex-grow flex-col min-w-0 bg-vert-pale/60`}>
        {active ? (
          <>
            <div className="shrink-0 px-5 py-3.5 bg-white border-b border-navy/5 flex items-center gap-3">
              <button className="sm:hidden h-9 w-9 rounded-full hover:bg-vert-soft" onClick={() => setActive(null)} aria-label="Retour"><i className="fa-solid fa-arrow-left"></i></button>
              <Avatar p={partner(active)} size="h-10 w-10" />
              <div className="min-w-0"><div className="font-heading font-bold leading-tight truncate">{partner(active).first_name} {partner(active).last_name}</div><div className="text-xs text-navy/40">{partnerKey === 'artisan' ? 'Technicien' : 'Client'}</div></div>
              <span className="ml-auto flex items-center gap-2">
                <button type="button" onClick={startVideoCall} className="h-10 w-10 rounded-full flex items-center justify-center bg-bordeaux text-white hover:bg-bordeaux-dark transition-colors" title="Démarrer un appel vidéo avec Votre interlocuteur" aria-label="Appel vidéo"><i className="fa-solid fa-video text-sm"></i></button>
                <span className="hidden xs:flex items-center gap-1.5 text-xs text-navy/40"><span className="h-2 w-2 rounded-full bg-vert-bright"></span>En direct</span>
              </span>
            </div>

            <div className="flex-grow min-h-0 p-5 overflow-y-auto space-y-3 flex flex-col">
              {loading && messages.length === 0 && <div className="text-center py-6 text-navy/40 text-sm">Chargement…</div>}
              {!loading && messages.length === 0 && (
                <div className="m-auto text-center text-navy/40 max-w-xs">
                  <i className="fa-regular fa-hand text-4xl mb-3 block"></i>
                  <p className="text-sm font-semibold">Dites bonjour à {partner(active).first_name} !</p>
                  <p className="text-xs mt-1">Vous pouvez aussi lui proposer un prix avec le bouton <i className="fa-solid fa-tag"></i> ci-dessous.</p>
                </div>
              )}
              <AnimatePresence initial={false}>
                {messages.map((m) => {
                  const mine = m.sender_id === user.id;

                  if (m.type === 'offer') {
                    const [statusLabel, statusCls] = OFFER_STATUS[m.offer_status] || OFFER_STATUS.pending;
                    return (
                      <motion.div key={m.id} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={`shrink-0 w-[min(88%,320px)] rounded-2xl bg-white shadow-card border-2 overflow-hidden ${mine ? 'self-end border-bordeaux/30' : 'self-start border-navy/10'}`}>
                        <div className={`px-4 py-2.5 flex items-center gap-2 text-xs font-bold ${mine ? 'bg-bordeaux text-white' : 'bg-navy text-white'}`}>
                          <i className="fa-solid fa-tag"></i>{mine ? 'Votre offre de prix' : `Offre de ${partner(active).first_name}`}
                        </div>
                        <div className="p-4 space-y-2">
                          <div className="font-heading text-3xl font-extrabold text-bordeaux">{fcfa(m.offer_amount)}</div>
                          {m.booking_id && <div className="text-xs text-navy/50"><i className="fa-regular fa-calendar mr-1"></i>Pour la réservation #{m.booking_id}</div>}
                          {m.content && <p className="text-sm text-navy/70">{m.content}</p>}
                          <span className={`inline-block text-[11px] font-bold px-2.5 py-1 rounded-full ${statusCls}`}>{statusLabel}</span>
                          {!mine && m.offer_status === 'pending' && (
                            <div className="flex flex-wrap gap-2 pt-2">
                              <button onClick={() => respond(m, 'accept')} className="btn-primary !py-2 !px-4 text-xs flex-1"><i className="fa-solid fa-check"></i> Accepter</button>
                              <button onClick={() => respond(m, 'decline')} className="btn-outline !py-2 !px-4 text-xs flex-1 !border-red-300 !text-red-600 hover:!bg-red-600 hover:!text-white">Refuser</button>
                              <button onClick={() => counter(m)} className="btn-ghost !py-2 !px-4 text-xs w-full"><i className="fa-solid fa-arrows-rotate"></i> Contre-proposer</button>
                            </div>
                          )}
                          {m.offer_status === 'accepted' && m.booking_id && <p className="text-xs text-vert font-semibold pt-1"><i className="fa-solid fa-circle-check mr-1"></i>Le prix de la réservation a été mis à jour.</p>}
                          {m.offer_status === 'accepted' && (
                            <button onClick={() => downloadDevis(m)} className="btn-primary !py-2 !px-4 text-xs w-full"><i className="fa-solid fa-file-pdf"></i> Télécharger le devis</button>
                          )}
                        </div>
                        <div className="px-4 pb-2 text-right text-[10px] text-navy/35">{timeOf(m.created_at)}</div>
                      </motion.div>
                    );
                  }

                  // Appel vidéo démarré depuis la discussion
                  if (m.type === 'video') {
                    return (
                      <motion.div key={m.id} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={`shrink-0 w-[min(88%,320px)] rounded-2xl bg-white shadow-card border-2 overflow-hidden ${mine ? 'self-end border-vert/30' : 'self-start border-navy/10'}`}>
                        <div className={`px-4 py-2.5 flex items-center gap-2 text-xs font-bold ${mine ? 'bg-vert text-white' : 'bg-navy text-white'}`}>
                          <i className="fa-solid fa-video"></i>{mine ? 'Votre appel vidéo' : `Appel vidéo de ${partner(active).first_name}`}
                        </div>
                        <div className="p-4 space-y-2">
                          <p className="text-sm text-navy/70">Un salon d'appel vidéo sécurisé a été ouvert pour cette discussion.</p>
                          <a href={m.content} target="_blank" rel="noopener noreferrer" className="btn-outline w-full !py-2.5 text-sm flex items-center justify-center gap-2 !border-vert !text-vert hover:!bg-vert hover:!text-white"><i className="fa-solid fa-video"></i>Rejoindre l'appel vidéo</a>
                          <div className="flex items-center justify-between text-[10px] text-navy/35"><span className="flex items-center gap-1"><i className="fa-solid fa-shield-halved text-vert"></i>Lien privé et éphémère</span><span>{timeOf(m.created_at)}</span></div>
                        </div>
                      </motion.div>
                    );
                  }

                  // Devis détaillé : tableau des lignes + total + pièce jointe PDF
                  if (m.type === 'quote') {
                    return (
                      <motion.div key={m.id} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={`shrink-0 w-[min(88%,340px)] rounded-2xl bg-white shadow-card border-2 overflow-hidden ${mine ? 'self-end border-bordeaux/30' : 'self-start border-navy/10'}`}>
                        <div className={`px-4 py-2.5 flex items-center gap-2 text-xs font-bold ${mine ? 'bg-bordeaux text-white' : 'bg-navy text-white'}`}>
                          <i className="fa-solid fa-file-invoice-dollar"></i>{mine ? 'Votre devis' : `Devis de ${partner(active).first_name}`}
                        </div>
                        <div className="p-4 space-y-3">
                          <div className="overflow-x-auto">
                            <table className="min-w-full text-left text-sm border-collapse">
                              <thead>
                                <tr className="border-b border-navy/5 text-[11px] font-bold text-navy/50 uppercase">
                                  <th className="pb-2 pr-3 text-left">Désignation</th>
                                  <th className="pb-2 text-right w-16">Qté</th>
                                  <th className="pb-2 text-right w-24">Prix un.</th>
                                  <th className="pb-2 text-right w-24">Total</th>
                                </tr>
                              </thead>
                              <tbody className="text-navy/70 divide-y divide-navy/5">
                                {(m.quote_items || []).map((it, i) => (
                                  <tr key={i} className="hover:bg-vert-pale/30">
                                    <td className="py-2 pr-3">{it.label}</td>
                                    <td className="py-2 text-right">{it.qty}</td>
                                    <td className="py-2 text-right">{fcfa(it.unit_price)}</td>
                                    <td className="py-2 text-right font-semibold">{fcfa(Number(it.qty) * Number(it.unit_price))}</td>
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot className="text-right">
                                <tr className="border-t border-navy/10">
                                  <td className="py-3 font-heading text-xl font-bold text-bordeaux col-span-3">Total</td>
                                  <td className="py-3 font-heading text-xl font-bold text-bordeaux">{fcfa(m.offer_amount)}</td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                          {m.content && <p className="text-sm text-navy/70">{m.content}</p>}
                          {m.file_url && (
                            <a href={safeUrl(m.file_url)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 underline text-bordeaux text-xs font-semibold hover:underline">
                              <i className="fa-solid fa-file-pdf text-bordeaux"></i> Télécharger le devis PDF
                            </a>
                          )}
                          <span className={`inline-block text-[11px] font-bold px-2.5 py-1 rounded-full ${OFFER_STATUS[m.offer_status]?.[1] || OFFER_STATUS.pending[1]}`}>{OFFER_STATUS[m.offer_status]?.[0] || OFFER_STATUS.pending[0]}</span>
                          {!mine && m.offer_status === 'pending' && (
                            <div className="flex flex-wrap gap-2 pt-2">
                              <button onClick={() => respond(m, 'accept')} className="btn-primary !py-2 !px-4 text-xs flex-1"><i className="fa-solid fa-check"></i> Accepter</button>
                              <button onClick={() => respond(m, 'decline')} className="btn-outline !py-2 !px-4 text-xs flex-1 !border-red-300 !text-red-600 hover:!bg-red-600 hover:!text-white">Refuser</button>
                            </div>
                          )}
                          {m.offer_status === 'accepted' && <p className="text-xs text-vert font-semibold pt-1"><i className="fa-solid fa-circle-check mr-1"></i>Devis accepté : le prix de la réservation a été mis à jour.</p>}
                          {m.offer_status === 'accepted' && (
                            <button onClick={() => downloadDevis(m)} className="btn-primary !py-2 !px-4 text-xs w-full"><i className="fa-solid fa-file-pdf"></i> Télécharger le devis</button>
                          )}
                        </div>
                        <div className="px-4 pb-2 text-right text-[10px] text-navy/35">{timeOf(m.created_at)}</div>
                      </motion.div>
                    );
                  }

                  return (
                    <motion.div key={m.id} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                      className={`relative group shrink-0 max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${mine ? 'bg-bordeaux text-white self-end rounded-br-md' : 'bg-white text-navy self-start rounded-bl-md shadow-soft'}`}>
                      <button type="button" onClick={() => startQuote(m)} aria-label="Répondre à ce message" className={`absolute -top-2 ${mine ? '-left-2 sm:-left-3' : '-right-2 sm:-right-3'} h-7 w-7 rounded-full bg-navy text-white flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity`}><i className="fa-solid fa-reply text-[10px]"></i></button>
                      {m.reply_to && (
                        <div className={`rounded-xl px-3 py-1.5 mb-1 border-l-4 ${mine ? 'bg-white/10 border-white/40' : 'bg-navy/5 border-bordeaux/40'}`}>
                          <div className="text-[9px] font-extrabold uppercase tracking-widest opacity-80">{m.reply_to.sender_name || (m.reply_to_id && byId[m.reply_to_id] ? (byId[m.reply_to_id].sender_id === user.id ? 'Vous' : `${partner(active)?.first_name}`) : 'Message cité')}</div>
                          <p className="text-[11px] leading-snug opacity-90 line-clamp-2">{m.reply_to.snippet || '/'}</p>
                        </div>
                      )}
                      {m.type === 'image' && safeUrl(m.file_url) && <a href={safeUrl(m.file_url)} target="_blank" rel="noopener noreferrer"><img src={safeUrl(m.file_url)} alt="" referrerPolicy="no-referrer" className="rounded-xl mb-1.5 max-h-52 object-cover" /></a>}
                      {m.type === 'audio' && safeUrl(m.file_url) && <audio controls preload="none" className="block mb-1.5 max-w-[230px]" src={safeUrl(m.file_url)} />}
                      {m.type === 'file' && safeUrl(m.file_url) && <a href={safeUrl(m.file_url)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 underline mb-1"><i className="fa-solid fa-file-pdf"></i>Document joint</a>}
                      {m.content && <p className="whitespace-pre-line break-words">{m.content}</p>}
                      <span className={`flex items-center justify-end gap-1 text-[10px] mt-1 ${mine ? 'text-white/60' : 'text-navy/35'}`}>
                        {timeOf(m.created_at)}
                        {mine && <i className={`fa-solid fa-check${m.read_at ? '-double' : ''} ${m.read_at ? 'text-sun' : ''}`}></i>}
                      </span>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              <div ref={bottom}></div>
            </div>

            {/* Panneau « Proposer un prix » */}
            <AnimatePresence>
              {offerOpen && (
                <motion.form onSubmit={sendOffer} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden shrink-0 bg-white border-t border-navy/5">
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between"><h4 className="font-heading font-bold"><i className="fa-solid fa-tag text-bordeaux mr-2"></i>{hasPending ? 'Contre-proposition' : 'Proposer un prix'}</h4><button type="button" onClick={() => setOfferOpen(false)} className="h-8 w-8 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark text-sm"></i></button></div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="label-field !text-xs">Montant (FCFA) *</label>
                        <input autoFocus required type="number" min="1" inputMode="numeric" value={offer.amount} onChange={(e) => setOffer({ ...offer, amount: e.target.value })} placeholder="Ex : 20000" className="input-field !py-2.5" />
                      </div>
                      <div>
                        <label className="label-field !text-xs">Pour quelle réservation ?</label>
                        <select value={offer.booking_id} onChange={(e) => setOffer({ ...offer, booking_id: e.target.value })} className="input-field !py-2.5">
                          <option value="">Discussion libre (sans réservation)</option>
                          {bookings.map((b) => <option key={b.id} value={b.id}>#{b.id} · {b.category || 'Intervention'} · {new Date(b.scheduled_at).toLocaleDateString('fr-FR')}</option>)}
                        </select>
                      </div>
                    </div>
                    {selectedBooking?.estimated_price && <p className="text-xs text-navy/50">Prix actuel de cette réservation : <strong>{fcfa(selectedBooking.estimated_price)}</strong></p>}
                    <input value={offer.note} onChange={(e) => setOffer({ ...offer, note: e.target.value })} maxLength={200} placeholder="Message accompagnant l'offre (facultatif)" className="input-field !py-2.5" />
                    <p className="text-xs text-navy/40">Si {partner(active).first_name} accepte, le prix de la réservation est mis à jour automatiquement.</p>
                    <button disabled={sending} className="btn-primary w-full !py-3">{sending ? 'Envoi…' : "Envoyer l'offre"}</button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Panneau « Devis détaillé » */}
            <AnimatePresence>
              {quoteOpen && (
                <motion.form onSubmit={sendQuote} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden shrink-0 bg-white border-t border-navy/5">
                  <div className="p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-heading font-bold"><i className="fa-solid fa-file-invoice-dollar text-bordeaux mr-2"></i>Devis détaillé</h4>
                      <button type="button" onClick={() => setQuoteOpen(false)} className="h-8 w-8 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark text-sm"></i></button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="label-field !text-xs">Lignes du devis</label>
                        <div className="space-y-2">
                          {quote.items.map((it, i) => (
                            <div key={i} className="grid sm:grid-cols-3 gap-2 items-center">
                              <input required type="text" placeholder="Désignation" value={it.label} onChange={(e) => updateQuoteItem(i, 'label', e.target.value)} className="input-field !py-2.5" />
                              <input required type="number" min="1" value={it.qty || ''} onChange={(e) => updateQuoteItem(i, 'qty', e.target.value)} placeholder="Qté" className="input-field !py-2.5 text-right" />
                              <input required type="number" min="0" value={it.unit_price || ''} onChange={(e) => updateQuoteItem(i, 'unit_price', e.target.value)} placeholder="Prix unitaire (FCFA)" className="input-field !py-2.5 text-right" />
                              <button type="button" onClick={() => removeQuoteItem(i)} disabled={quote.items.length === 1} className="h-9 w-9 shrink-0 rounded-lg hover:bg-red-50 text-red-600" title="Supprimer la ligne"><i className="fa-solid fa-trash"></i></button>
                            </div>
                          ))}
                          <button type="button" onClick={addQuoteItem} className="text-[11px] font-bold text-bordeaux hover:underline flex items-center gap-1"><i className="fa-solid fa-plus"></i> Ajouter une ligne</button>
                        </div>
                      </div>
                      <div className="flex flex-col justify-end">
                        <div className="font-heading text-2xl font-extrabold text-bordeaux">{fcfa(quoteTotal())} <span className="text-sm text-navy/40 font-semibold">Total</span></div>
                        {quote.items.some((it) => it.label.trim() && Number(it.qty) > 0) && <p className="text-[11px] text-navy/40 mt-1">{quote.items.filter((it) => it.label.trim() && Number(it.qty) > 0).length} ligne{quote.items.filter((it) => it.label.trim() && Number(it.qty) > 0).length > 1 ? 's' : ''}</p>}
                      </div>
                    </div>
                    <label className="label-field !text-xs">Pièce jointe PDF (obligatoire)</label>
                    <div className="flex items-center gap-2">
                      <input ref={fileRef} type="file" accept=".pdf" className="input-block !py-2.5 border border-navy/10 rounded-lg" onChange={pickQuoteFile} />
                      {quoteFile && <span className="text-xs text-navy/60 truncate max-w-[180px]">{quoteFile.name}</span>}
                    </div>
                    <input value={quote.note} onChange={(e) => setQuote({ ...quote, note: e.target.value })} maxLength={200} placeholder="Message accompagnant le devis (facultatif)" className="input-field !py-2.5" />
                    <button disabled={sending || quoteTotal() < 1} className="btn-primary w-full !py-3">{sending ? 'Envoi…' : "Envoyer le devis"}</button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Panneau « Conclure le marché » (client) */}
            <AnimatePresence>
              {concludeOpen && (
                <motion.form onSubmit={handleConclude} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden shrink-0 bg-white border-t border-navy/5">
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-heading font-bold"><i className="fa-solid fa-handshake text-bordeaux mr-2"></i>Conclure le marché</h4>
                      <button type="button" onClick={() => { setConcludeOpen(false); setConcludedBooking(null); setLocationShared(false); }} className="h-8 w-8 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark text-sm"></i></button>
                    </div>
                    {!concludedBooking ? (
                      <>
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <label className="label-field !text-xs">Catégorie</label>
                            <select value={concludeForm.category_id} onChange={(e) => setConcludeForm({ ...concludeForm, category_id: e.target.value })} className="input-field !py-2.5">
                              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="label-field !text-xs">Prix convenu (FCFA)</label>
                            <input type="number" min="0" value={concludeForm.price} onChange={(e) => setConcludeForm({ ...concludeForm, price: e.target.value })} placeholder="Ex : 25000" className="input-field !py-2.5" />
                          </div>
                          <div>
                            <label className="label-field !text-xs">Date du RDV *</label>
                            <input type="date" required value={concludeForm.date} onChange={(e) => setConcludeForm({ ...concludeForm, date: e.target.value })} className="input-field !py-2.5" />
                          </div>
                          <div>
                            <label className="label-field !text-xs">Heure du RDV *</label>
                            <input type="time" required value={concludeForm.time} onChange={(e) => setConcludeForm({ ...concludeForm, time: e.target.value })} className="input-field !py-2.5" />
                          </div>
                        </div>
                        <div>
                          <label className="label-field !text-xs">Lieu de l'intervention *</label>
                          <input value={concludeForm.address} onChange={(e) => setConcludeForm({ ...concludeForm, address: e.target.value })} placeholder="Ex : 15 Rue du Commerce, Cocody" className="input-field !py-2.5" />
                        </div>
                        <div>
                          <label className="label-field !text-xs">Description du besoin * (min. 10 car.)</label>
                          <textarea value={concludeForm.description} onChange={(e) => setConcludeForm({ ...concludeForm, description: e.target.value })} rows={2} placeholder="Décrivez brièvement le travail à réaliser" className="input-field !py-2.5" />
                        </div>
                        <p className="text-xs text-navy/40">La réservation sera créée et l'artisan notifié. Vous pourrez ensuite partager votre position exacte.</p>
                        <button disabled={concluding} className="btn-primary w-full !py-3">{concluding ? 'Envoi…' : 'Conclure le marché'}</button>
                      </>
                    ) : (
                      <div className="space-y-3 text-center">
                        <div className="text-vert font-bold"><i className="fa-solid fa-circle-check mr-2"></i>Marché conclu — réservation #{concludedBooking.id} créée.</div>
                        <p className="text-sm text-navy/60">Partagez votre position pour que le technicien sache où aller.</p>
                        <button type="button" disabled={sharingLocation || locationShared} onClick={shareLocation} className={`w-full !py-3 rounded-full font-bold transition-colors ${locationShared ? 'bg-vert text-white' : 'bg-bordeaux text-white hover:bg-bordeaux-dark'}`}>
                          {locationShared ? <><i className="fa-solid fa-location-dot mr-2"></i>Position partagée ✓</> : sharingLocation ? 'Localisation en cours…' : <><i className="fa-solid fa-location-crosshairs mr-2"></i>Partager ma position</>}
                        </button>
                        {locationShared && concludedBooking?.latitude && (
                          <div className="flex flex-wrap justify-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(`${concludedBooking.latitude}, ${concludedBooking.longitude}`).then(() => toast('Coordonnées copiées.', 'success')).catch(() => toast('Copie impossible.', 'error'));
                              }}
                              className="inline-flex items-center gap-1.5 rounded-full border border-bordeaux/30 bg-white px-3 py-1.5 text-xs font-bold text-bordeaux hover:bg-bordeaux-soft transition-colors"
                            >
                              <i className="fa-solid fa-copy"></i> Copier
                            </button>
                            <a
                              href={`https://wa.me/?text=${encodeURIComponent('Ma position : https://www.google.com/maps?q=' + concludedBooking.latitude + ',' + concludedBooking.longitude)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 transition-opacity"
                            >
                              <i className="fa-brands fa-whatsapp"></i> WhatsApp
                            </a>
                            <a
                              href={`https://www.google.com/maps?q=${concludedBooking.latitude},${concludedBooking.longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full bg-bordeaux px-3 py-1.5 text-xs font-bold text-white hover:bg-bordeaux-dark transition-colors"
                            >
                              <i className="fa-solid fa-map-location-dot"></i> Google Maps
                            </a>
                          </div>
                        )}
                        <button type="button" onClick={() => { setConcludeOpen(false); setConcludedBooking(null); setLocationShared(false); setConcludeForm({ address: '', price: '', date: '', time: '', description: '', category_id: '' }); }} className="btn-outline w-full !py-2.5 text-sm">Fermer</button>
                      </div>
                    )}
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {quickReplies && !offerOpen && !quoteOpen && !concludeOpen && (
              <div className="shrink-0 px-4 pt-2 flex gap-2 overflow-x-auto bg-white border-t border-navy/5">
                {REPLIES.map((r) => (
                  <button key={r} onClick={() => send({ content: r })} className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border border-navy/10 hover:bg-navy hover:text-white transition-colors">{r}</button>
                ))}
              </div>
            )}

            {/* Prévisualisation de la citation en cours */}
            {quoting && (
              <div className="shrink-0 px-4 pt-2.5 pb-1.5 bg-white border-t border-navy/5 flex items-center gap-3">
                <div className="flex-1 min-w-0 rounded-xl border-l-4 border-bordeaux bg-bordeaux-soft/40 px-3 py-1.5">
                  <div className="text-[9px] font-extrabold uppercase tracking-widest text-bordeaux">Répondre à {quoting._snapshot?.sender_name || 'ce message'}</div>
                  <p className="text-xs text-navy/70 truncate mt-0.5">{quoting._snapshot?.snippet}</p>
                </div>
                <button type="button" onClick={() => setQuoting(null)} className="h-9 w-9 shrink-0 rounded-full hover:bg-vert-soft text-navy/60" aria-label="Annuler la réponse"><i className="fa-solid fa-xmark"></i></button>
              </div>
            )}

            {/* Raccourcis émojis (à la WhatsApp) */}
            {!recording && (
              <div className="shrink-0 px-4 pt-1.5 pb-0.5 bg-white flex items-center gap-1.5 border-t border-navy/5">
                {['😄', '👍', '🙏', '❤️', '🔥', '😅'].map((em) => (
                  <button key={em} type="button" onClick={() => setText((t) => (t + ' ' + em).replace(/^\s+/, ''))} className="h-8 w-8 rounded-full hover:bg-vert-soft text-base leading-none transition-transform hover:scale-125" aria-label={`Émoji ${em}`}>{em}</button>
                ))}
              </div>
            )}

            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="shrink-0 p-3 bg-white border-t border-navy/5 flex items-center gap-2">
              {recording ? (
                <div className="flex-grow flex items-center gap-3 px-4 py-2 rounded-2xl bg-red-50 border border-red-200">
                  <span className="h-3 w-3 rounded-full bg-red-600 animate-pulse" />
                  <span className="text-sm font-black text-red-600 tabular-nums">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</span>
                  <span className="text-[10px] sm:text-xs text-red-400 flex-1 min-w-0">Enregistrement… (max 60 s)</span>
                  <button type="button" onClick={cancelRecording} className="h-9 w-9 shrink-0 rounded-full text-red-400 hover:bg-red-100 hover:text-red-600" aria-label="Annuler"><i className="fa-solid fa-trash"></i></button>
                  <button type="button" onClick={stopRecording} className="h-10 w-10 shrink-0 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700" aria-label="Envoyer le message vocal"><i className="fa-solid fa-paper-plane"></i></button>
                </div>
              ) : (
                <>
                  <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={pickFile} />
                  <button type="button" onClick={() => fileRef.current?.click()} className="h-10 w-10 shrink-0 rounded-full hover:bg-vert-soft text-navy/60" aria-label="Joindre un fichier" title="Joindre un fichier"><i className="fa-solid fa-paperclip"></i></button>
                  <button type="button" onClick={startRecording} className="h-10 w-10 shrink-0 rounded-full hover:bg-vert-soft text-navy/60" aria-label="Enregistrer un message vocal" title="Message vocal"><i className="fa-solid fa-microphone"></i></button>
                  {user?.role === 'client' && active && (
                    <button type="button" onClick={() => { setConcludeOpen((v) => !v); setConcludedBooking(null); setLocationShared(false); }} className={`h-10 shrink-0 rounded-full px-3.5 text-sm font-bold transition-colors ${concludeOpen ? 'bg-vert text-white' : 'bg-vert-soft text-vert hover:bg-vert hover:text-white'}`} title="Conclure le marché et créer la réservation"><i className="fa-solid fa-handshake mr-1.5"></i><span className="hidden sm:inline">Conclure</span></button>
                  )}
                  {user?.role === 'client' && active && (
                    <button type="button" onClick={shareLocationForLatest} disabled={sharingLocation} className={`h-10 shrink-0 rounded-full px-3.5 text-sm font-bold transition-colors ${locationShared ? 'bg-vert text-white' : 'bg-bordeaux-soft text-bordeaux hover:bg-bordeaux hover:text-white'}`} title="Partager ma position avec le technicien"><i className="fa-solid fa-location-crosshairs mr-1.5"></i><span className="hidden sm:inline">{locationShared ? 'Position ✓' : 'Position'}</span></button>
                  )}
                  <button type="button" onClick={() => setOfferOpen((v) => !v)} className={`h-10 shrink-0 rounded-full px-3.5 text-sm font-bold transition-colors ${offerOpen ? 'bg-bordeaux text-white' : 'bg-bordeaux-soft text-bordeaux hover:bg-bordeaux hover:text-white'}`} title="Proposer un prix"><i className="fa-solid fa-tag mr-1.5"></i><span className="hidden sm:inline">Prix</span></button>
                  {user?.role === 'artisan' && (
                    <button type="button" onClick={() => setQuoteOpen((v) => !v)} className={`h-10 shrink-0 rounded-full px-3.5 text-sm font-bold transition-colors ${quoteOpen ? 'bg-bordeaux text-white' : 'bg-bordeaux-soft text-bordeaux hover:bg-bordeaux hover:text-white'}`} title="Envoyer un devis"><i className="fa-solid fa-file-invoice-dollar mr-1.5"></i><span className="hidden sm:inline">Devis</span></button>
                  )}
                  <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Écrivez votre message…" className="flex-grow min-w-0 px-4 py-2.5 rounded-full bg-vert-pale focus:outline-none focus:ring-2 focus:ring-bordeaux/20 text-sm" />
                  <button type="submit" disabled={sending} className="btn-primary !h-10 !w-10 !p-0 !rounded-full shrink-0" aria-label="Envoyer"><i className="fa-solid fa-paper-plane text-sm"></i></button>
                </>
              )}
            </form>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center flex-grow text-navy/35 gap-3 px-6 text-center">
            <i className="fa-regular fa-comments text-5xl"></i>
            <p className="text-sm font-semibold">Sélectionnez une discussion ou démarrez-en une nouvelle</p>
            <button onClick={() => setNewChat(true)} className="btn-outline !py-2.5 text-sm"><i className="fa-solid fa-pen-to-square"></i> Nouvelle discussion</button>
          </div>
        )}
      </div>

      <NewChat open={newChat} onClose={() => setNewChat(false)} onPick={open} role={user.role} />
    </div>
  );
}
