import React from 'react';
import { Link } from 'react-router-dom';
import { CLIENT_FEATURES } from './clientFeatures';
import ClientFeatureCard from './ClientFeatureCard';

// Section explicative des fonctionnalités client (composition pure, aucun accès aux données/API).
export default function ClientFeaturesSection({ className = '' }) {
  return (
    <section aria-label="Parcours client Desby" className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="eyebrow !text-bordeaux">Desby, du clic à la garantie</p>
          <h3 className="font-heading text-2xl sm:text-3xl font-extrabold mt-1">Chaque intervention, sécurisée de bout en bout</h3>
          <p className="text-sm text-navy/55 mt-1">Du signalement de la panne à la libération des fonds, chaque étape est pensée pour votre sécurité et votre tranquillité d’esprit.</p>
        </div>
        <Link to="/search" className="btn-outline !py-2.5 text-sm shrink-0">
          <i className="fa-solid fa-magnifying-glass mr-2" aria-hidden="true"></i>Trouver un technicien
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CLIENT_FEATURES.map((feature) => <ClientFeatureCard key={feature.id} feature={feature} />)}
      </div>
    </section>
  );
}