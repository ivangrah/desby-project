import React, { useEffect, useRef, useState } from 'react';

// Bouton « maintenir pour confirmer » — demande une pression continue (650 ms)
// pour déclencher onConfirm. Idéal pour Supprimer / Refuser / Annuler.
// Desktop : passe aussi après 650 ms de maintien du bouton souris.
// Props : children, onConfirm, className (progress ring color), tone (danger|sun|vert), duration ms
const TONES = {
  danger: { ring: '#EF4444', bg: 'bg-red-600' },
  sun:    { ring: '#F2A33A', bg: 'bg-sun' },
  vert:   { ring: '#1F7A4D', bg: 'bg-vert' },
};

export default function LongPress({ children, onConfirm, className = '', tone = 'danger', duration = 650, label = "Maintiens pour confirmer", disabled = false }) {
  const { ring, bg } = TONES[tone] || TONES.danger;
  const [progress, setProgress] = useState(0); // 0..1
  const [holding, setHolding] = useState(false);
  const rafRef = useRef(null);
  const startRef = useRef(0);

  useEffect(() => () => { cancelAnimationFrame(rafRef.current); }, []);

  const tick = () => {
    const elapsed = performance.now() - startRef.current;
    const pct = Math.min(1, elapsed / duration);
    setProgress(pct);
    if (pct >= 1) {
      cancelAnimationFrame(rafRef.current);
      setHolding(false);
      setProgress(0);
      onConfirm();
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  };

  const start = (e) => {
    if (disabled) return;
    e.preventDefault();
    startRef.current = performance.now();
    setHolding(true);
    rafRef.current = requestAnimationFrame(tick);
  };
  const cancel = () => {
    cancelAnimationFrame(rafRef.current);
    setHolding(false);
    setProgress(0);
  };

  return (
    <button type="button" disabled={disabled}
      onMouseDown={start} onMouseUp={cancel} onMouseLeave={cancel}
      onTouchStart={start} onTouchEnd={cancel} onTouchCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative overflow-hidden select-none touch-none ${className}`}
      aria-label={label}
    >
      {/* barre de remplissage */}
      <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(to right, ${ring}33 ${progress * 100}%, transparent ${progress * 100}%)` }} />
      <span className="relative flex items-center justify-center gap-2">{children}</span>
    </button>
  );
}
