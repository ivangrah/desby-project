import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const fcfa = (n) => `${Number(n).toLocaleString('fr-FR')} FCFA`;

// Offres de secours : la publicité reste lisible même si l'API est momentanément indisponible.
const FALLBACK = [
  { code: 'premium', name: 'Premium', price: 5000, duration_days: 30, is_popular: true, guarantee: true, badge: true, boosts_count: 1, perks: [] },
  { code: 'pro', name: 'Pro', price: 15000, duration_days: 30, is_popular: false, guarantee: true, badge: true, boosts_count: 5, analytics: true, priority_support: true, perks: [] },
];

const HIGHLIGHT = /badge|boost|garantie|statistiques|support|réalisations/i;

const highlights = (plan) => {
  const included = (plan.perks || []).filter((p) => p.included);

  // La garantie est la nouveauté mise en avant : on la garde toujours en tête.
  if (!included.length) {
    const out = [];
    if (plan.guarantee) out.push({ text: 'Garantie Satisfait ou Refait 30 jours' });
    if (plan.badge) out.push({ text: `Badge ${plan.name} sur le profil` });
    if (plan.boosts_count) out.push({ text: `${plan.boosts_count} boost${plan.boosts_count > 1 ? 's' : ''} de visibilité / mois` });
    if (plan.analytics) out.push({ text: 'Statistiques avancées' });
    if (plan.priority_support) out.push({ text: 'Support prioritaire' });
    return out.slice(0, 3);
  }

  const guarantee = included.filter((p) => /garantie/i.test(p.text));
  const keyed = included.filter((p) => HIGHLIGHT.test(p.text));
  const merged = [...guarantee, ...keyed].filter((p, i, a) => a.findIndex((x) => x.text === p.text) === i);
  return (merged.length ? merged : included).slice(0, 3);
};

// Publicité des offres techniciens, posée sur le panorama animé (soleil, nuages, oiseau).
export default function OffersPromo() {
  const { user } = useAuth();
  const [plans, setPlans] = useState(null);

  useEffect(() => {
    let alive = true;
    api.get('/plans', { params: { audience: 'artisan' } })
      .then((r) => {
        if (!alive) return;
        const paid = (r.data?.plans || []).filter((p) => p.price > 0);
        setPlans(paid.length ? paid : FALLBACK);
      })
      .catch(() => { if (alive) setPlans(FALLBACK); });
    return () => { alive = false; };
  }, []);

  const cta = user?.role === 'artisan' ? '/artisan/dashboard/subscription' : '/register';
  const list = plans || FALLBACK;

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl px-5 py-12 sm:py-16">
      <div className="rounded-3xl border border-white/70 bg-white/90 backdrop-blur-md shadow-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-bordeaux-soft px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-bordeaux">
              <i className="fa-solid fa-bullhorn"></i> Offres techniciens
            </span>
            <h2 className="mt-3 font-heading text-2xl sm:text-3xl font-bold text-navy">Plus de visibilité, plus de clients</h2>
            <p className="mt-1 max-w-xl text-sm text-navy/60">
              Badge vérifié, mise en avant dans la recherche et garantie Satisfait ou Refait 30 jours.
            </p>
          </div>
          <Link to={cta} className="btn-primary !py-3 text-sm">
            Voir toutes les offres <i className="fa-solid fa-arrow-right ml-1"></i>
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {list.map((p) => (
            <div
              key={p.code}
              className={`relative flex flex-col rounded-2xl border-2 p-5 ${p.is_popular ? 'border-bordeaux bg-bordeaux-soft/40' : 'border-navy/10 bg-white'}`}
            >
              {p.is_popular && (
                <span className="absolute -top-3 left-5 rounded-full bg-bordeaux px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  Populaire
                </span>
              )}
              <div className="flex items-baseline justify-between gap-3">
                <div className="font-heading text-xl font-bold text-navy">{p.name}</div>
                <div className="font-heading text-2xl font-extrabold text-bordeaux">
                  {fcfa(p.price)}
                  <span className="text-xs font-semibold text-navy/40"> / {p.duration_days} j</span>
                </div>
              </div>
              <ul className="mt-3 flex-1 space-y-1.5 text-[13px] text-navy/75">
                {highlights(p).map((f, i) => (
                  <li key={i} className="flex gap-2">
                    <i className="fa-solid fa-circle-check mt-0.5 text-[11px] text-vert"></i>
                    <span>{f.text}</span>
                  </li>
                ))}
              </ul>
              <Link to={cta} className={`${p.is_popular ? 'btn-primary' : 'btn-outline'} mt-4 w-full !py-2.5 text-sm`}>
                Choisir {p.name}
              </Link>
            </div>
          ))}
        </div>

        <p className="mt-4 text-center text-[11px] text-navy/45">
          Sans engagement · paiement ponctuel · résiliable à tout moment
        </p>
      </div>
    </div>
  );
}
