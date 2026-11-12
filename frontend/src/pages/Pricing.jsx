import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePlans } from '../hooks/useApi';
import PageHeader from '../components/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';

const AUDIENCES = [
  { id: 'client', label: 'Je cherche des techniciens', icon: 'fa-user' },
  { id: 'artisan', label: 'Je suis technicien', icon: 'fa-screwdriver-wrench' },
];

const Pricing = () => {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const ownAudience = user?.role === 'client' ? 'client' : user?.role === 'artisan' ? 'artisan' : null;
  const [audience, setAudience] = useState(params.get('audience') || ownAudience || 'artisan');
  const [period, setPeriod] = useState(params.get('period') || 'monthly');
  const { plans, isLoading: plansLoading, skeletonKey: plansSkeleton } = usePlans(audience, period);
  const [currentCode, setCurrentCode] = useState(null);

  useEffect(() => {
    if (ownAudience && !params.get('audience')) setAudience(ownAudience);
  }, [ownAudience]);

  // Offre actuelle de l'utilisateur connecté
  useEffect(() => {
    if (!ownAudience) return;
    import('../services/api').then((mod) => {
      const api2 = mod.default;
      api2.get('/subscription').then((r) => setCurrentCode(r.data.plan?.code)).catch(() => {});
    });
  }, [ownAudience]);

  const switchAudience = (a) => { setAudience(a); setParams({ audience: a, period }, { replace: true }); };
  const switchPeriod = (p) => { setPeriod(p); setParams({ audience, period: p }, { replace: true }); };
  const manageTo = user?.role === 'artisan' ? '/artisan/dashboard/subscription' : '/dashboard/subscription';
  const mismatch = ownAudience && ownAudience !== audience;

  const choose = (plan) => {
    if (!isAuthenticated) { toast('Créez un compte ou connectez-vous pour souscrire.', 'info'); return navigate(`/register`); }
    if (mismatch) return toast(`Ces offres sont réservées aux ${audience === 'client' ? 'clients' : 'techniciens'}.`, 'error');
    navigate(manageTo);
  };

  return (
    <div className="pb-20 space-y-12">
      <PageHeader
        eyebrow="Abonnements"
        title="Des formules pour chaque besoin"
        subtitle="Paiement ponctuel via Mobile Money, sans engagement ni prélèvement automatique. Vos jours restants sont toujours conservés si vous changez de formule."
        icons={['fa-crown', 'fa-rocket', 'fa-chart-line']}
      />

      {/* Choix du public */}
      <div className="flex flex-col items-center gap-3 px-4">
        <div className="inline-flex p-1.5 bg-white rounded-full shadow-soft border border-navy/5 max-w-full overflow-x-auto">
          {AUDIENCES.map((a) => (
            <button key={a.id} onClick={() => switchAudience(a.id)} className={`relative px-5 sm:px-7 py-3 rounded-full text-sm font-bold whitespace-nowrap transition-colors ${audience === a.id ? 'text-white' : 'text-navy/55 hover:text-navy'}`} aria-pressed={audience === a.id}>
              {audience === a.id && <motion.span layoutId="aud-pill" className="absolute inset-0 rounded-full bg-bordeaux" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
              <span className="relative"><i className={`fa-solid ${a.icon} mr-2`}></i>{a.label}</span>
            </button>
          ))}
        </div>
        {/* Période d'abonnement : mensuel / annuel (un ou deux mois offerts) */}
        <div className="inline-flex p-1.5 bg-white rounded-full shadow-soft border border-navy/5">
          {[
            ['monthly', 'Mensuel', 'fa-calendar'],
            ['annual',  'Annuel',  'fa-calendar-days'],
          ].map(([id, label, icon]) => (
            <button key={id} onClick={() => switchPeriod(id)} className={`relative px-5 sm:px-6 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors ${period === id ? 'text-white' : 'text-navy/55 hover:text-navy'}`} aria-pressed={period === id}>
              {period === id && <motion.span layoutId="period-pill" className="absolute inset-0 rounded-full bg-navy" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
              <span className="relative"><i className={`fa-solid ${icon} mr-1.5`}></i>{label}{id === 'annual' && <span className="ml-1 text-sun text-[10px] align-super">-17 %</span>}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 items-stretch">
        {plans === null && !plansLoading ? [...Array(3)].map((_, i) => <Skeleton key={i} className="h-[30rem] !rounded-2xl" />) : plansLoading ? (
          <div className="col-span-full text-center py-12">
            <span className="animate-spin h-8 w-8 mx-auto border-2 border-bordeaux rounded-full"></span>
            <p className="mt-4 text-navy/50">Chargement des offres...</p>
          </div>
        ) : plans.length === 0 ? (
          <p className="col-span-full text-center text-navy/50 py-12">Les offres sont momentanément indisponibles.</p>
        ) : plans.map((plan) => {
          const isCurrent = currentCode === plan.code;
          return (
            <div key={`${audience}-${plan.id}`} className={`card card-accent flex flex-col justify-between !p-8 relative animate-fade-up ${plan.is_popular ? '!border-2 !border-bordeaux shadow-elevated' : ''}`}>
              {plan.is_popular && <span className="absolute -top-3.5 right-6 bg-vert text-white px-3 py-1 text-xs font-bold uppercase rounded-full">Recommandé</span>}
              {isCurrent && <span className="absolute -top-3.5 left-6 bg-bordeaux text-white px-3 py-1 text-xs font-bold uppercase rounded-full">Votre offre</span>}
              <div className="space-y-6">
                <div><h3 className="font-heading text-2xl font-bold">{plan.name}</h3><p className="text-sm text-navy/50 mt-1">{plan.description}</p></div>
                <div className="flex items-baseline gap-1"><span className="font-heading text-5xl font-extrabold text-bordeaux">{plan.price === 0 ? '0' : Number(plan.price).toLocaleString('fr-FR')}</span><span className="text-navy/50 font-semibold">FCFA{plan.price > 0 ? ` / ${plan.duration_days >= 365 ? 'an' : 'mois'}` : ''}</span></div>
                <ul className="space-y-3.5 border-t border-navy/5 pt-6">
                  {(plan.perks || []).map((f, i) => (
                    <li key={i} className="flex items-start text-sm">
                      <i className={`fa-solid mr-3 mt-0.5 ${f.included ? 'fa-circle-check text-vert' : 'fa-circle-xmark text-navy/20'}`}></i>
                      <span className={f.included ? 'font-medium' : 'text-navy/35'}>{f.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {isCurrent ? (
                <Link to={manageTo} className="btn-outline mt-8 w-full">Gérer mon abonnement</Link>
              ) : plan.price === 0 ? (
                <Link to={isAuthenticated ? manageTo : '/register'} className="btn-outline mt-8 w-full">{isAuthenticated ? 'Voir mon abonnement' : 'Commencer gratuitement'}</Link>
              ) : (
                <button onClick={() => choose(plan)} disabled={mismatch} className={`mt-8 w-full ${plan.is_popular ? 'btn-primary' : 'btn-outline'} disabled:opacity-40`}>{mismatch ? `Réservé aux ${audience === 'client' ? 'clients' : 'techniciens'}` : isAuthenticated ? `Choisir ${plan.name}` : "S'inscrire pour souscrire"}</button>
              )}
            </div>
          );
        })}
      </div>

      <div className="max-w-3xl mx-auto px-4 grid sm:grid-cols-3 gap-5 text-center text-sm">
        {[['fa-hand-holding-dollar', 'Sans engagement', 'Aucun prélèvement automatique : vous renouvelez quand vous voulez.'], ['fa-gift', 'Aucun jour perdu', 'En changeant de formule, vos jours payés restants sont reportés.'], ['fa-file-invoice', 'Factures PDF', 'Chaque paiement génère une facture téléchargeable.']].map(([icon, t, d]) => (
          <div key={t} className="space-y-2"><span className="h-12 w-12 mx-auto rounded-2xl bg-vert-soft text-vert flex items-center justify-center text-lg"><i className={`fa-solid ${icon}`}></i></span><div className="font-bold">{t}</div><p className="text-navy/50">{d}</p></div>
        ))}
      </div>
    </div>
  );
};

export default Pricing;