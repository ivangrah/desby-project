import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Menu « ⋮ » (kebab / trois points) réutilisable partout.
// Les actions sont coulées en dropdown placé via portal (évite les overflows de carte).
// props : actions = [{ label, icon, onClick, danger?, disabled? }], ariaLabel?, align='right'|'left'
export default function KebabMenu({ actions = [], ariaLabel = 'Plus d\u2019actions', align = 'right', className = '' }) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef(null);
  const menuRef = useRef(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (menuRef.current?.contains(e.target) || btnRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };

    // Positionner sous le bouton, aligné au coin choisi
    const btn = btnRef.current.getBoundingClientRect();
    const menuW = 220;
    setPos({
      top: Math.round(btn.bottom + 6 + window.scrollY),
      left: Math.round((align === 'left' ? btn.left : btn.right - menuW) + window.scrollX),
    });

    document.addEventListener('mousedown', onDoc);
    document.addEventListener('touchstart', onDoc, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onDoc);
    window.addEventListener('scroll', onDoc, true);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('touchstart', onDoc);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onDoc);
      window.removeEventListener('scroll', onDoc, true);
    };
  }, [open, align]);

  const onAction = (a) => () => {
    if (a.disabled) return;
    setOpen(false);
    a.onClick?.();
  };

  return (
    <div className={`relative inline-flex ${className}`}>
      <button ref={btnRef} type="button" aria-haspopup="menu" aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`h-9 w-9 shrink-0 rounded-2xl flex items-center justify-center transition-colors ${open ? 'bg-navy text-white' : 'bg-navy/5 hover:bg-navy/10 text-navy/70'}`}
        aria-label={ariaLabel}
      >
        <i className="fa-solid fa-ellipsis-vertical"></i>
      </button>
      {open && typeof document !== 'undefined' && createPortal(
        <div ref={menuRef} role="menu" style={{ top: pos.top, left: pos.left, width: 220 }}
          className="fixed z-50 rounded-2xl border border-navy/10 bg-white shadow-elevated py-2 overflow-hidden animate-fade-up">
          {actions.length === 0 ? (
            <div className="px-4 py-2 text-xs text-navy/45">Aucune action disponible</div>
          ) : (
            actions.map((a, i) => (
              <button key={i} role="menuitem" onClick={onAction(a)} disabled={a.disabled}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors ${a.danger ? 'text-red-600 hover:bg-red-50' : 'text-navy/80 hover:bg-vert-pale'} ${a.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}>
                <i className={`fa-solid ${a.icon} w-5 text-center ${a.danger ? 'text-red-400' : 'text-bordeaux'}`}></i>
                <span className="flex-1">{a.label}</span>
              </button>
            ))
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
