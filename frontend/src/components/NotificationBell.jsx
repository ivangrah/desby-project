import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import api from '../services/api';

const ICONS = {
  'booking.new': ['fa-calendar-plus', 'bg-bordeaux text-white'],
  'booking.status': ['fa-calendar-check', 'bg-vert-soft text-vert'],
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
};

const ago = (iso) => {
  const s = (Date.now() - new Date(iso.replace(' ', 'T')).getTime()) / 1000;
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return `il y a ${Math.floor(s / 86400)} j`;
};

// Cloche de notifications : interroge l'API toutes les 20 s et expose le nombre de messages non lus
export default function NotificationBell({ onCounts }) {
  const [open, setOpen] = useState(false);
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

  const openItem = async (n) => {
    if (!n.read) {
      await api.post(`/notifications/${n.id}/read`).catch(() => {});
      load();
    }
    setOpen(false);
    if (n.url) navigate(n.url);
  };

  const readAll = async () => {
    await api.post('/notifications/read-all').catch(() => {});
    load();
  };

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
              {unread > 0 && <button onClick={readAll} className="text-xs font-semibold text-bordeaux hover:underline">Tout marquer comme lu</button>}
            </div>
            <div className="max-h-[420px] overflow-y-auto divide-y divide-navy/5">
              {items.length === 0 && (
                <div className="py-12 text-center text-sm text-navy/45">
                  <i className="fa-regular fa-bell-slash text-3xl mb-3 block"></i>Aucune notification pour le moment.
                </div>
              )}
              {items.map((n) => {
                const [icon, color] = ICONS[n.type] || ['fa-bell', 'bg-vert-soft text-vert'];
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
