import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { motion } from 'framer-motion';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SkeletonStats, Skeleton } from '../ui/Skeleton';
import { StatTile, Section, fcfa, Pill, fdate } from './ui';
import { downloadPdf } from '../artisan/InvoiceList';

// Couleurs par série (donut abonnements)
const SERIES = ['#6B1D2F', '#F2A33A', '#1F7A4D', '#0B1A33', '#B85C38', '#8B263E'];

// Infobulle des graphiques recharts
const ChartTooltip = ({ active, payload, label, metric }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-navy/10 bg-white px-3 py-2 shadow-card text-xs">
      {label ? <div className="font-bold mb-1">{label}</div> : null}
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center justify-between gap-5">
          <span className="text-navy/55">{entry.name || entry.payload?.name || ''}</span>
          <strong>{typeof entry.value === 'number' ? entry.value.toLocaleString('fr-FR') : entry.value}</strong>
        </div>
      ))}
    </div>
  );
};

// Cercle de progression animé (anneau SVG + framer-motion)
const ProgressRing = ({ pct, label, sub, icon, color = '#6B1D2F' }) => {
  const R = 36;
  const C = 2 * Math.PI * R;
  const p = Math.min(100, Math.max(0, Number(pct) || 0));
  return (
    <div className="flex flex-col items-center text-center gap-1.5 py-2">
      <div className="relative">
        <svg viewBox="0 0 100 100" className="h-24 w-24 sm:h-28 sm:w-28 -rotate-90">
          <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(11,26,51,.09)" strokeWidth="9" />
          <motion.circle
            cx="50" cy="50" r={R} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: C * (1 - p / 100) }}
            transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <i className={`fa-solid ${icon} text-lg`} style={{ color }}></i>
        </div>
      </div>
      <div className="font-heading text-xl sm:text-2xl font-extrabold leading-none">{Math.round(p)}<span className="text-navy/40 text-sm">%</span></div>
      <div className="text-[11px] sm:text-xs font-semibold leading-snug">{label}<span className="block text-navy/40 font-normal">{sub}</span></div>
    </div>
  );
};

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
  useEffect(() => { api.get('/admin/stats').then((r) => setS(r.data)).catch(() => toast('Statistiques indisponibles.', 'error')); }, []);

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
  const metrics = { revenue: ['Revenus', fcfa], users: ['Inscriptions', (n) => n], bookings: ['Réservations', (n) => n] };
  const aboutissement = s.without_cancel ? Math.round(((s.terminee || 0) / s.without_cancel) * 100) : 0;
  const kycTotal = (s.kyc_approved || 0) + (s.kyc_pending || 0) + (s.kyc_rejected || 0);
  const kycRate = kycTotal ? Math.round(((s.kyc_approved || 0) / kycTotal) * 100) : 0;
  const satisfaction = s.avg_rating ? Math.round((Number(s.avg_rating) / 5) * 100) : 0;
  const progressIndicators = [
    { pct: aboutissement, label: 'Missions abouties', sub: `${s.terminee || 0} clôturées`, icon: 'fa-flag-checkered', color: '#1F7A4D' },
    { pct: kycRate, label: 'KYC validés', sub: `${s.kyc_approved || 0} identités vérifiées`, icon: 'fa-shield-halved', color: '#6B1D2F' },
    { pct: satisfaction, label: 'Satisfaction clients', sub: `${s.avg_rating ? Number(s.avg_rating).toFixed(1) + ' / 5' : '—'} en moyenne`, icon: 'fa-star', color: '#F2A33A' },
  ];

  return (
    <div className="space-y-6">
      {(s.artisans_pending > 0 || s.reported_reviews > 0 || s.kyc_pending > 0) && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {s.kyc_pending > 0 && <button onClick={() => goTo('kyc')} className="card !bg-sun-soft !border-sun/40 flex items-center gap-4 text-left hover:-translate-y-0.5 transition-transform"><i className="fa-solid fa-id-card text-2xl text-bordeaux"></i><div><div className="font-bold">{s.kyc_pending} vérification{s.kyc_pending > 1 ? 's' : ''} d'identité en attente</div><div className="text-sm text-navy/60">Cliquez pour statuer sur l'éligibilité</div></div></button>}
          {s.artisans_pending > 0 && <button onClick={() => goTo('pending')} className="card !bg-sun-soft !border-sun/40 flex items-center gap-4 text-left hover:-translate-y-0.5 transition-transform"><i className="fa-solid fa-user-clock text-2xl"></i><div><div className="font-bold">{s.artisans_pending} dossier{s.artisans_pending > 1 ? 's' : ''} de technicien à valider</div><div className="text-sm text-navy/60">Cliquez pour les examiner</div></div></button>}
          {s.reported_reviews > 0 && <button onClick={() => goTo('reviews')} className="card !bg-bordeaux-soft !border-bordeaux/20 flex items-center gap-4 text-left hover:-translate-y-0.5 transition-transform"><i className="fa-solid fa-flag text-2xl text-bordeaux"></i><div><div className="font-bold">{s.reported_reviews} avis signalé{s.reported_reviews > 1 ? 's' : ''}</div><div className="text-sm text-navy/60">À modérer</div></div></button>}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5 stagger">
        <StatTile icon="fa-coins" label="Revenus du mois" value={fcfa(s.revenue_month)} sub={`Total : ${fcfa(s.revenue_total)}`} />
        <StatTile icon="fa-chart-line" tone="bg-sun-soft text-sun" label="GMV cumulé" value={fcfa(s.gmv_total ?? s.revenue_total)} sub={`${s.paid_subs_total ?? 0} payant(s) actif(s) · ${s.churned_30d ?? 0} résiliation(s) 30 j`} />
        <StatTile icon="fa-rotate" tone="bg-navy text-white" label="Revenu récurrent mensuel" value={fcfa(s.mrr)} sub="Abonnements payants actifs" />
        <StatTile icon="fa-users" tone="bg-vert-soft text-vert" label="Utilisateurs" value={s.users_total} sub={`${s.clients} clients · ${s.artisans_approved} techniciens`} />
        <StatTile icon="fa-calendar-check" tone="bg-sun-soft text-sun" label="Réservations" value={s.bookings} sub={s.suspended ? `${s.suspended} compte(s) suspendu(s)` : null} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Section className="lg:col-span-2" title="Évolution sur 6 mois" actions={
          <div className="flex gap-1 p-1 bg-vert-pale rounded-full">
            {Object.entries(metrics).map(([k, [label]]) => <button key={k} onClick={() => setMetric(k)} className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${metric === k ? 'bg-navy text-white' : 'text-navy/50 hover:text-navy'}`}>{label}</button>)}
          </div>}>
          <div className="h-64 -ml-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 12, right: 8, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradBordeaux" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B263E" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#6B1D2F" stopOpacity={0.18} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(11,26,51,.08)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'rgba(11,26,51,.55)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'rgba(11,26,51,.45)' }} axisLine={false} tickLine={false} allowDecimals={false} width={44} tickFormatter={(v) => (typeof v === 'number' && v >= 1000 ? `${Math.round(v / 1000)}k` : v)} />
                <Tooltip cursor={{ stroke: 'rgba(107,29,47,.3)', strokeDasharray: '4 4' }} content={<ChartTooltip metric={metric} />} />
                <Area type="monotone" dataKey="v" name={metrics[metric][0]} stroke="#6B1D2F" strokeWidth={3} fill="url(#gradBordeaux)" animationDuration={950} animationEasing="ease-out" dot={false} activeDot={{ r: 5, fill: '#6B1D2F' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Section>

        <Section title="Abonnements actifs">
          {s.plans.length === 0 ? (
            <p className="text-sm text-navy/45 py-6 text-center">Aucun abonnement payant actif.</p>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={s.plans} dataKey="count" nameKey="name" innerRadius={46} outerRadius={70} paddingAngle={3} stroke="#FDFAF6" strokeWidth={3} animationDuration={900} animationEasing="ease-out">
                      {s.plans.map((p, i) => <Cell key={i} fill={SERIES[i % SERIES.length]} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full space-y-1.5">
                {s.plans.map((p, i) => (
                  <li key={p.name} className="flex items-center gap-2 text-xs">
                    <span className="h-3 w-3 rounded-sm shrink-0" style={{ background: SERIES[i % SERIES.length] }} />
                    <span className="flex-1 font-medium text-navy/70 truncate">{p.name}</span>
                    <span className="font-extrabold">{p.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Section>
      </div>

      {/* Progression de la plateforme — cercles animés */}
      <Section title="Progression de la plateforme" subtitle="Indicateurs-clés d'adoption et de qualité, calculés sur toute l'activité.">
        <div className="grid grid-cols-3 gap-3 sm:gap-6 divide-x divide-navy/5">
          {progressIndicators.map((ind) => <ProgressRing key={ind.label} {...ind} />)}
        </div>
      </Section>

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
