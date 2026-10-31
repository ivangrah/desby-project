import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useStatus } from '../context/StatusContext';

const LEVELS = {
  info: 'bg-navy text-white',
  success: 'bg-vert text-white',
  warning: 'bg-sun text-navy',
};

// Bandeaux globaux : hors-ligne, mode maintenance (vu par l'admin) et annonces de l'administrateur
export default function StatusBars() {
  const { user } = useAuth();
  const { online, maintenance } = useStatus();
  const [banners, setBanners] = useState([]);
  const [dismissed, setDismissed] = useState(() => {
    try { return JSON.parse(localStorage.getItem('dismissed_banners') || '[]'); } catch { return []; }
  });

  useEffect(() => {
    if (!user) { setBanners([]); return undefined; }
    const load = () => api.get('/announcements/active').then((r) => setBanners(r.data.announcements)).catch(() => {});
    load();
    const t = setInterval(load, 120000);
    return () => clearInterval(t);
  }, [user]);

  const dismiss = (id) => {
    const next = [...dismissed, id];
    setDismissed(next);
    try { localStorage.setItem('dismissed_banners', JSON.stringify(next)); } catch { /* stockage indisponible */ }
  };

  const visible = banners.filter((b) => !dismissed.includes(b.id));

  return (
    <div className="fixed top-0 inset-x-0 z-[90] flex flex-col pointer-events-none">
      <AnimatePresence>
        {!online && (
          <motion.div key="offline" initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden pointer-events-auto">
            <div className="bg-red-600 text-white text-sm font-semibold text-center py-2 px-4"><i className="fa-solid fa-wifi mr-2"></i>Vous êtes hors ligne. Les données affichées peuvent ne pas être à jour.</div>
          </motion.div>
        )}
        {maintenance.enabled && user?.role === 'admin' && (
          <motion.div key="maint" initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden pointer-events-auto">
            <div className="bg-sun text-navy text-sm font-bold text-center py-2 px-4"><i className="fa-solid fa-triangle-exclamation mr-2"></i>Mode maintenance actif : les utilisateurs ne peuvent pas accéder à la plateforme.</div>
          </motion.div>
        )}
        {user && user.role !== 'admin' && visible.map((b) => (
          <motion.div key={b.id} initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden pointer-events-auto">
            <div className={`${LEVELS[b.level] || LEVELS.info} text-sm py-2.5 px-4 flex items-center justify-center gap-3`}>
              <i className="fa-solid fa-bullhorn"></i>
              <span><strong>{b.title}</strong> — {b.body}</span>
              <button onClick={() => dismiss(b.id)} className="ml-2 h-6 w-6 rounded-full hover:bg-black/15 shrink-0" aria-label="Fermer"><i className="fa-solid fa-xmark text-xs"></i></button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
