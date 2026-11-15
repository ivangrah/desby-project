import React, { useState } from 'react';

/**
 * Illustration client responsive (aspect-video par défaut, object-cover object-center).
 * - loading="lazy" pour le contenu sous la ligne de flottaison ;
 * - fallback propre (icône Font Awesome centrée) si le fichier image est manquant.
 */
export default function ClientIllustrationImage({
  src,
  alt,
  icon = 'fa-shield-halved',
  ratio = 'aspect-video',
  loading = 'lazy',
  className = '',
  imgClassName = '',
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`${ratio} w-full rounded-2xl border border-bordeaux/10 bg-bordeaux-soft/70 flex items-center justify-center overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        <i className={`fa-solid ${icon} text-5xl text-bordeaux/60`} aria-hidden="true"></i>
      </div>
    );
  }

  return (
    <div className={`${ratio} w-full overflow-hidden rounded-2xl ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover object-center ${imgClassName}`}
      />
    </div>
  );
}