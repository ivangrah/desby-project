import React from 'react';

const rotateToClass = (deg) => {
  // Mapping d'angle vers les classes Tailwind rotate-
  // Les classes Tailwind utilisent rotate-[angle] pour les valeurs arbitraires
  // Pour les angles communs, on utilise les classes directes
  const mapped = {
    '0': 'rotate-0',
    '90': 'rotate-90',
    '180': 'rotate-180',
    '270': 'rotate-270',
    '-90': 'rotate--90',
    '-180': 'rotate--180',
    '-270': 'rotate--270',
  };
  if (deg in mapped) return mapped[deg];
  // Pour les angles personnalisés, on utilise une classe CSS personnalisée
  // Via une variable CSS sur le conteneur parent
  return `rotate-[${deg}deg]`;
};

export function Sticker({ src, className = '', rotate = 0 }) {
  const rotateClass = rotateToClass(rotate);
  return (
    <div
      className={`pointer-events-none select-none absolute z-0 ${className} ${rotateClass}`}
      aria-hidden="true"
    >
      <img
        src={src}
        alt=""
        draggable="false"
        className="h-auto w-full object-contain drop-shadow-[0_10px_22px_rgba(15,23,42,0.18)]"
      />
    </div>
  );
}

export function PhotoSticker({ src, caption, className = '', rotate = 0 }) {
  const rotateClass = rotateToClass(rotate);
  return (
    <figure
      className={`pointer-events-none select-none absolute z-0 bg-white p-2 pb-6 shadow-[0_12px_30px_rgba(15,23,42,0.22)] ${className} ${rotateClass}`}
      aria-hidden="true"
    >
      <img
        src={src}
        alt=""
        draggable="false"
        className="aspect-[3/4] w-full object-cover"
      />
      {caption && (
        <figcaption className="absolute inset-x-0 bottom-1.5 px-2 text-center text-[9px] font-semibold uppercase tracking-[0.08em] text-navy/55">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}