import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { gsap, prefersReducedMotion } from '../../lib/motion';

const fcfa = (n) => `${Math.round(n).toLocaleString('fr-FR')} FCFA`;

export default function StatsPanel() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const root = useRef(null);

  const load = () => api.get('/artisan/stats').then((r) => setData(r.data)).catch(() => toast('Statistiques indisponibles.', 'error'));
  useEffect(() => { load(); }, []);

  // Barres qui poussent + chiffres qui comptent
  useEffect(() => {
    if (!data || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.bar-fill', { scaleY: 0, transformOrigin: 'bottom', duration: 0.9, stagger: 0.07, ease: 'back.out(1.4)' });
      gsap.utils.toArray('.count-up').forEach((el) => {
        const end = parseFloat(el.dataset.v);
        const o = { v: 0 };
        gsap.to(o, { v: end, duration: 1.2, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('fr-FR'); } });
      });
    }, root);
    return () => ctx.revert();
  }, [data]);

  const boost = async () => {
    try {
      const r = await api.post('/artisan/boost');
      toast(r.data.message);
      load();
    } catch (e) { toast(e.response?.data?.message || 'Boost impossible.', 'error'); }
  };

  if (!data) return <div className="card h-64 animate-pulse" />;
  const s = data.summary;
  const max = Math.max(1, ...(data.monthly || []).map((m) => m.requests));
  const tiles = [
    { label: 'Vues du profil', v: s.views, icon: 'fa-eye', c: 'bg-vert-soft text-vert' },
    { label: 'Demandes reçues', v: s.requests, icon: 'fa-inbox', c: 'bg-bordeaux text-white' },
    { label: 'Interventions terminées', v: s.completed, icon: 'fa-flag-checkered', c: 'bg-navy text-white' },
    { label: "Taux d'acceptation", v: s.acceptance_rate ?? 0, suffix: s.acceptance_rate === null ? '' : ' %', icon: 'fa-thumbs-up', c: 'bg-sun-soft text-sun' },
  ];

  return (
    <div ref={root} className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {tiles.map((t) => (
          <div key={t.label} className="card">
            <span className={`h-11 w-11 rounded-xl flex items-center justify-center ${t.c}`}><i className={`fa-solid ${t.icon}`}></i></span>
            <div className="mt-4 font-heading text-4xl font-extrabold"><span className="count-up" data-v={t.v}>{t.v}</span><span className="text-xl text-navy/40">{t.suffix}</span></div>
            <div className="text-sm text-navy/55 mt-1">{t.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2 relative">
          <h3 className="font-heading text-lg font-bold mb-1">Activité des 6 derniers mois</h3>
          {data.is_pro ? (
            <>
              <p className="text-sm text-navy/50 mb-6">Chiffre d'affaires cumulé : <strong className="text-navy">{fcfa(data.revenue_total)}</strong></p>
              <div className="flex items-end gap-3 sm:gap-5 h-52">
                {data.monthly.map((m) => (
                  <div key={m.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group" title={`${m.requests} demandes · ${fcfa(m.revenue)}`}>
                    <span className="text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">{m.requests}</span>
                    <div className="w-full flex flex-col justify-end h-full">
                      <div className="bar-fill w-full rounded-t-xl bg-bordeaux group-hover:bg-navy transition-colors relative overflow-hidden" style={{ height: `${Math.max(6, (m.requests / max) * 100)}%` }}>
                        <div className="absolute bottom-0 inset-x-0 bg-white/25" style={{ height: `${m.requests ? (m.completed / m.requests) * 100 : 0}%` }}></div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-navy/50 capitalize">{m.label}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-navy/40 mt-4">Barre pleine : demandes · zone claire : interventions terminées.</p>
            </>
          ) : (
            <div className="py-10 text-center">
              <span className="h-16 w-16 mx-auto rounded-2xl bg-sun-soft text-sun flex items-center justify-center text-2xl mb-4"><i className="fa-solid fa-lock"></i></span>
              <p className="font-semibold">Les statistiques détaillées sont réservées au plan Pro.</p>
              <p className="text-sm text-navy/50 mt-1 mb-5">Suivez vos demandes mois par mois et votre chiffre d'affaires.</p>
              <Link to="/pricing" className="btn-primary">Découvrir le plan Pro</Link>
            </div>
          )}
        </div>

        <div className="card flex flex-col">
          <span className="h-11 w-11 rounded-xl bg-bordeaux text-white flex items-center justify-center"><i className="fa-solid fa-rocket"></i></span>
          <h3 className="font-heading text-lg font-bold mt-4">Boost de visibilité</h3>
          <p className="text-sm text-navy/55 mt-1 flex-grow">Votre profil passe en tête des résultats de recherche pendant 24 h.</p>
          {data.boost.total > 0 ? (
            <>
              <div className="my-4">
                <div className="flex justify-between text-xs font-bold mb-1.5"><span>Boosts utilisés</span><span>{data.boost.used}/{data.boost.total}</span></div>
                <div className="h-2 rounded-full bg-vert-soft overflow-hidden"><div className="h-full bg-bordeaux rounded-full transition-all" style={{ width: `${(data.boost.used / data.boost.total) * 100}%` }}></div></div>
              </div>
              {data.boost.active_until ? (
                <div className="rounded-xl bg-vert-soft text-vert text-sm font-semibold p-3 text-center"><i className="fa-solid fa-bolt mr-1"></i>Actif jusqu'à {new Date(data.boost.active_until).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</div>
              ) : (
                <button onClick={boost} disabled={data.boost.used >= data.boost.total} className="btn-primary w-full disabled:opacity-50">Activer un boost</button>
              )}
            </>
          ) : (
            <Link to="/pricing" className="btn-outline w-full mt-4">Passer à Premium</Link>
          )}
        </div>
      </div>
    </div>
  );
}
