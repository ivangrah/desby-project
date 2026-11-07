import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SkeletonStats, Skeleton } from '../ui/Skeleton';
import { StatTile, Section, fcfa, Pill, fdate } from './ui';
import ProgressBar from '../ui/ProgressBar';
import { downloadPdf } from '../artisan/InvoiceList';
import { gsap, prefersReducedMotion } from '../../lib/motion';

const REPORTS = [
  ['overview', 'Synthèse complète', 'fa-chart-pie'],
  ['billing', 'Facturation', 'fa-file-invoice-dollar'],
  ['users', 'Utilisateurs', 'fa-users'],
  ['bookings', 'Réservations', 'fa-calendar-check'],
];

const today = () => new Date().toISOString().slice(0, 10);
const monthStart = () => { const d = new Date(); d.setDate(1); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

export default function AdminOverview({ goTo }) {
  const toast = useToast();
  const [s, setS] = useState(null);
  const [metric, setMetric] = useState('revenue');
  const [type, setType] = useState('overview');
  const [range, setRange] = useState({ from: monthStart(), to: today() });
  const [exporting, setExporting] = useState(false);
  const root = useRef(null);

  useEffect(() => { api.get('/admin/stats').then((r) => setS(r.data)).catch(() => toast('Statistiques indisponibles.', 'error')); }, []);

  useEffect(() => {
    if (!s || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      const bars = gsap.utils.toArray('.abar');
      if (!bars.length) return;
      gsap.from(bars, { scaleY: 0, transformOrigin: 'bottom', duration: 0.9, stagger: 0.08, ease: 'back.out(1.5)' });
    }, root);
    return () => ctx.revert();
  }, [s, metric]);

  const exportPdf = async () => {
    setExporting(true);
    try {
      await downloadPdf('/admin/reports/export', `desby-${type}-${range.from}-${range.to}.pdf`, { type, ...range });
      toast('Rapport PDF téléchargé.');
    } catch (e) {
      toast("L'export a échoué. Vérifiez la période choisie.", 'error');
    } finally { setExporting(false); }
  };

  if (!s) return <div className="space-y-6"><SkeletonStats /><Skeleton className="h-72" /></div>;

  const series = s.monthly.map((m) => ({ label: m.label, v: m[metric] }));
  const max = Math.max(1, ...series.map((x) => x.v));
  const metrics = { revenue: ['Revenus', fcfa], users: ['Inscriptions', (n) => n], bookings: ['Réservations', (n) => n] };
  const totalPlans = Math.max(1, s.plans.reduce((a, p) => a + p.count, 0));

  return (
    <div ref={root} className="space-y-6">
      {(s.artisans_pending > 0 || s.reported_reviews > 0 || s.kyc_pending > 0) && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {s.kyc_pending > 0 && <button onClick={() => goTo('kyc')} className="card !bg-sun-soft !border-sun/40 flex items-center gap-4 text-left hover:-translate-y-0.5 transition-transform"><i className="fa-solid fa-id-card text-2xl text-bordeaux"></i><div><div className="font-bold">{s.kyc_pending} vérification{s.kyc_pending > 1 ? 's' : ''} d'identité en attente</div><div className="text-sm text-navy/60">Cliquez pour statuer sur l'éligibilité</div></div></button>}
          {s.artisans_pending > 0 && <button onClick={() => goTo('pending')} className="card !bg-sun-soft !border-sun/40 flex items-center gap-4 text-left hover:-translate-y-0.5 transition-transform"><i className="fa-solid fa-user-clock text-2xl"></i><div><div className="font-bold">{s.artisans_pending} dossier{s.artisans_pending > 1 ? 's' : ''} de technicien à valider</div><div className="text-sm text-navy/60">Cliquez pour les examiner</div></div></button>}
          {s.reported_reviews > 0 && <button onClick={() => goTo('reviews')} className="card !bg-bordeaux-soft !border-bordeaux/20 flex items-center gap-4 text-left hover:-translate-y-0.5 transition-transform"><i className="fa-solid fa-flag text-2xl text-bordeaux"></i><div><div className="font-bold">{s.reported_reviews} avis signalé{s.reported_reviews > 1 ? 's' : ''}</div><div className="text-sm text-navy/60">À modérer</div></div></button>}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 stagger">
        <StatTile icon="fa-coins" label="Revenus du mois" value={fcfa(s.revenue_month)} sub={`Total : ${fcfa(s.revenue_total)}`} />
        <StatTile icon="fa-rotate" tone="bg-navy text-white" label="Revenu récurrent mensuel" value={fcfa(s.mrr)} sub="Abonnements payants actifs" />
        <StatTile icon="fa-users" tone="bg-vert-soft text-vert" label="Utilisateurs" value={s.users_total} sub={`${s.clients} clients · ${s.artisans_approved} techniciens`} />
        <StatTile icon="fa-calendar-check" tone="bg-sun-soft text-sun" label="Réservations" value={s.bookings} sub={s.suspended ? `${s.suspended} compte(s) suspendu(s)` : null} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Section className="lg:col-span-2" title="Évolution sur 6 mois" actions={
          <div className="flex gap-1 p-1 bg-vert-pale rounded-full">
            {Object.entries(metrics).map(([k, [label]]) => <button key={k} onClick={() => setMetric(k)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${metric === k ? 'bg-navy text-white' : 'text-navy/50 hover:text-navy'}`}>{label}</button>)}
          </div>}>
          <div className="flex items-end gap-3 sm:gap-5 h-56">
            {series.map((x) => (
              <div key={x.label} className="flex-1 h-full flex flex-col justify-end items-center gap-2 group">
                <span className="text-[11px] font-bold text-navy/0 group-hover:text-navy transition-colors whitespace-nowrap">{metrics[metric][1](x.v)}</span>
                <ProgressBar value={x.v} max={max} height="4" bg={x.v > max * 0.5 ? 'bordeaux' : 'navy/40'} />
                <span className="text-xs font-semibold text-navy/50 capitalize">{x.label}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Abonnements actifs">
          <div className="space-y-4">
            {s.plans.map((p, i) => (
              <div key={p.name}>
                <div className="flex justify-between text-sm font-semibold mb-1.5"><span>{p.name}</span><span>{p.count}</span></div>
                <div className="h-2.5 rounded-full bg-vert-soft overflow-hidden"><ProgressBar value={p.count} max={totalPlans} bg={i === 0 ? 'navy/40' : i === 1 ? 'vert' : 'bordeaux'} height="2.5" /></div>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Section title="Exporter les statistiques en PDF" subtitle="Rapport mis en page, prêt à être partagé ou imprimé." className="lg:col-span-2">
          <div className="grid sm:grid-cols-4 gap-2 mb-5">
            {REPORTS.map(([k, label, icon]) => (
              <button key={k} onClick={() => setType(k)} className={`p-3.5 rounded-2xl border-2 text-left transition-all active:scale-95 ${type === k ? 'border-bordeaux bg-bordeaux-soft' : 'border-navy/10 hover:border-bordeaux/40'}`}>
                <i className={`fa-solid ${icon} ${type === k ? 'text-bordeaux' : 'text-navy/40'}`}></i><div className="text-sm font-bold mt-2">{label}</div>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div><label className="label-field">Du</label><input type="date" value={range.from} max={range.to} onChange={(e) => setRange({ ...range, from: e.target.value })} className="input-field !py-2.5" /></div>
            <div><label className="label-field">Au</label><input type="date" value={range.to} min={range.from} max={today()} onChange={(e) => setRange({ ...range, to: e.target.value })} className="input-field !py-2.5" /></div>
            <button onClick={exportPdf} disabled={exporting} className="btn-primary !py-3"><i className={`fa-solid ${exporting ? 'fa-spinner animate-spin' : 'fa-file-pdf'}`}></i> {exporting ? 'Génération…' : 'Télécharger le PDF'}</button>
          </div>
        </Section>

        <Section title="Derniers inscrits" actions={<button onClick={() => goTo('users')} className="text-sm font-semibold text-bordeaux hover:underline">Voir tout</button>}>
          <div className="space-y-3">
            {s.recent_users.map((u) => (
              <div key={u.id} className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-navy text-white flex items-center justify-center font-heading font-bold text-sm">{u.first_name[0]}{u.last_name[0]}</div>
                <div className="flex-1 min-w-0"><div className="font-semibold text-sm truncate">{u.first_name} {u.last_name}</div><div className="text-xs text-navy/40">{fdate(u.created_at)}</div></div>
                <Pill tone={u.role === 'artisan' ? 'bordeaux' : u.role === 'admin' ? 'navy' : 'neutral'}>{u.role === 'artisan' ? 'technicien' : u.role}</Pill>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
