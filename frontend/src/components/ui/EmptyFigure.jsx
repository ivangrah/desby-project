import React from 'react';
import logoMark from '../../assets/logo-mark-navy.png';

// Illustration commune des états vides (silhouette Desby, détourée)
export default function EmptyFigure({ className = 'h-24 w-24' }) {
  return (
    <img
      src={logoMark}
      alt=""
      aria-hidden="true"
      loading="lazy"
      draggable="false"
      className={`object-contain opacity-25 select-none ${className}`}
    />
  );
}
