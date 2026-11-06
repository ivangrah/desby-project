import React, { useState } from 'react';
import { Link } from 'react-router-dom';

// Invitation à lire le guide, affichée sur la vue d'ensemble tant qu'on ne l'a pas fermée
export default function GuideBanner({ role, to }) {
  const key = `guide_seen_${role}`;
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(key) === '1'; } catch { return false; } });
  if (hidden) return null;

  const close = () => { setHidden(true); try { localStorage.setItem(key, '1'); } catch { /* stockage indisponible */ } };
  const text = { client: 'Trouver un technicien, réserver, négocier un prix : tout est expliqué pas à pas.', artisan: 'Profil, portfolio, planning, demandes, abonnement : prenez 5 minutes pour bien démarrer.', admin: 'Validation, comptes, offres, facturation, maintenance et mise en production : le mode d’emploi complet.' }[role];

  return (
    <div className="card !p-5 flex flex-wrap items-center gap-4 !bg-vert-soft !border-vert-line animate-fade-up">
      <span className="h-12 w-12 rounded-2xl bg-white text-vert flex items-center justify-center text-xl shrink-0"><i className="fa-solid fa-book-open"></i></span>
      <div className="flex-1 min-w-[220px]"><div className="font-heading font-bold text-lg">Nouveau sur Desby ? Lisez le guide d'utilisation</div><p className="text-sm text-navy/60">{text}</p></div>
      <div className="flex items-center gap-2">
        <Link to={to} onClick={close} className="btn-primary !py-2.5 text-sm">Ouvrir le guide</Link>
        <button onClick={close} className="h-10 w-10 rounded-full hover:bg-white text-navy/40" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
      </div>
    </div>
  );
}
