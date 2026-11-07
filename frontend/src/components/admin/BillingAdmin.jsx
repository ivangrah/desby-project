import React, { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SkeletonTable, SkeletonStats } from '../ui/Skeleton';
import { Section, Table, Pagination, Pill, Empty, Modal, Field, StatTile, useDebounced, fcfa, fdate, fdatetime } from './ui';
import { downloadPdf } from '../artisan/InvoiceList';

const STATUS = { completed: ['Payée', 'green'], pending: ['En attente', 'amber'], failed: ['Échouée', 'red'], refunded: ['Remboursée', 'navy'] };

export default function BillingAdmin() {
  const toast = useToast();
  const [view, setView] = useState('transactions');
  const [rows, setRows] = useState(null);
  const [totals, setTotals] = useState(null);
  const [meta, setMeta] = useState({ page: 1, last: 1 });
  const [filters, setFilters] = useState({ status: '', plan: '', from: '', to: '', search: '' });
  const q = useDebounced(filters.search);
  const [subs, setSubs] = useState(null);
  const [subMeta, setSubMeta] = useState({ page: 1, last: 1 });
  const [subFilter, setSubFilter] = useState({ audience: '', state: '' });
  const [plans, setPlans] = useState([]);
  const [grant, setGrant] = useState(null);
  const [artisans, setArtisans] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (page = 1) => {
    try {
      const res = await api.get('/admin/transactions', { params: { ...filters, search: q || undefined, status: filters.status || undefined, plan: filters.plan || undefined, from: filters.from || undefined, to: filters.to || undefined, page } });
      setTotals(res.data.totals);
      setRows(res.data.transactions.data);
      setMeta({ page: res.data.transactions.current_page, last: res.data.transactions.last_page });
    } catch { setRows((r) => r || []); }
  }, [filters.status, filters.plan, filters.from, filters.to, q]);

  const loadSubs = useCallback(async (page = 1) => {
    try {
      const res = await api.get('/admin/subscriptions', { params: { page, audience: subFilter.audience || undefined, state: subFilter.state || undefined } });
      setSubs(res.data.subscriptions.data);
      setSubMeta({ page: res.data.subscriptions.current_page, last: res.data.subscriptions.last_page });
    } catch { setSubs((s) => s || []); }
  }, [subFilter.audience, subFilter.state]);

  useEffect(() => { load(1); }, [load]);
  useEffect(() => { if (view === 'subscriptions') loadSubs(1); }, [view, loadSubs]);
  useEffect(() => { api.get('/admin/plans').then((r) => setPlans(r.data.plans)).catch(() => {}); }, []);

  const searchArtisan = async (term) => {
    setGrant((g) => ({ ...g, term }));
    if (term.length < 2) return setArtisans([]);
    const r = await api.get('/admin/users', { params: { search: term } }).catch(() => null);
    if (r) setArtisans(r.data.users.data.filter((u) => u.role !== 'admin').slice(0, 5));
  };

  const submitGrant = async (e) => {
    e.preventDefault();
    if (!grant.user) return toast('Choisissez un technicien.', 'error');
    setBusy(true);
    try {
      const r = await api.post('/admin/subscriptions/grant', { user_id: grant.user.id, plan: grant.plan, days: grant.days || undefined, amount: grant.amount || 0, note: grant.note || undefined });
      toast(r.data.message);
      setGrant(null); load(1); if (view === 'subscriptions') loadSubs(1);
    } catch (err) { toast(errorMessage(err), 'error'); } finally { setBusy(false); }
  };

  const refund = async (t) => {
    if (!window.confirm(`Marquer la transaction ${t.invoice_number || t.reference} comme remboursée ? Le technicien repassera au plan gratuit.`)) return;
    try { const r = await api.post(`/admin/transactions/${t.id}/refund`); toast(r.data.message); load(meta.page); } catch (err) { toast(errorMessage(err), 'error'); }
  };

  const revoke = async (s) => {
    if (!window.confirm(`Résilier immédiatement l'abonnement de ${s.user.first_name} ${s.user.last_name} ?`)) return;
    try { await api.post(`/admin/subscriptions/${s.user_id}/revoke`); toast('Abonnement résilié.'); loadSubs(subMeta.page); } catch (err) { toast(errorMessage(err), 'error'); }
  };

  const pdf = async (t) => { try { await downloadPdf(`/invoices/${t.id}/pdf`, `${t.invoice_number}.pdf`); } catch (e) { toast('Facture indisponible.', 'error'); } };
  const exportAll = async () => {
    try { await downloadPdf('/admin/reports/export', 'facturation.pdf', { type: 'billing', from: filters.from || new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10), to: filters.to || new Date().toISOString().slice(0, 10) }); toast('Rapport de facturation téléchargé.'); } catch { toast('Export impossible.', 'error'); }
  };

  return (
    <div className="space-y-6">
      {totals === null ? <SkeletonStats /> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 stagger">
          <StatTile icon="fa-coins" label="Revenus du mois" value={fcfa(totals.revenue_month)} />
          <StatTile icon="fa-vault" tone="bg-navy text-white" label="Revenus cumulés" value={fcfa(totals.revenue_total)} sub={`${totals.count_completed} paiement(s)`} />
          <StatTile icon="fa-rotate" tone="bg-vert-soft text-vert" label="Revenu récurrent (MRR)" value={fcfa(totals.mrr)} />
          <StatTile icon="fa-hourglass-half" tone="bg-sun-soft text-sun" label="En attente / échoués" value={`${totals.count_pending} / ${totals.count_failed}`} />
        </div>
      )}

      <Section
        title="Facturation"
        actions={<div className="flex flex-wrap gap-2">
          <div className="flex gap-1 p-1 bg-vert-pale rounded-full">{[['transactions', 'Transactions'], ['subscriptions', 'Abonnés']].map(([k, l]) => <button key={k} onClick={() => setView(k)} className={`px-4 py-1.5 rounded-full text-xs font-bold ${view === k ? 'bg-navy text-white' : 'text-navy/50'}`}>{l}</button>)}</div>
          <button onClick={exportAll} className="btn-outline !py-2 !px-4 text-xs"><i className="fa-solid fa-file-pdf"></i> Export PDF</button>
          <button onClick={() => { setArtisans([]); setGrant({ term: '', user: null, plan: plans.find((p) => p.price > 0)?.code || 'premium', days: '', amount: '', note: '' }); }} className="btn-primary !py-2 !px-4 text-xs"><i className="fa-solid fa-gift"></i> Attribuer une formule</button>
        </div>}>

        {view === 'transactions' && (<>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
            <input className="input-field !py-2.5 lg:col-span-2" placeholder="Technicien, facture, référence…" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
            <select className="input-field !py-2.5" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="">Tous statuts</option>{Object.entries(STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select>
            <input type="date" className="input-field !py-2.5" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} title="Du" />
            <input type="date" className="input-field !py-2.5" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} title="Au" />
          </div>
          {rows === null ? <SkeletonTable /> : rows.length === 0 ? <Empty icon="fa-file-invoice">Aucune transaction.</Empty> : (
            <Table head={['Date', 'Facture', 'Technicien', 'Offre', 'Montant', 'Statut', '']}>
              {rows.map((t) => { const [label, tone] = STATUS[t.status] || [t.status, 'neutral']; return (
                <tr key={t.id} className="hover:bg-vert-pale/60">
                  <td className="px-3 py-3 text-xs">{fdatetime(t.created_at)}</td>
                  <td className="px-3 py-3 text-xs font-mono">{t.invoice_number || <span className="text-navy/30">{t.reference.slice(0, 16)}</span>}</td>
                  <td className="px-3 py-3 font-semibold">{t.user ? `${t.user.first_name} ${t.user.last_name}` : '—'}</td>
                  <td className="px-3 py-3">{t.subscription_plan ? <>{t.subscription_plan.replace('client_', '')}{t.subscription_plan.startsWith('client_') && <span className="text-[10px] text-navy/35 ml-1">client</span>}</> : <span className="text-navy/35">Intervention</span>}</td>
                  <td className="px-3 py-3 font-bold">{fcfa(t.amount)}</td>
                  <td className="px-3 py-3"><Pill tone={tone}>{label}</Pill></td>
                  <td className="px-3 py-3"><div className="flex justify-end gap-1">
                    {['completed', 'refunded'].includes(t.status) && <button onClick={() => pdf(t)} title="Facture PDF" className="h-9 w-9 rounded-full hover:bg-vert-soft"><i className="fa-solid fa-file-pdf"></i></button>}
                    {t.status === 'completed' && <button onClick={() => refund(t)} title="Rembourser" className="h-9 w-9 rounded-full hover:bg-red-50 text-red-500"><i className="fa-solid fa-rotate-left"></i></button>}
                  </div></td>
                </tr>
              ); })}
            </Table>
          )}
          <Pagination page={meta.page} last={meta.last} onChange={load} />
        </>)}

        {view === 'subscriptions' && (<>
          <div className="flex flex-wrap gap-3 mb-5">
            <select className="input-field !py-2.5 !w-auto" value={subFilter.audience} onChange={(e) => setSubFilter({ ...subFilter, audience: e.target.value })}><option value="">Clients et techniciens</option><option value="client">Clients</option><option value="artisan">Techniciens</option></select>
            <select className="input-field !py-2.5 !w-auto" value={subFilter.state} onChange={(e) => setSubFilter({ ...subFilter, state: e.target.value })}><option value="">Tous les états</option><option value="active">Actifs (renouvelables)</option><option value="cancelled">Résiliés (fin de période)</option><option value="expired">Échus</option></select>
          </div>
          {subs === null ? <SkeletonTable /> : subs.length === 0 ? <Empty icon="fa-crown">Aucun abonné payant pour le moment.</Empty> : (
            <Table head={['Abonné', 'Offre', 'Début', 'Expire le', 'Statut', '']}>
              {subs.map((s) => { const expired = new Date(s.expires_at) < new Date(); return (
                <tr key={s.id} className="hover:bg-vert-pale/60">
                  <td className="px-3 py-3"><span className="font-semibold">{s.user?.first_name} {s.user?.last_name}</span> <Pill tone={s.user?.role === 'client' ? 'neutral' : 'bordeaux'}>{s.user?.role}</Pill></td>
                  <td className="px-3 py-3">{s.plan ? s.plan.replace('client_', '') : <span className="text-navy/35">—</span>}</td>
                  <td className="px-3 py-3 text-xs">{fdate(s.started_at)}</td>
                  <td className="px-3 py-3 text-xs">{fdate(s.expires_at)}</td>
                  <td className="px-3 py-3">{s.status !== 'active' ? <Pill tone="red">{s.status}</Pill> : expired ? <Pill tone="amber">Échu</Pill> : s.cancelled_at ? <Pill tone="amber">Résilié</Pill> : <Pill tone="green">Actif</Pill>}</td>
                  <td className="px-3 py-3 text-right"><button onClick={() => revoke(s)} className="text-xs font-bold text-red-600 hover:underline">Résilier</button></td>
                </tr>
              ); })}
            </Table>
          )}
          <Pagination page={subMeta.page} last={subMeta.last} onChange={loadSubs} />
        </>)}
      </Section>

      <Modal open={!!grant} onClose={() => setGrant(null)} title="Attribuer une formule" subtitle="Geste commercial ou paiement reçu hors ligne : le technicien est notifié et une facture est créée.">
        {grant && (
          <form onSubmit={submitGrant} className="space-y-4">
            <Field label="Compte *">
              {grant.user ? <div className="flex items-center justify-between bg-vert-soft rounded-xl px-4 py-3"><span className="font-semibold">{grant.user.first_name} {grant.user.last_name}</span><button type="button" onClick={() => setGrant({ ...grant, user: null, term: '' })} className="text-xs font-bold text-bordeaux">Changer</button></div> : (
                <div className="relative"><input className="input-field" placeholder="Rechercher un client ou un technicien…" value={grant.term} onChange={(e) => searchArtisan(e.target.value)} />
                  {artisans.length > 0 && <div className="absolute z-10 mt-1 w-full bg-white rounded-xl shadow-elevated overflow-hidden">{artisans.map((a) => <button type="button" key={a.id} onClick={() => { setGrant({ ...grant, user: a, plan: (plans.find((p) => p.price > 0 && p.audience === a.role) || {}).code || '' }); setArtisans([]); }} className="w-full text-left px-4 py-2.5 hover:bg-vert-pale text-sm"><strong>{a.first_name} {a.last_name}</strong> <span className="text-navy/40">· {a.role === 'client' ? 'client' : 'technicien'} · {a.city || a.email}</span></button>)}</div>}
                </div>)}
            </Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Formule *" hint={grant.user ? `Offres ${grant.user.role === 'client' ? 'clients' : 'techniciens'} uniquement` : 'Choisissez d\'abord le compte'}><select className="input-field" value={grant.plan} onChange={(e) => setGrant({ ...grant, plan: e.target.value })}>{plans.filter((p) => p.price > 0 && (!grant.user || p.audience === grant.user.role)).map((p) => <option key={p.code} value={p.code}>{p.name} · {p.audience === 'client' ? 'client' : 'technicien'} ({fcfa(p.price)})</option>)}</select></Field>
              <Field label="Durée (jours)" hint="Vide = durée de l'offre"><input type="number" min="1" className="input-field" value={grant.days} onChange={(e) => setGrant({ ...grant, days: e.target.value })} /></Field>
              <Field label="Montant encaissé (FCFA)" hint="0 = offert"><input type="number" min="0" className="input-field" value={grant.amount} onChange={(e) => setGrant({ ...grant, amount: e.target.value })} /></Field>
              <Field label="Note interne"><input className="input-field" maxLength={200} placeholder="Ex : paiement Wave" value={grant.note} onChange={(e) => setGrant({ ...grant, note: e.target.value })} /></Field>
            </div>
            <button disabled={busy} className="btn-primary w-full !py-3.5">{busy ? 'Attribution…' : 'Attribuer la formule'}</button>
          </form>
        )}
      </Modal>
    </div>
  );
}
