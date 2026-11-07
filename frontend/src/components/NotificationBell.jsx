import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import api from '../services/api';

const ICONS = {
  'booking.new': ['fa-calendar-plus', 'bg-bordeaux text-white'],
  'booking.status': ['fa-calendar-check', 'bg-vert-soft text-vert'],
  'booking.client_location': ['fa-location-dot', 'bg-bordeaux-soft text-bordeaux'],
  'message.new': ['fa-comment', 'bg-navy text-white'],
  'review.new': ['fa-star', 'bg-sun-soft text-sun'],
  'review.reply': ['fa-reply', 'bg-vert-soft text-vert'],
  'artisan.approved': ['fa-circle-check', 'bg-vert-soft text-vert'],
  'artisan.rejected': ['fa-circle-xmark', 'bg-red-50 text-red-500'],
  'subscription.active': ['fa-crown', 'bg-sun-soft text-sun'],
  'subscription.expired': ['fa-hourglass-end', 'bg-red-50 text-red-500'],
  'contact.new': ['fa-address-book', 'bg-vert-soft text-vert'],
  'announcement': ['fa-bullhorn', 'bg-navy text-white'],
  'account.restored': ['fa-rotate-left', 'bg-vert-soft text-vert'],
  'account.password': ['fa-key', 'bg-sun-soft text-sun'],
  'kyc.submitted': ['fa-id-card', 'bg-sun-soft text-sun'],
  'kyc.approved': ['fa-shield-halved', 'bg-vert-soft text-vert'],
  'kyc.rejected': ['fa-shield-halved', 'bg-red-50 text-red-500'],
};

const iconOf = (type) => ICONS[type] || ['fa-bell', 'bg-vert-soft text-vert'];

const ago = (iso) => {
  const s = (Date.now() - new Date(iso.replace(' ', 'T')).getTime()) / 1000;
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return `il y a ${Math.floor(s / 86400)} j`;
};

// Date complète et lisible pour la vue détaillée
const fullDate = (iso) => {
  try {
    return new Date(iso.replace(' ', 'T')).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' });
  } catch { return iso; }
};

// Cloche de notifications : un aperçu compact au clic, et une vue « grand format »
// pour lire le texte intégral (les annonces et refus ont des messages longs).
export default function NotificationBell({ onCounts }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false); // vue grand format
  const [detail, setDetail] = useState(null);      // notification lue en grand
  const [filter, setFilter] = useState('all');     // 'all' | 'unread'
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const box = useRef(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setItems(res.data.notifications);
      setUnread(res.data.unread_count);
      onCounts?.({ messages: res.data.unread_messages });
    } catch (e) { /* silencieux : on réessaie au prochain cycle */ }
  }, [onCounts]);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  // Échap : ferme d'abord le détail, puis la vue élargie, puis le menu
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (detail) setDetail(null);
      else if (expanded) setExpanded(false);
      else setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [detail, expanded]);

  const markRead = useCallback(async (id) => {
    await api.post(`/notifications/${id}/read`).catch(() => {});
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnread((u) => Math.max(0, u - 1));
    load();
  }, [load]);

  // Clic dans le menu compact : lecture directe puis navigation
  const openItem = async (n) => {
    if (!n.read) await markRead(n.id);
    setOpen(false);
    if (n.url) navigate(n.url);
  };

  // Clic dans la vue élargie : ouvre la lecture en grand
  const readInFull = (n) => {
    if (!n.read) markRead(n.id);
    setDetail(n);
    setOpen(false);
  };

  const readAll = async () => {
    await api.post('/notifications/read-all').catch(() => {});
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnread(0);
  };

  const filtered = useMemo(
    () => (filter === 'unread' ? items.filter((n) => !n.read) : items),
    [items, filter]
  );

  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative h-11 w-11 rounded-full bg-white shadow-soft flex items-center justify-center hover:shadow-card transition-shadow"
        aria-label="Notifications"
      >
        <motion.i
          key={unread}
          animate={unread > 0 ? { rotate: [0, -18, 14, -10, 6, 0] } : {}}
          transition={{ duration: 0.7 }}
          className="fa-solid fa-bell text-navy"
        />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-bordeaux text-white text-[11px] font-bold flex items-center justify-center dot-pulse">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* ============ MENU COMPACT ============ */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 mt-3 w-[min(92vw,380px)] bg-white rounded-2xl shadow-elevated z-50 overflow-hidden origin-top-right"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-navy/5">
              <h3 className="font-heading font-bold text-lg">Notifications</h3>
              <button
                onClick={() => { setExpanded(true); setOpen(false); setDetail(null); }}
                className="text-xs font-semibold text-bordeaux hover:underline"
              >
                <i className="fa-solid fa-expand mr-1.5"></i>Tout afficher
              </button>
            </div>
            <div className="max-h-[420px] overflow-y-auto divide-y divide-navy/5">
              {items.length === 0 && (
                <div className="py-12 text-center text-sm text-navy/45">
                  <i className="fa-regular fa-bell-slash text-3xl mb-3 block"></i>Aucune notification pour le moment.
                </div>
              )}
              {items.map((n) => {
                const [icon, color] = iconOf(n.type);
                return (
                  <button key={n.id} onClick={() => openItem(n)} className={`w-full text-left flex gap-3 px-5 py-3.5 hover:bg-vert-pale transition-colors ${n.read ? '' : 'bg-bordeaux-soft/40'}`}>
                    <span className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center ${color}`}><i className={`fa-solid ${icon}`}></i></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm truncate">{n.title}</span>
                        {!n.read && <span className="h-2 w-2 rounded-full bg-bordeaux shrink-0"></span>}
                      </span>
                      <span className="block text-xs text-navy/60 line-clamp-2">{n.message}</span>
                      <span className="block text-[11px] text-navy/35 mt-1">{ago(n.created_at)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="px-5 py-3 border-t border-navy/5 flex items-center justify-between">
              {unread > 0 ? (
                <button onClick={readAll} className="text-xs font-semibold text-bordeaux hover:underline">Tout marquer comme lu</button>
              ) : <span></span>}
              <button
                onClick={() => { setExpanded(true); setOpen(false); setDetail(null); }}
                className="text-xs font-semibold text-navy hover:text-bordeaux transition-colors"
              >
                Lire en grand<i className="fa-solid fa-up-right-and-down-left-from-center ml-1.5 text-[10px]"></i>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============ VUE GRAND FORMAT ============ */}
      {/* Portail vers <body> : le backdrop-filter du header crée un bloc de
          référence pour position:fixed. Sans portail, la modale serait ancrée
          dans l'en-tête de 80 px et coupée en haut de l'écran. */}
      {createPortal(
        <AnimatePresence>
          {expanded && (
            <motion.div
              className="modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onMouseDown={(e) => { if (e.target === e.currentTarget) { setExpanded(false); setDetail(null); } }}
            >
              <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 30, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="bg-white rounded-3xl w-full max-w-3xl shadow-elevated max-h-[90vh] flex flex-col overflow-hidden"
              >
                {!detail ? (
                  <>
                    {/* En-tête de la liste */}
                    <div className="shrink-0 px-7 pt-7 pb-4 border-b border-navy/5">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-heading text-2xl font-bold text-navy">Notifications</h3>
                          <p className="text-sm text-navy/50 mt-0.5">
                            {unread > 0 ? `${unread} non lue${unread > 1 ? 's' : ''} sur ${items.length}` : `${items.length} notification${items.length > 1 ? 's' : ''}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {unread > 0 && (
                            <button onClick={readAll} className="btn-ghost !py-2.5 !px-4 text-sm">
                              <i className="fa-solid fa-check-double mr-2"></i>Tout lu
                            </button>
                          )}
                          <button onClick={() => setExpanded(false)} className="h-10 w-10 rounded-full hover:bg-vert-soft transition-colors flex items-center justify-center" aria-label="Fermer">
                            <i className="fa-solid fa-xmark text-lg"></i>
                          </button>
                        </div>
                      </div>

                      {/* Filtres */}
                      <div className="flex items-center gap-2">
                        {[['all', 'Toutes'], ['unread', 'Non lues']].map(([key, label]) => (
                          <button
                            key={key}
                            onClick={() => setFilter(key)}
                            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300
                              ${filter === key ? 'bg-navy text-white shadow-card' : 'bg-navy/5 text-navy/55 hover:bg-navy/10'}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Liste lisible intégralement */}
                    <div className="flex-1 overflow-y-auto divide-y divide-navy/5">
                      {filtered.length === 0 && (
                        <div className="py-20 text-center text-navy/45">
                          <i className="fa-regular fa-bell-slash text-4xl mb-3 block"></i>
                          <p className="font-semibold">{filter === 'unread' ? 'Aucune notification non lue.' : 'Aucune notification pour le moment.'}</p>
                        </div>
                      )}
                      {filtered.map((n) => {
                        const [icon, color] = iconOf(n.type);
                        return (
                          <button
                            key={n.id}
                            onClick={() => readInFull(n)}
                            className={`w-full text-left flex gap-4 px-7 py-5 hover:bg-vert-pale transition-colors ${n.read ? '' : 'bg-bordeaux-soft/40'}`}
                          >
                            <span className={`h-12 w-12 shrink-0 rounded-xl flex items-center justify-center ${color}`}>
                              <i className={`fa-solid ${icon} text-lg`}></i>
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center justify-between gap-3">
                                <span className="font-heading font-bold text-navy">{n.title}</span>
                                <span className="text-xs text-navy/35 shrink-0">{ago(n.created_at)}</span>
                              </span>
                              {/* Texte intégral, sans troncature */}
                              <span className="block text-sm text-navy/70 leading-relaxed mt-1 whitespace-pre-line">{n.message}</span>
                              <span className="flex items-center gap-3 mt-2.5">
                                {!n.read && (
                                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-bordeaux">Nouveau</span>
                                )}
                                <span className="text-xs font-semibold text-navy/45">
                                  Lire en grand<i className="fa-solid fa-expand ml-1.5 text-[10px]"></i>
                                </span>
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  /* ---------- Détail d'une notification ---------- */
                  <>
                    <div className="shrink-0 px-7 pt-7 pb-4 flex items-center justify-between">
                      <button onClick={() => setDetail(null)} className="btn-ghost !py-2.5 !px-4 text-sm">
                        <i className="fa-solid fa-arrow-left mr-2"></i>Retour
                      </button>
                      <button onClick={() => { setExpanded(false); setDetail(null); }} className="h-10 w-10 rounded-full hover:bg-vert-soft transition-colors flex items-center justify-center" aria-label="Fermer">
                        <i className="fa-solid fa-xmark text-lg"></i>
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto px-7 pb-6">
                      {(() => {
                        const [icon, color] = iconOf(detail.type);
                        return (
                          <div className="space-y-5">
                            <div className="flex items-center gap-4">
                              <span className={`h-16 w-16 shrink-0 rounded-2xl flex items-center justify-center ${color}`}>
                                <i className={`fa-solid ${icon} text-2xl`}></i>
                              </span>
                              <div className="min-w-0">
                                <h3 className="font-heading text-2xl font-bold text-navy leading-tight">{detail.title}</h3>
                                <p className="text-sm text-navy/45 mt-1">{fullDate(detail.created_at)}</p>
                              </div>
                            </div>

                            {/* Le message, en entier et en grand */}
                            <div className="rounded-2xl bg-vert-pale p-6">
                              <p className="text-base text-navy leading-relaxed whitespace-pre-line break-words">{detail.message}</p>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="shrink-0 px-7 py-5 border-t border-navy/5 flex items-center gap-3">
                      {detail.url && (
                        <button
                          onClick={() => { const url = detail.url; setExpanded(false); setDetail(null); navigate(url); }}
                          className="btn-primary !py-3 flex-1"
                        >
                          <i className="fa-solid fa-arrow-right mr-2"></i>Ouvrir la page concernée
                        </button>
                      )}
                      <button onClick={() => setDetail(null)} className="btn-ghost !py-3 flex-1">
                        Fermer
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
