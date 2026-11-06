import React from 'react';

// Carte « programme de fidélité » : palier atteint, remise et progression vers le palier suivant.
export default function LoyaltyCard({ loyalty }) {
  if (!loyalty) return null;

  const done = loyalty.completed_bookings || 0;
  const next = loyalty.next;
  const progress = next ? Math.min(100, Math.round((done / next.min) * 100)) : 100;

  return (
    <div className="card card-accent">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-navy/40">Programme de fidélité</div>
          <h3 className="font-heading text-xl font-bold mt-1 flex items-center gap-2">
            <i className="fa-solid fa-medal text-sun"></i>
            {loyalty.badge || 'Nouveau client'}
          </h3>
        </div>
        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${loyalty.badge ? 'bg-sun-soft text-navy' : 'bg-vert-soft text-navy/60'}`}>
          {done} intervention{done > 1 ? 's' : ''} terminée{done > 1 ? 's' : ''}
        </span>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs font-semibold text-navy/55 mb-1.5">
          <span>{next ? `Objectif : ${next.label}` : 'Palier maximum atteint'}</span>
          <span>{next ? `${done}/${next.min}` : '100 %'}</span>
        </div>
        <div className="h-2 rounded-full bg-navy/5 overflow-hidden">
          <div className="h-full rounded-full bg-bordeaux transition-all duration-700" style={{ width: `${progress}%` }}></div>
        </div>
        <p className="text-xs text-navy/50 mt-2">
          {loyalty.discount > 0 && <><strong className="text-bordeaux">-{loyalty.discount} %</strong> sur vos formules payantes. </>}
          {next
            ? `Encore ${next.remaining} intervention${next.remaining > 1 ? 's' : ''} pour débloquer « ${next.label} » et -${next.discount} %.`
            : 'Vous profitez de la remise maximale sur vos formules.'}
        </p>
      </div>
    </div>
  );
}
