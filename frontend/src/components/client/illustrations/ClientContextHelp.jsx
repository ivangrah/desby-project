import React from 'react';
import ClientIllustrationImage from './ClientIllustrationImage';

/**
 * Encart d'aide contextuelle (présentationnel, sans état ni logique métier).
 * Utilisé pour expliquer un parcours client (ex. devis & paiement séquestre).
 */
export default function ClientContextHelp({ feature, className = '' }) {
  if (!feature) return null;
  return (
    <aside className={`card !p-3 sm:!p-5 flex flex-col sm:flex-row gap-4 items-start border border-navy/5 ${className}`} aria-label={`Aide : ${feature.title}`}>
      <div className="w-full sm:w-40 lg:w-52 shrink-0">
        <ClientIllustrationImage
          src={feature.image}
          alt={feature.imageAlt}
          icon={feature.icon}
          ratio="aspect-[4/3]"
          loading="lazy"
        />
      </div>
      <div className="min-w-0 space-y-2">
        <div className="flex items-center gap-2">
          <span className="h-9 w-9 shrink-0 rounded-xl bg-bordeaux-soft text-bordeaux flex items-center justify-center">
            <i className={`fa-solid ${feature.icon}`} aria-hidden="true"></i>
          </span>
          <h3 className="font-heading font-extrabold leading-tight">{feature.title}</h3>
        </div>
        <p className="text-sm text-navy/65 leading-relaxed">{feature.description}</p>
        <div className="flex flex-wrap gap-1.5">
          {feature.chips.map((chip) => (
            <span key={chip.label} className="inline-flex items-center gap-1.5 rounded-full bg-vert-pale border border-vert-line/60 px-2.5 py-1 text-[10px] font-bold text-navy/70">
              <i className={`fa-solid ${chip.icon} text-vert`} aria-hidden="true"></i>
              {chip.label}
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
}