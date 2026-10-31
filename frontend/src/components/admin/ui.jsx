import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export const fcfa = (n) => `${Number(n || 0).toLocaleString('fr-FR')} FCFA`;
export const fdate = (d, opts = { dateStyle: 'medium' }) => (d ? new Date(d).toLocaleDateString('fr-FR', opts) : '—');
export const fdatetime = (d) => (d ? new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—');

export function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}

// Fenêtre modale animée, fermée par Échap ou clic sur le fond
export function Modal({ open, onClose, title, subtitle, size = 'max-w-lg', children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }} className={`bg-white rounded-2xl w-full ${size} p-7 shadow-elevated relative max-h-[92vh] overflow-y-auto`}>
            <button type="button" onClick={onClose} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            {title && <div className="mb-5 pr-10"><h3 className="font-heading text-2xl font-bold">{title}</h3>{subtitle && <p className="text-sm text-navy/50 mt-1">{subtitle}</p>}</div>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Pagination({ page, last, onChange }) {
  if (!last || last <= 1) return null;
  const pages = [];
  for (let i = 1; i <= last; i++) if (i === 1 || i === last || Math.abs(i - page) <= 1) pages.push(i);
  return (
    <div className="flex items-center justify-center gap-1.5 pt-5 flex-wrap">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)} className="h-9 w-9 rounded-full border border-navy/10 disabled:opacity-30 hover:bg-vert-soft" aria-label="Précédent"><i className="fa-solid fa-chevron-left text-xs"></i></button>
      {pages.map((p, i) => (
        <React.Fragment key={p}>
          {i > 0 && p - pages[i - 1] > 1 && <span className="text-navy/30">…</span>}
          <button onClick={() => onChange(p)} className={`h-9 min-w-[2.25rem] px-2 rounded-full text-sm font-semibold transition-colors ${p === page ? 'bg-navy text-white' : 'hover:bg-vert-soft'}`}>{p}</button>
        </React.Fragment>
      ))}
      <button disabled={page >= last} onClick={() => onChange(page + 1)} className="h-9 w-9 rounded-full border border-navy/10 disabled:opacity-30 hover:bg-vert-soft" aria-label="Suivant"><i className="fa-solid fa-chevron-right text-xs"></i></button>
    </div>
  );
}

export const Empty = ({ icon = 'fa-inbox', children }) => (
  <div className="text-center py-14 text-navy/40"><i className={`fa-regular ${icon} text-4xl mb-3 block`}></i><p className="text-sm font-semibold">{children}</p></div>
);

export const Pill = ({ tone = 'neutral', children }) => {
  const tones = {
    neutral: 'bg-vert-soft text-navy/70',
    green: 'bg-vert-soft text-vert',
    red: 'bg-red-50 text-red-600',
    amber: 'bg-sun-soft text-navy',
    bordeaux: 'bg-bordeaux-soft text-bordeaux',
    navy: 'bg-navy text-white',
  };
  return <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${tones[tone]}`}>{children}</span>;
};

export const Field = ({ label, hint, children, className = '' }) => (
  <div className={className}><label className="label-field">{label}</label>{children}{hint && <p className="text-xs text-navy/40 mt-1.5">{hint}</p>}</div>
);

export const Toggle = ({ on, onChange, label }) => (
  <button type="button" onClick={() => onChange(!on)} className="flex items-center gap-3 text-sm font-semibold" aria-pressed={on}>
    <span className={`relative h-6 w-11 rounded-full transition-colors ${on ? 'bg-vert' : 'bg-navy/20'}`}>
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${on ? 'right-0.5' : 'left-0.5'}`} />
    </span>{label}
  </button>
);

export const StatTile = ({ icon, tone = 'bg-bordeaux text-white', label, value, sub }) => (
  <div className="card card-accent group">
    <span className={`h-11 w-11 rounded-xl flex items-center justify-center ${tone}`}><i className={`fa-solid ${icon} icon-wiggle`}></i></span>
    <div className="mt-4 font-heading text-3xl sm:text-4xl font-extrabold break-words">{value}</div>
    <div className="text-sm text-navy/55 mt-1">{label}</div>
    {sub && <div className="text-xs text-navy/35 mt-0.5">{sub}</div>}
  </div>
);

export const Section = ({ title, subtitle, actions, children, className = '' }) => (
  <div className={`card ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
      <div><h3 className="font-heading text-xl font-bold">{title}</h3>{subtitle && <p className="text-sm text-navy/50 mt-1">{subtitle}</p>}</div>
      {actions}
    </div>
    {children}
  </div>
);

export const Table = ({ head, children }) => (
  <div className="overflow-x-auto -mx-2">
    <table className="w-full text-sm min-w-[640px]">
      <thead><tr className="text-left text-[11px] font-bold uppercase tracking-wider text-navy/40">{head.map((h, i) => <th key={i} className={`px-3 py-3 ${h.right ? 'text-right' : ''}`}>{h.label ?? h}</th>)}</tr></thead>
      <tbody className="divide-y divide-navy/5">{children}</tbody>
    </table>
  </div>
);
