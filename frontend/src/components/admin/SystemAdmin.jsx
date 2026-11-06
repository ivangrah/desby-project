import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useStatus } from '../../context/StatusContext';
import { SkeletonTable } from '../ui/Skeleton';
import { Section, Table, Pagination, Pill, Empty, Modal, Field, fdatetime } from './ui';

const LABELS = {
  'maintenance.on': ['Plateforme arrêtée', 'red', 'fa-power-off'], 'maintenance.off': ['Plateforme remise en service', 'green', 'fa-play'],
  'user.create': ['Compte créé', 'neutral', 'fa-user-plus'], 'user.update': ['Compte modifié', 'neutral', 'fa-pen'], 'user.suspend': ['Compte suspendu', 'red', 'fa-ban'], 'user.unsuspend': ['Compte réactivé', 'green', 'fa-rotate-left'],
  'user.reset_password': ['Mot de passe réinitialisé', 'amber', 'fa-key'], 'user.delete': ['Compte supprimé', 'red', 'fa-trash'], 'user.role': ['Rôle modifié', 'amber', 'fa-user-shield'],
  'plan.create': ['Offre créée', 'neutral', 'fa-crown'], 'plan.update': ['Offre modifiée', 'neutral', 'fa-crown'], 'plan.delete': ['Offre supprimée', 'red', 'fa-crown'],
  'subscription.grant': ['Formule attribuée', 'green', 'fa-gift'], 'subscription.revoke': ['Abonnement résilié', 'amber', 'fa-ban'], 'transaction.refund': ['Remboursement', 'amber', 'fa-rotate-left'],
  'announcement.send': ['Message envoyé', 'neutral', 'fa-bullhorn'], 'announcement.retract': ['Bandeau retiré', 'neutral', 'fa-bullhorn'], 'booking.cancel': ['Réservation annulée', 'amber', 'fa-calendar-xmark'], 'report.export': ['Rapport exporté', 'neutral', 'fa-file-pdf'],
};

export default function SystemAdmin() {
  const toast = useToast();
  const { maintenance, refresh } = useStatus();
  const [form, setForm] = useState({ message: maintenance.message || '', eta: maintenance.eta || '' });
  const [confirm, setConfirm] = useState(false);
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [logs, setLogs] = useState(null);
  const [meta, setMeta] = useState({ page: 1, last: 1 });
  const [filter, setFilter] = useState('');

  useEffect(() => { api.get('/admin/maintenance').then((r) => setForm({ message: r.data.maintenance.message, eta: r.data.maintenance.eta })).catch(() => {}); }, []);

  const loadLogs = useCallback(async (page = 1) => {
    try {
      const r = await api.get('/admin/audit-logs', { params: { action: filter || undefined, page } });
      setLogs(r.data.logs.data); setMeta({ page: r.data.logs.current_page, last: r.data.logs.last_page });
    } catch { setLogs((l) => l || []); }
  }, [filter]);
  useEffect(() => { loadLogs(1); }, [loadLogs]);

  const setMaintenance = async (enabled) => {
    setBusy(true);
    try {
      const r = await api.post('/admin/maintenance', { enabled, message: form.message, eta: form.eta, notify });
      toast(r.data.message, enabled ? 'info' : 'success');
      setConfirm(false); await refresh(); loadLogs(1);
    } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  };

  const on = maintenance.enabled;

  return (
    <div className="space-y-6">
      {/* Arrêt d'urgence */}
      <div className={`card !p-0 overflow-hidden border-2 transition-colors ${on ? '!border-red-400' : '!border-transparent'}`}>
        <div className={`px-6 py-5 flex flex-wrap items-center gap-4 ${on ? 'bg-red-600 text-white' : 'bg-vert-soft'}`}>
          <motion.span animate={on ? { scale: [1, 1.15, 1] } : { scale: 1 }} transition={{ repeat: on ? Infinity : 0, duration: 1.6 }} className={`h-14 w-14 rounded-2xl flex items-center justify-center text-2xl ${on ? 'bg-white text-red-600' : 'bg-white text-vert'}`}><i className="fa-solid fa-power-off"></i></motion.span>
          <div className="flex-1 min-w-[200px]">
            <div className="text-xs font-bold uppercase tracking-widest opacity-70">État de la plateforme</div>
            <div className="font-heading text-2xl font-extrabold">{on ? 'ARRÊTÉE — mode maintenance' : 'En service'}</div>
            <div className="text-sm opacity-80">{on ? "Les utilisateurs voient la page de maintenance. Seuls les administrateurs peuvent se connecter." : 'Tous les utilisateurs peuvent utiliser Desby normalement.'}</div>
          </div>
          {on ? <button disabled={busy} onClick={() => setMaintenance(false)} className="btn-outline !bg-white !border-white !text-red-600 hover:!bg-navy hover:!text-white hover:!border-navy"><i className="fa-solid fa-play"></i> Remettre en service</button>
            : <button onClick={() => setConfirm(true)} className="btn-primary !bg-red-600 hover:!bg-red-700"><i className="fa-solid fa-power-off"></i> Arrêter la plateforme</button>}
        </div>
        <div className="p-6 grid sm:grid-cols-3 gap-4">
          <Field label="Message affiché aux utilisateurs" className="sm:col-span-2"><textarea rows={2} maxLength={500} className="input-field" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></Field>
          <Field label="Retour estimé" hint="Ex : 30 minutes, 18h00"><input className="input-field" maxLength={120} value={form.eta} onChange={(e) => setForm({ ...form, eta: e.target.value })} /></Field>
          <label className="sm:col-span-3 flex items-start gap-3 text-sm text-navy cursor-pointer">
            <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-vert-line text-bordeaux focus:ring-bordeaux" />
            <span><strong>Prévenir tous les utilisateurs</strong> par email et par notification à l'arrêt, puis à la remise en service.<span className="block text-navy/50">Le message et le retour estimé ci-dessus sont inclus dans l'email.</span></span>
          </label>
          {on && <div className="sm:col-span-3"><button disabled={busy} onClick={() => setMaintenance(true)} className="btn-outline !py-2 text-sm">Mettre à jour le message</button></div>}
        </div>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Arrêter toute la plateforme ?" subtitle="À utiliser en cas de panne, d'incident de sécurité ou de mise à jour importante.">
        <div className="space-y-4">
          <ul className="text-sm text-navy/70 space-y-2">
            <li><i className="fa-solid fa-circle-xmark text-red-500 w-5"></i>Clients et techniciens seront bloqués immédiatement.</li>
            <li><i className="fa-solid fa-envelope text-bordeaux w-5"></i>{notify ? 'Tous les utilisateurs recevront un email et une notification.' : "Aucun message ne sera envoyé (case décochée)."}</li>
            <li><i className="fa-solid fa-circle-check text-vert w-5"></i>Vous restez connecté et gardez tous vos accès.</li>
            <li><i className="fa-solid fa-circle-check text-vert w-5"></i>Les paiements en cours (Genius Pay) continuent d'être enregistrés.</li>
          </ul>
          <div className="flex gap-3"><button onClick={() => setConfirm(false)} className="btn-outline flex-1">Annuler</button><button disabled={busy} onClick={() => setMaintenance(true)} className="flex-1 py-3 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors">{busy ? 'Arrêt…' : 'Oui, arrêter'}</button></div>
        </div>
      </Modal>

      {/* Journal d'audit */}
      <Section title="Journal d'audit" subtitle="Toutes les actions d'administration sont enregistrées." actions={
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input-field !py-2 !w-auto text-sm"><option value="">Toutes les actions</option><option value="user.">Comptes</option><option value="plan.">Offres</option><option value="subscription.">Abonnements</option><option value="maintenance">Maintenance</option><option value="announcement">Messages</option><option value="report">Rapports</option></select>}>
        {logs === null ? <SkeletonTable /> : logs.length === 0 ? <Empty icon="fa-clipboard-list">Aucune action enregistrée.</Empty> : (
          <Table head={['Date', 'Administrateur', 'Action', 'Détails']}>
            {logs.map((l) => { const [label, tone, icon] = LABELS[l.action] || [l.action, 'neutral', 'fa-circle']; return (
              <tr key={l.id} className="hover:bg-vert-pale/60">
                <td className="px-3 py-3 text-xs whitespace-nowrap">{fdatetime(l.created_at)}</td>
                <td className="px-3 py-3 font-semibold">{l.admin ? `${l.admin.first_name} ${l.admin.last_name}` : '—'}</td>
                <td className="px-3 py-3"><Pill tone={tone}><i className={`fa-solid ${icon}`}></i> {label}</Pill></td>
                <td className="px-3 py-3 text-xs text-navy/50">{l.target_type ? `${l.target_type} #${l.target_id ?? ''}` : ''}{l.meta ? ` · ${Object.entries(l.meta).filter(([, v]) => v !== null && typeof v !== 'object').map(([k, v]) => `${k}: ${v}`).join(', ')}` : ''}</td>
              </tr>
            ); })}
          </Table>
        )}
        <Pagination page={meta.page} last={meta.last} onChange={loadLogs} />
      </Section>
    </div>
  );
}
