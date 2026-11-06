import React, { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../ui/Badge';
import { SkeletonTable } from '../ui/Skeleton';
import { Section, Table, Pagination, Empty, Modal, Field, fdatetime, fcfa } from './ui';

export default function BookingsAdmin() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState({ page: 1, last: 1, total: 0 });
  const [status, setStatus] = useState('');
  const [target, setTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (page = 1) => {
    try {
      const res = await api.get('/admin/bookings', { params: { status: status || undefined, page } });
      const b = res.data.bookings;
      setRows(b.data); setMeta({ page: b.current_page, last: b.last_page, total: b.total });
    } catch { setRows((r) => r || []); }
  }, [status]);

  useEffect(() => { load(1); }, [load]);

  const cancel = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/admin/bookings/${target.id}/cancel`, { reason });
      toast('Réservation annulée. Les deux parties sont prévenues.');
      setTarget(null); setReason(''); load(meta.page);
    } catch (err) { toast(errorMessage(err), 'error'); } finally { setBusy(false); }
  };

  return (
    <Section title="Réservations" subtitle={`${meta.total} réservation${meta.total > 1 ? 's' : ''}`} actions={
      <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field !py-2.5 !w-auto">
        <option value="">Tous les statuts</option><option value="en_attente">En attente</option><option value="confirmee">Confirmée</option><option value="en_cours">En cours</option><option value="terminee">Terminée</option><option value="annulee">Annulée</option>
      </select>}>
      {rows === null ? <SkeletonTable /> : rows.length === 0 ? <Empty icon="fa-calendar">Aucune réservation.</Empty> : (
        <Table head={['#', 'Client', 'Technicien', 'Métier', 'Date prévue', 'Prix', 'Statut', '']}>
          {rows.map((b) => (
            <tr key={b.id} className="hover:bg-vert-pale/60">
              <td className="px-3 py-3 font-bold text-navy/40">#{b.id}</td>
              <td className="px-3 py-3 font-semibold">{b.client.first_name} {b.client.last_name}</td>
              <td className="px-3 py-3 font-semibold">{b.artisan.first_name} {b.artisan.last_name}</td>
              <td className="px-3 py-3 text-navy/60">{b.category?.name || '—'}</td>
              <td className="px-3 py-3 text-xs">{fdatetime(b.scheduled_at)}</td>
              <td className="px-3 py-3 text-xs font-semibold">{b.final_price || b.estimated_price ? fcfa(b.final_price || b.estimated_price) : '—'}</td>
              <td className="px-3 py-3"><StatusBadge status={b.status} /></td>
              <td className="px-3 py-3 text-right">{!['terminee', 'annulee'].includes(b.status) && <button onClick={() => { setTarget(b); setReason(''); }} className="text-xs font-bold text-red-600 hover:underline">Annuler</button>}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination page={meta.page} last={meta.last} onChange={load} />

      <Modal open={!!target} onClose={() => setTarget(null)} title={`Annuler la réservation #${target?.id}`} subtitle="Le client et le technicien seront notifiés.">
        <form onSubmit={cancel} className="space-y-4">
          <Field label="Motif *"><textarea required rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="input-field" placeholder="Ex : litige, suspicion de fraude…" /></Field>
          <button disabled={busy} className="w-full py-3.5 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors">{busy ? 'Annulation…' : "Annuler la réservation"}</button>
        </form>
      </Modal>
    </Section>
  );
}
