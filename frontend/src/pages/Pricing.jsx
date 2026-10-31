import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import PageHeader from '../components/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';

const fcfa = (n) => Number(n).toLocaleString('fr-FR');

const AUDIENCES = [
  { id: 'client', label: 'Je cherche des artisans', icon: 'fa-user' },
  { id: 'artisan', label: 'Je suis artisan', icon: 'fa-screwdriver-wrench' },
];

const Pricing = () => {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const ownAudience = user?.role === 'client' ? 'client' : user?.role === 'artisan' ? 'artisan' : null;
  const [audience, setAudience] = useState(params.get('audience') || ownAudience || 'artisan');
  const [plans, setPlans] = useState(null);
  const [currentCode, setCurrentCode] = useState(null);

  useEffect(() => { if (ownAudience && !params.get('audience')) setAudience(ownAudience); }, [ownAudience]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let stale = false;   // ignore la réponse d'un public qu'on a quitté entre-temps
    setPlans(null);
    api.get('/plans', { params: { audience } }).then((r) => { if (!stale) setPlans(r.data.plans); }).catch(() => { if (!stale) setPlans([]); });
    return () => { stale = true; };
  }, [audience]);

  // Offre actuelle de l'utilisateur connecté (y compris l'offre gratuite par défaut)
  useEffect(() => {
    if (!ownAudience) return;
    api.get('/subscription').then((r) => setCurrentCode(r.data.plan?.code)).catch(() => {});
  }, [ownAudience]);

  const switchAudience = (a) => { setAudience(a); setParams({ audience: a }, { replace: true }); };
  const manageTo = user?.role === 'artisan' ? '/artisan/dashboard/subscription' : '/dashboard/subscription';
  const mismatch = ownAudience && ownAudience !== audience;

  const choose = (plan) => {
    if (!isAuthenticated) { toast('Créez un compte ou connectez-vous pour souscrire.', 'info'); return navigate(`/register`); }
    if (mismatch) return toast(`Ces offres sont réservées aux ${audience === 'client' ? 'clients' : 'artisans'}.`, 'error');
    navigate(manageTo);   // le paiement, le renouvellement et la résiliation se font dans « Mon abonnement »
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
      <div className="flex justify-center px-4">
        <div className="inline-flex p-1.5 bg-white rounded-full shadow-soft border border-navy/5 max-w-full overflow-x-auto">
          {AUDIENCES.map((a) => (
            <button key={a.id} onClick={() => switchAudience(a.id)} className={`relative px-5 sm:px-7 py-3 rounded-full text-sm font-bold whitespace-nowrap transition-colors ${audience === a.id ? 'text-white' : 'text-navy/55 hover:text-navy'}`}>
              {audience === a.id && <motion.span layoutId="aud-pill" className="absolute inset-0 rounded-full bg-navy" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
              <span className="relative"><i className={`fa-solid ${a.icon} mr-2`}></i>{a.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 items-stretch">
        {plans === null ? [...Array(3)].map((_, i) => <Skeleton key={i} className="h-[30rem] !rounded-2xl" />) : plans.length === 0 ? (
          <p className="col-span-full text-center text-navy/50 py-12">Les offres sont momentanément indisponibles.</p>
        ) : plans.map((plan) => {
          const isCurrent = currentCode === plan.code;
          return (
            <div key={`${audience}-${plan.id}`} className={`card card-accent flex flex-col justify-between !p-8 relative animate-fade-up ${plan.is_popular ? '!border-2 !border-bordeaux shadow-elevated' : ''}`}>
              {plan.is_popular && <span className="absolute -top-3.5 right-6 bg-vert text-white px-3 py-1 text-xs font-bold uppercase rounded-full dot-pulse">Recommandé</span>}
              {isCurrent && <span className="absolute -top-3.5 left-6 bg-bordeaux text-white px-3 py-1 text-xs font-bold uppercase rounded-full">Votre offre</span>}
              <div className="space-y-6">
                <div><h3 className="font-heading text-2xl font-bold">{plan.name}</h3><p className="text-sm text-navy/50 mt-1">{plan.description}</p></div>
                <div className="flex items-baseline gap-1"><span className="font-heading text-5xl font-extrabold text-bordeaux">{plan.price === 0 ? '0' : fcfa(plan.price)}</span><span className="text-navy/50 font-semibold">FCFA{plan.price > 0 ? ` / ${plan.duration_days === 30 ? 'mois' : `${plan.duration_days} jours`}` : ''}</span></div>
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
                <button onClick={() => choose(plan)} disabled={mismatch} className={`mt-8 w-full ${plan.is_popular ? 'btn-primary' : 'btn-outline'} disabled:opacity-40`}>{mismatch ? `Réservé aux ${audience === 'client' ? 'clients' : 'artisans'}` : isAuthenticated ? `Choisir ${plan.name}` : "S'inscrire pour souscrire"}</button>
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
