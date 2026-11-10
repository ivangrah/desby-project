import React, { useCallback, useEffect, useRef, useState } from 'react';
import api, { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ProgressBar from './ui/ProgressBar';
import Skeleton from './ui/Skeleton';
import { safeCheckoutUrl } from '../utils/safeUrl';
import { Modal, Pill } from './admin/ui';
import InvoiceList from './artisan/InvoiceList';

const fcfa = (n) => `${Number(n).toLocaleString('fr-FR')} FCFA`;
const longDate = (d) => new Date(d).toLocaleDateString('fr-FR', { dateStyle: 'long' });

// Fonctionnalités récentes mises en avant dans les offres.
const NEW_FEATURE = /garantie|suivi d'intervention|paiement sécurisé|estimateur/i;

// Jauge d'utilisation : limite nulle = illimité
const Meter = ({ icon, label, used, limit }) => {
  const unlimited = limit === null || limit === undefined;
  const pct = unlimited ? 0 : Math.min(100, (used / Math.max(1, limit)) * 100);
  const full = !unlimited && used >= limit;
  return (
    <div className="rounded-2xl border border-navy/10 p-4">
      <div className="flex items-center gap-3">
        <span className={`h-10 w-10 rounded-xl flex items-center justify-center ${full ? 'bg-red-50 text-red-500' : 'bg-vert-soft text-vert'}`}><i className={`fa-solid ${icon}`}></i></span>
        <div className="flex-1 min-w-0"><div className="text-sm font-semibold">{label}</div><div className="text-xs text-navy/45">{unlimited ? 'Illimité' : full ? 'Limite atteinte' : `${limit - used} restant${limit - used > 1 ? 's' : ''}`}</div></div>
        <div className="font-heading text-xl font-extrabold">{used}<span className="text-navy/30 text-base">{unlimited ? '' : `/${limit}`}</span>{unlimited && <i className="fa-solid fa-infinity text-vert text-base ml-1"></i>}</div>
      </div>
      {!unlimited && <ProgressBar full={full} pct={pct} bg={full ? 'red' : 'bordeaux'} height="1.5" />}
    </div>
  );
};

export default function SubscriptionManager() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [target, setTarget] = useState(null);     // offre choisie (modale de paiement)
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const offersRef = useRef(null);
  const lastPlan = useRef(null);

  const load = useCallback(async (silent = false) => {
    try {
      const r = await api.get('/subscription');
      setData(r.data);
      if (lastPlan.current && lastPlan.current !== r.data.plan?.code && r.data.is_paid) {
        toast(`Paiement confirmé : formule ${r.data.plan.name} activée.`);
        refreshUser().catch(() => {});
      }
      lastPlan.current = r.data.plan?.code;
    } catch (e) { if (!silent) setData((d) => d || false); }
  }, [toast, refreshUser]);

  useEffect(() => { load(); }, [load]);

  // Paiement en attente : on interroge régulièrement jusqu'à confirmation par la passerelle
  useEffect(() => {
    if (!data?.pending_payment) return undefined;
    const t = setInterval(() => load(true), 6000);
    return () => clearInterval(t);
  }, [data?.pending_payment, load]);

  const pay = async () => {
    setBusy(true);
    try {
      const res = await api.post('/payments/subscribe', { plan: target.code });
      const url = safeCheckoutUrl(res.data?.checkout_url);
      if (url) window.location.href = url; // guichet Genius Pay (https uniquement)
      else toast("Impossible d'ouvrir le guichet de paiement.", 'error');
    } catch (e) { toast(errorMessage(e, 'Paiement impossible.'), 'error'); } finally { setBusy(false); }
  };

  const doCancel = async () => {
    setBusy(true);
    try {
      const r = await api.post('/subscription/cancel');
      toast(r.data.message); setCancelOpen(false); load(true);
    } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  };

  const resume = async () => {
    try { const r = await api.post('/subscription/resume'); toast(r.data.message); load(true); } catch (e) { toast(errorMessage(e), 'error'); }
  };

  if (data === null) return <div className="space-y-5"><Skeleton className="h-56 !rounded-3xl" /><Skeleton className="h-32" /><Skeleton className="h-72" /></div>;
  if (data === false) return <div className="card text-center py-14 text-navy/50"><i className="fa-solid fa-triangle-exclamation text-3xl mb-3 block"></i>Impossible de charger votre abonnement.<button onClick={() => load()} className="block mx-auto mt-4 btn-outline">Réessayer</button></div>;

  const { subscription: sub, usage, is_paid: paid, days_left: daysLeft, total_days: totalDays, will_renew: willRenew, plans, pending_payment: pending, loyalty_discount: loyaltyDiscount = 0, loyalty_badge: loyaltyBadge = null } = data;
  // Repli : offre de base si l'API ne renvoie pas l'offre en cours (évite un plantage du rendu)
  const plan = data.plan ?? (Array.isArray(plans) ? plans.find((p) => p.is_default) || plans[0] : null);
  if (!plan) {
    return (
      <div className="card text-center py-14 text-navy/50">
        <i className="fa-solid fa-triangle-exclamation text-3xl mb-3 block"></i>Offre d'abonnement introuvable.
        <button onClick={() => load()} className="block mx-auto mt-4 btn-outline">Réessayer</button>
      </div>
    );
  }
  const safeUsage = usage || {};
  const safePlans = Array.isArray(plans) ? plans : [];
  const isClient = data.audience === 'client';
  const discount = isClient ? loyaltyDiscount : 0;
  // Prix réellement débité : la remise fidélité est appliquée côté serveur au paiement.
  const priceFor = (p) => (p.price > 0 && discount > 0 ? Math.max(1, Math.round((p.price * (100 - discount)) / 100)) : p.price);
  const cancelled = paid && !willRenew;
  const pctLeft = paid && totalDays ? Math.min(100, Math.max(4, (daysLeft / totalDays) * 100)) : 0;
  const scrollToOffers = () => offersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const btnFor = (p) => {
    if (plan && p.code === plan.code) return paid ? { label: 'Renouveler', style: 'btn-outline', action: () => setTarget(p) } : { label: 'Offre actuelle', disabled: true, style: 'btn-outline' };
    if (p.price === 0) return paid ? { label: "Passer à l'offre gratuite", style: 'btn-ghost', action: () => setCancelOpen(true), hint: 'À la fin de votre période payée' } : { label: 'Offre actuelle', disabled: true, style: 'btn-outline' };
    return { label: p.price > plan.price ? `Passer à ${p.name}` : `Choisir ${p.name}`, style: p.is_popular ? 'btn-primary' : 'btn-outline', action: () => setTarget(p) };
  };

  const carry = paid && target && target.code !== plan.code && target.price > 0 ? daysLeft : 0;
  const renewing = paid && target && target.code === plan.code;

  return (
    <div className="space-y-6">
      {/* Offre en cours */}
      <div className="card !p-0 overflow-hidden">
        <div className={`p-7 sm:p-8 text-white ${paid ? 'bg-bordeaux' : 'bg-navy'}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-white/60">Votre formule {isClient ? 'client' : 'technicien'}</div>
              <div className="font-heading text-4xl sm:text-5xl font-extrabold mt-1 flex items-center gap-3">{plan.name}{paid && <i className="fa-solid fa-crown text-sun text-2xl"></i>}</div>
              <p className="text-white/70 mt-2 max-w-md">{plan.description}</p>
            </div>
            <div className="text-right">
              <div className="font-heading text-3xl font-extrabold">{paid ? fcfa(plan.price) : 'Gratuit'}</div>
              {paid && <div className="text-xs text-white/60">pour {plan.duration_days} jours</div>}
              <div className="mt-2">{cancelled ? <Pill tone="amber"><i className="fa-solid fa-clock"></i> Résilié · se termine bientôt</Pill> : paid ? <Pill tone="green"><i className="fa-solid fa-circle-check"></i> Actif</Pill> : <Pill tone="neutral">Offre de base</Pill>}</div>
            </div>
          </div>

          {paid && (
            <div className="mt-7">
              <div className="flex justify-between text-sm font-semibold mb-2"><span>{daysLeft} jour{daysLeft > 1 ? 's' : ''} restant{daysLeft > 1 ? 's' : ''}</span><span className="text-white/60">{cancelled ? 'Fin le' : 'Échéance le'} {longDate(sub.expires_at)}</span></div>
              <ProgressBar pct={pctLeft} bg="white" height="2.5" />
              {cancelled && <p className="text-sm text-sun mt-3"><i className="fa-solid fa-circle-info mr-1.5"></i>Vous gardez tous vos avantages jusqu'à cette date, puis vous repasserez à l'offre gratuite.</p>}
              {!cancelled && daysLeft <= 7 && <p className="text-sm text-sun mt-3"><i className="fa-solid fa-bell mr-1.5"></i>Votre formule arrive bientôt à échéance : renouvelez-la pour ne rien perdre. Les jours restants sont conservés.</p>}
            </div>
          )}
        </div>
        <div className="p-5 flex flex-wrap items-center gap-3 bg-white">
          {!paid && <button onClick={scrollToOffers} className="btn-primary"><i className="fa-solid fa-rocket"></i> Choisir une formule</button>}
          {paid && <button onClick={() => setTarget(safePlans.find((p) => p.code === plan?.code) || plan)} className="btn-primary"><i className="fa-solid fa-rotate"></i> Renouveler maintenant</button>}
          {paid && <button onClick={scrollToOffers} className="btn-outline">Changer de formule</button>}
          {cancelled && <button onClick={resume} className="btn-outline !border-vert !text-vert hover:!bg-vert hover:!text-white"><i className="fa-solid fa-rotate-left"></i> Annuler la résiliation</button>}
          {paid && !cancelled && <button onClick={() => setCancelOpen(true)} className="ml-auto text-sm font-semibold text-navy/45 hover:text-red-600 transition-colors">Résilier mon abonnement</button>}
        </div>
      </div>

      {pending && (
        <div className="card !bg-sun-soft !border-sun/40 flex flex-wrap items-center gap-4">
          <i className="fa-solid fa-hourglass-half text-2xl animate-pulse"></i>
          <div className="flex-1 min-w-[200px]"><div className="font-bold">Paiement en attente de confirmation</div><p className="text-sm text-navy/65">{fcfa(pending.amount)} · formule {(pending.plan || '').replace('client_', '')}. Dès que la passerelle confirme, votre formule s'active automatiquement.</p></div>
          <button onClick={() => load()} className="btn-outline !py-2 text-sm"><i className="fa-solid fa-rotate"></i> Vérifier</button>
        </div>
      )}

      {/* Utilisation */}
      <div>
        <h3 className="font-heading text-xl font-bold mb-3">Votre utilisation</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {isClient ? (<>
            <Meter icon="fa-heart" label="Techniciens en favoris" used={safeUsage.favorites ?? 0} limit={plan.favorites_limit} />
            <Meter icon="fa-calendar-check" label="Demandes ouvertes" used={safeUsage.bookings ?? 0} limit={plan.bookings_limit} />
            <Meter icon="fa-tag" label="Offres de prix ce mois-ci" used={safeUsage.offers ?? 0} limit={plan.offers_limit} />
            {!!plan.video_calls && <Meter icon="fa-video" label="Appels vidéo ce mois-ci" used={safeUsage.video ?? 0} limit={plan.video_calls_limit ?? null} />}
          </>) : (<>
            <Meter icon="fa-images" label="Réalisations du portfolio" used={safeUsage.portfolio ?? 0} limit={plan.portfolio_limit} />
            <Meter icon="fa-rocket" label="Boosts utilisés" used={safeUsage.boosts ?? 0} limit={plan.boosts_count > 0 ? plan.boosts_count : 0} />
            {!!plan.video_calls && <Meter icon="fa-video" label="Appels vidéo ce mois-ci" used={safeUsage.video ?? 0} limit={plan.video_calls_limit ?? null} />}
          </>)}
          {[['video_calls', 'Appels vidéo', 'fa-video'], ['badge', isClient ? 'Badge « Client Plus »' : 'Badge sur le profil', 'fa-medal'], ...(isClient ? [] : [['search_boost', 'Mise en avant dans la recherche', 'fa-arrow-trend-up'], ['analytics', 'Statistiques détaillées', 'fa-chart-line'], ['guarantee', 'Garantie Satisfait ou Refait 30 jours', 'fa-shield-halved']]), ['priority_support', 'Support prioritaire', 'fa-headset']].map(([k, label, icon]) => (
            <div key={k} className={`rounded-2xl border p-4 flex items-center gap-3 ${plan[k] ? 'border-vert-line bg-vert-pale' : 'border-navy/10 opacity-60'}`}>
              <span className={`h-10 w-10 rounded-xl flex items-center justify-center ${plan[k] ? 'bg-vert text-white' : 'bg-vert-soft text-navy/30'}`}><i className={`fa-solid ${icon}`}></i></span>
              <div className="flex-1 text-sm font-semibold">{label}</div>
              <i className={`fa-solid ${plan[k] ? 'fa-circle-check text-vert' : 'fa-lock text-navy/25'}`}></i>
            </div>
          ))}
        </div>
      </div>

      {/* Offres */}
      <div ref={offersRef} className="scroll-mt-24">
        <h3 className="font-heading text-xl font-bold mb-1">Les formules {isClient ? 'clients' : 'techniciens'}</h3>
        <p className="text-sm text-navy/50 mb-4">Sans engagement : le paiement est ponctuel, vous renouvelez quand vous voulez. {paid && 'Si vous changez de formule, vos jours payés restants sont reportés.'}</p>
        {discount > 0 && (
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-sun-soft px-4 py-2 text-xs font-bold text-navy">
            <i className="fa-solid fa-medal text-bordeaux"></i>
            {loyaltyBadge || 'Client fidèle'} : remise de {discount} % appliquée automatiquement sur toutes les formules payantes.
          </div>
        )}

        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ['fa-shield-halved', 'Paiement sécurisé'],
            ['fa-location-dot', 'Suivi en direct'],
            ['fa-file-invoice-dollar', 'Devis & factures PDF'],
            ['fa-medal', isClient ? 'Garantie 30 jours incluse' : 'Garantie 30 j dès Premium'],
          ].map(([icon, label]) => (
            <div key={label} className="flex items-center gap-2 rounded-xl border border-navy/10 bg-white px-3 py-2 text-[11px] font-bold text-navy/65">
              <i className={`fa-solid ${icon} text-bordeaux`}></i>
              {label}
              <span className="ml-auto rounded-full bg-sun-soft px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-bordeaux">Nouveau</span>
            </div>
          ))}
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {safePlans.map((p) => {
            const current = p.code === plan.code;
            const b = btnFor(p);
            return (
              <div key={p.id} className={`rounded-3xl border-2 p-6 flex flex-col relative transition-all ${current ? 'border-bordeaux bg-bordeaux-soft/30' : 'border-navy/10 bg-white hover:shadow-card'}`}>
                {current && <span className="absolute -top-3 left-6 bg-bordeaux text-white text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full">Votre offre</span>}
                {!current && p.is_popular && <span className="absolute -top-3 left-6 bg-vert text-white text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full">Populaire</span>}
                <div className="font-heading text-2xl font-bold">{p.name}</div>
                <div className="mt-1 font-heading text-3xl font-extrabold text-bordeaux">{p.price === 0 ? 'Gratuit' : fcfa(priceFor(p))}{p.price > 0 && <span className="text-sm text-navy/40 font-semibold"> / {p.duration_days} j</span>}</div>
                {p.price > 0 && discount > 0 && (
                  <div className="text-xs font-semibold text-vert mt-0.5">
                    <s className="text-navy/35 font-normal">{fcfa(p.price)}</s> · remise fidélité -{discount} %
                  </div>
                )}
                <ul className="mt-4 space-y-2 text-sm flex-1">
                  {(p.perks || []).map((f, i) => (
                    <li key={i} className="flex gap-2.5">
                      <i className={`fa-solid mt-1 text-xs ${f.included ? 'fa-circle-check text-vert' : 'fa-circle-xmark text-navy/20'}`}></i>
                      <span className={f.included ? '' : 'text-navy/35'}>
                        {f.text}
                        {f.included && NEW_FEATURE.test(f.text) && (
                          <span className="ml-1.5 align-middle rounded-full bg-sun-soft px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-bordeaux">Nouveau</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <button onClick={b.action} disabled={b.disabled} className={`${b.style} w-full mt-5 !py-2.5 text-sm disabled:opacity-50 disabled:pointer-events-none`}>{b.label}</button>
                {b.hint && <p className="text-[11px] text-navy/40 text-center mt-2">{b.hint}</p>}
              </div>
            );
          })}
        </div>
      </div>

      <InvoiceList />

      {/* Confirmation de paiement */}
      <Modal open={!!target} onClose={() => setTarget(null)} title={renewing ? `Renouveler la formule ${target?.name}` : `Passer à la formule ${target?.name}`} subtitle="Paiement sécurisé par Genius Pay (Orange Money, MTN, Moov, Wave…)">
        {target && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-vert-pale p-5 space-y-2.5 text-sm">
              <div className="flex justify-between"><span>Formule {target.name}</span><strong>{target.duration_days} jours</strong></div>
              {carry > 0 && <div className="flex justify-between text-vert font-semibold"><span><i className="fa-solid fa-gift mr-1.5"></i>Jours restants reportés</span><span>+ {carry} jours</span></div>}
              {renewing && <div className="flex justify-between text-vert font-semibold"><span><i className="fa-solid fa-gift mr-1.5"></i>Prolongation à partir de l'échéance</span><span>+ {target.duration_days} jours</span></div>}
              {target.price > 0 && discount > 0 && (
                <div className="flex justify-between text-vert font-semibold">
                  <span><i className="fa-solid fa-medal mr-1.5"></i>Remise fidélité ({loyaltyBadge || 'Client fidèle'})</span>
                  <span>- {discount} %</span>
                </div>
              )}
              <div className="flex justify-between border-t border-navy/10 pt-3 mt-1 text-base"><span className="font-semibold">Total à payer</span><strong className="text-bordeaux text-xl">{fcfa(priceFor(target))}</strong></div>
              <div className="text-xs text-navy/50">Nouvelle échéance : <strong>{longDate(new Date(Date.now() + ((renewing ? daysLeft + target.duration_days : target.duration_days + carry)) * 86400000))}</strong></div>
            </div>
            <p className="text-xs text-navy/50 flex gap-2"><i className="fa-solid fa-lock text-vert mt-0.5"></i>Vous serez redirigé vers le guichet de paiement. Votre facture PDF sera disponible ici dès la confirmation.</p>
            <button onClick={pay} disabled={busy} className="btn-primary w-full !py-3.5">{busy ? 'Ouverture du guichet…' : `Payer ${fcfa(priceFor(target))}`}</button>
          </div>
        )}
      </Modal>

      {/* Résiliation */}
      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Résilier mon abonnement ?" subtitle="Aucun frais, aucune perte immédiate.">
        <div className="space-y-4">
          <ul className="text-sm space-y-2.5">
            <li><i className="fa-solid fa-circle-check text-vert w-5"></i>Vos avantages restent actifs jusqu'au <strong>{sub?.expires_at ? longDate(sub.expires_at) : '—'}</strong>.</li>
            <li><i className="fa-solid fa-circle-check text-vert w-5"></i>Aucun nouveau prélèvement : le paiement est toujours ponctuel.</li>
            <li><i className="fa-solid fa-circle-info text-navy/40 w-5"></i>Ensuite, vous passez à l'offre gratuite ({isClient ? 'limites réduites' : 'portfolio et visibilité réduits'}).</li>
            <li><i className="fa-solid fa-rotate-left text-navy/40 w-5"></i>Vous pouvez annuler la résiliation à tout moment avant l'échéance.</li>
          </ul>
          <div className="flex gap-3"><button onClick={() => setCancelOpen(false)} className="btn-outline flex-1">Garder mon abonnement</button><button onClick={doCancel} disabled={busy} className="flex-1 py-3 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors">{busy ? '…' : 'Résilier'}</button></div>
        </div>
      </Modal>
    </div>
  );
}
