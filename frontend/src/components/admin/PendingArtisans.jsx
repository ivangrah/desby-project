import React, { useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SkeletonList } from '../ui/Skeleton';
import { Empty, Pill, Section } from './ui';

// État d'identité du candidat : l'admin en tient compte avant de statuer sur l'éligibilité
const KYC_BADGES = {
  approved: ['Identité vérifiée', 'green'],
  pending: ['Identité en attente', 'amber'],
  rejected: ['Identité refusée', 'red'],
  none: ['Identité non soumise', 'neutral'],
};

const kycBadge = (status) => KYC_BADGES[status] || KYC_BADGES.none;

export default function PendingArtisans() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(null);

  const load = () => api.get('/admin/artisans/pending').then((r) => setItems(r.data.artisans)).catch(() => setItems([]));
  useEffect(() => { load(); }, []);

  const decide = async (id, action) => {
    setBusy(id);
    try {
      await api.post(`/admin/artisans/${id}/${action}`);
      toast(action === 'approve' ? "Le technicien est maintenant visible des clients." : 'Dossier refusé.');
      setItems((l) => l.filter((a) => a.id !== id));
    } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(null); }
  };

  return (
    <Section title="Dossiers de techniciens à valider" subtitle="Examinez le profil avant de l'approuver : il sera alors visible de tous les clients.">
      {items === null ? <SkeletonList count={2} /> : items.length === 0 ? <Empty icon="fa-circle-check">Aucun dossier en attente. Tout est à jour !</Empty> : (
        <div className="space-y-4 stagger">
          {items.map((a) => (
            <div key={a.id} className="rounded-2xl border border-navy/10 p-5 flex flex-col lg:flex-row gap-5 justify-between">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-3"><span className="font-heading font-bold text-lg">{a.user.first_name} {a.user.last_name}</span><Pill tone="amber">En attente</Pill><Pill tone={kycBadge(a.user.kyc_status)[1]}>{kycBadge(a.user.kyc_status)[0]}</Pill></div>
                <p className="text-sm text-navy/60"><i className="fa-solid fa-envelope w-5"></i>{a.user.email} · <i className="fa-solid fa-phone w-5"></i>{a.user.phone}</p>
                <p className="text-sm"><i className="fa-solid fa-location-dot text-bordeaux w-5"></i>{a.user.city || 'Ville non précisée'} · {a.experience_years} an(s) d'expérience</p>
                <div className="flex flex-wrap gap-1.5">{(a.categories || []).map((c) => <Pill key={c.id} tone="green">{c.name}</Pill>)}{!a.categories?.length && <span className="text-xs text-red-500">Aucun métier choisi</span>}</div>
                <p className="text-sm text-navy/60 leading-relaxed line-clamp-3">{a.bio || 'Aucune biographie fournie.'}</p>
              </div>
              <div className="flex lg:flex-col gap-2 shrink-0">
                <button disabled={busy === a.id} onClick={() => decide(a.id, 'approve')} className="btn-primary !py-2.5 text-sm"><i className="fa-solid fa-check"></i> Approuver</button>
                <button disabled={busy === a.id} onClick={() => decide(a.id, 'reject')} className="btn-outline !py-2.5 text-sm !border-red-300 !text-red-600 hover:!bg-red-600 hover:!text-white"><i className="fa-solid fa-xmark"></i> Refuser</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}
