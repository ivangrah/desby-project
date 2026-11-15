import React from 'react';
import ClientIllustrationImage from './ClientIllustrationImage';

// Carte de fonctionnalité client : illustration + iconographie Font Awesome, alignée charte Desby.
export default function ClientFeatureCard({ feature }) {
  if (!feature) return null;
  return (
    <article className="card !p-0 overflow-hidden flex flex-col hover:-translate-y-0.5 transition-all duration-300">
      <div className="relative">
        <ClientIllustrationImage
          src={feature.image}
          alt={feature.imageAlt}
          icon={feature.icon}
          ratio="aspect-[16/10]"
          loading="lazy"
          className="rounded-none rounded-t-2xl"
        />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-navy/85 backdrop-blur px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-white">
          <i className={`fa-solid ${feature.icon} text-sun`} aria-hidden="true"></i>
          {feature.badge}
        </span>
      </div>
      <div className="p-4 sm:p-5 flex flex-col gap-2 flex-1">
        <div className="flex items-center gap-2.5">
          <span className="h-10 w-10 shrink-0 rounded-xl bg-bordeaux-soft text-bordeaux flex items-center justify-center">
            <i className={`fa-solid ${feature.icon}`} aria-hidden="true"></i>
          </span>
          <h4 className="font-heading text-lg font-extrabold leading-tight">{feature.title}</h4>
        </div>
        <p className="text-sm text-navy/65 leading-relaxed">{feature.description}</p>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
          {feature.chips.map((chip) => (
            <span key={chip.label} className="inline-flex items-center gap-1.5 rounded-full bg-vert-pale border border-vert-line/60 px-2.5 py-1 text-[10px] font-bold text-navy/70">
              <i className={`fa-solid ${chip.icon} text-vert`} aria-hidden="true"></i>
              {chip.label}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}