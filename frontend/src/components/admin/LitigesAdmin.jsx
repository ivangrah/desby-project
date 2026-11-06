import React, { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SkeletonTable } from '../ui/Skeleton';
import { Section, Table, Empty, Modal, Field, fdatetime, fcfa, Pill } from './ui';

const ESCROW_LABEL = {
  none: 'Non réglé',
  held: 'Fonds bloqués',
  released: 'Fonds libérés',
  disputed: 'Litige ouvert',
  refunded: 'Remboursé',
  reprise: 'Reprise planifiée',
};

const ESCROW_TONE = {
  disputed: 'red',
  refunded: 'bordeaux',
  reprise: 'amber',
  released: 'green',
  held: 'amber',
  none: 'neutral',
};

export default function LitigesAdmin() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [artisans, setArtisans] = useState([]);
  const [target, setTarget] = useState(null);
  const [action, setAction] = useState('refund');
  const [newArtisanId, setNewArtisanId] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/admin/bookings', { params: { escrow_status: 'disputed' } });
      setRows(res.data.bookings.data);
    } catch {
      setRows((r) => r || []);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    api.get('/artisans', { params: { per_page: 50 } })
      .then((r) => setArtisans(r.data.artisans?.data || []))
      .catch(() => setArtisans([]));
  }, []);

  const openResolve = (booking, kind) => {
    setTarget(booking);
    setAction(kind);
    setNewArtisanId('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (action === 'reprise' && !newArtisanId) return toast('Sélectionnez un technicien pour la reprise.', 'error');
    setBusy(true);
    try {
      const payload = action === 'refund'
        ? { action: 'refund' }
        : { action: 'reprise', new_artisan_id: Number(newArtisanId) };
      const res = await api.post(`/bookings/${target.id}/resolve`, payload);
      toast(res.data.message || 'Litige résolu.');
      setTarget(null);
      load();
    } catch (err) {
      toast(errorMessage(err, 'Résolution impossible.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section
      title="Garantie Satisfait ou Refait"
      subtitle="Les interventions contestées par le client restent bloquées en escrow jusqu'à la décision de la plateforme."
      actions={<Pill tone={rows?.length ? 'red' : 'green'}>{rows?.length || 0} litige{(rows?.length || 0) > 1 ? 's' : ''} en attente</Pill>}
    >
      {rows === null ? <SkeletonTable /> : rows.length === 0 ? (
        <Empty icon="fa-handshake">Aucun litige en cours. Tout va bien.</Empty>
      ) : (
        <Table head={['#', 'Client', 'Technicien', 'Métier', 'Montant', 'Signalé le', 'Escrow', '']}>
          {rows.map((b) => (
            <tr key={b.id} className="hover:bg-vert-pale/60">
              <td className="px-3 py-3 font-bold text-navy/40">#{b.id}</td>
              <td className="px-3 py-3 font-semibold">{b.client?.first_name} {b.client?.last_name}</td>
              <td className="px-3 py-3 font-semibold">{b.artisan?.first_name} {b.artisan?.last_name}</td>
              <td className="px-3 py-3 text-navy/60">{b.category?.name || '—'}</td>
              <td className="px-3 py-3 text-xs font-semibold">{b.final_price || b.estimated_price ? fcfa(b.final_price || b.estimated_price) : '—'}</td>
              <td className="px-3 py-3 text-xs">{fdatetime(b.updated_at)}</td>
              <td className="px-3 py-3"><Pill tone={ESCROW_TONE[b.escrow_status] || 'neutral'}>{ESCROW_LABEL[b.escrow_status] || b.escrow_status}</Pill></td>
              <td className="px-3 py-3 text-right whitespace-nowrap">
                <button onClick={() => openResolve(b, 'reprise')} className="text-xs font-bold text-bordeaux hover:underline mr-3">Reprise</button>
                <button onClick={() => openResolve(b, 'refund')} className="text-xs font-bold text-red-600 hover:underline">Rembourser</button>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Modal
        open={!!target}
        onClose={() => setTarget(null)}
        title={action === 'refund' ? `Rembourser la réservation #${target?.id}` : `Planifier une reprise — #${target?.id}`}
        subtitle={action === 'refund'
          ? 'Le client sera remboursé et les deux parties notifiées.'
          : 'Un autre technicien reprend l’intervention à la charge de la plateforme.'}
      >
        <div className="rounded-xl bg-vert-pale p-4 mb-5 text-sm">
          <div className="font-semibold">{target?.category?.name || 'Intervention'} — {target?.client?.first_name} {target?.client?.last_name}</div>
          <div className="text-navy/60 mt-1 line-clamp-2">{target?.description}</div>
          <div className="text-xs text-navy/45 mt-2">Montant : {target?.final_price || target?.estimated_price ? fcfa(target.final_price || target.estimated_price) : '—'}</div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {action === 'reprise' && (
            <Field label="Technicien de reprise" hint="Seuls les techniciens approuvés sont listés.">
              <select value={newArtisanId} onChange={(e) => setNewArtisanId(e.target.value)} className="input-field" required>
                <option value="">Sélectionner un technicien…</option>
                {artisans.map((a) => (
                  <option key={a.user_id} value={a.user_id}>
                    {a.user?.first_name} {a.user?.last_name}{a.user?.city ? ` — ${a.user.city}` : ''}{a.average_rating ? ` (★ ${Number(a.average_rating).toFixed(1)})` : ''}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <div className="flex gap-3">
            <button type="button" onClick={() => setTarget(null)} className="btn-outline flex-1">Annuler</button>
            <button type="submit" disabled={busy} className={action === 'refund' ? 'btn-primary flex-1 !bg-red-600 hover:!bg-red-700' : 'btn-primary flex-1'}>
              {busy ? 'Traitement…' : action === 'refund' ? 'Confirmer le remboursement' : 'Planifier la reprise'}
            </button>
          </div>
        </form>
      </Modal>
    </Section>
  );
}
