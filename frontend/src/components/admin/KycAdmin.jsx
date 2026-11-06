import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { safeUrl } from '../../utils/safeUrl';

const DOC_LABELS = {
  cni: 'Carte Nationale d\'Identité',
  passport: 'Passeport',
  permis: 'Permis de conduire',
  attestation: 'Attestation d\'identité',
};

const STATUS_BADGE = {
  pending: ['En attente', 'bg-sun-soft text-navy'],
  approved: ['Approuvé', 'bg-vert-soft text-vert'],
  rejected: ['Refusé', 'bg-red-50 text-red-600'],
};

const FILTERS = [
  ['pending', 'En attente'],
  ['approved', 'Approuvés'],
  ['rejected', 'Refusés'],
  ['all', 'Tous'],
];

export default function KycAdmin() {
  const toast = useToast();
  const [docs, setDocs] = useState(null);
  const [filter, setFilter] = useState('pending');
  const [selected, setSelected] = useState(null);
  const [action, setAction] = useState(null); // 'approve' | 'reject'
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setDocs(null);
    try {
      const r = await api.get('/admin/kyc/pending', { params: { status: filter } });
      setDocs(r.data.data || r.data.documents || []);
    } catch { setDocs([]); }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const review = async () => {
    if (action === 'reject' && !reason.trim()) return toast('Indiquez le motif du refus.', 'error');
    setBusy(true);
    try {
      await api.post(`/admin/kyc/${selected.id}/review`, {
        action,
        rejection_reason: action === 'reject' ? reason : undefined,
      });
      toast(action === 'approve' ? 'Identité approuvée : l\'utilisateur est éligible.' : 'Dossier refusé.');
      setSelected(null); setAction(null); setReason('');
      load();
    } catch (err) { toast(errorMessage(err, 'Action impossible.'), 'error'); }
    finally { setBusy(false); }
  };

  if (docs === null) return <div className="text-center py-12 text-navy/40"><i className="fa-solid fa-spinner animate-spin mr-2"></i>Chargement des KYC…</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-heading text-xl font-bold"><i className="fa-solid fa-id-card text-bordeaux mr-2"></i>Vérifications d'identité</h3>
          <p className="text-sm text-navy/50 mt-1">Vous décidez de l'éligibilité de chaque utilisateur : approuver débloque la messagerie et les réservations.</p>
        </div>
        <span className="text-sm font-bold text-navy/50">{docs.length} dossier{docs.length > 1 ? 's' : ''}</span>
      </div>

      {/* Filtres par statut */}
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300
              ${filter === key ? 'bg-navy text-white shadow-card' : 'bg-navy/5 text-navy/55 hover:bg-navy/10'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {docs.length === 0 ? (
        <div className="card text-center py-16 text-navy/40">
          <i className={`fa-solid ${filter === 'pending' ? 'fa-circle-check text-4xl text-vert' : 'fa-inbox text-4xl'} mb-3 block`}></i>
          <p className="font-semibold">{filter === 'pending' ? 'Aucune vérification en attente' : 'Aucun dossier dans cette catégorie'}</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {docs.map((doc) => {
            const [label, cls] = STATUS_BADGE[doc.status] || STATUS_BADGE.pending;
            return (
            <div key={doc.id} className="card !p-5 flex items-center gap-4 hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => { setSelected(doc); setAction(null); setReason(''); }}>
              {/* Avatar */}
              {doc.user?.avatar ? (
                <img src={doc.user.avatar} alt="" className="h-12 w-12 rounded-xl object-cover shrink-0" />
              ) : (
                <div className="h-12 w-12 rounded-xl bg-navy text-white flex items-center justify-center font-bold shrink-0">
                  {doc.user?.first_name?.[0]}{doc.user?.last_name?.[0]}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="font-heading font-bold truncate">{doc.user?.first_name} {doc.user?.last_name}</div>
                <div className="text-xs text-navy/50">{doc.user?.email} · {doc.user?.role}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-semibold">{DOC_LABELS[doc.document_type] || doc.document_type}</div>
                <div className="text-xs text-navy/40">{new Date(doc.created_at).toLocaleDateString('fr-FR')}</div>
              </div>
              <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full ${cls}`}>{label}</span>
              <i className="fa-solid fa-chevron-right text-navy/20"></i>
            </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && setSelected(null)}>
            <motion.div initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24 }} className="bg-white rounded-3xl w-full max-w-2xl shadow-elevated max-h-[90vh] flex flex-col overflow-hidden">
              {/* Header */}
              <div className="px-7 pt-7 pb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-heading text-xl font-bold">Vérification KYC</h3>
                  <p className="text-sm text-navy/50">{selected.user?.first_name} {selected.user?.last_name} · {selected.user?.email}</p>
                </div>
                <button onClick={() => { setSelected(null); setAction(null); setReason(''); }} className="h-10 w-10 rounded-full hover:bg-vert-soft"><i className="fa-solid fa-xmark"></i></button>
              </div>

              <div className="flex-1 overflow-y-auto px-7 pb-6 space-y-5">
                {/* Document info */}
                <div className="bg-vert-pale rounded-xl p-4 flex items-center gap-4">
                  <i className="fa-solid fa-id-card text-2xl text-bordeaux"></i>
                  <div>
                    <div className="font-bold">{DOC_LABELS[selected.document_type]}</div>
                    <div className="text-xs text-navy/50">Soumis le {new Date(selected.created_at).toLocaleString('fr-FR')}</div>
                  </div>
                  <span className={`ml-auto shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_BADGE[selected.status]?.[1] || ''}`}>
                    {STATUS_BADGE[selected.status]?.[0] || selected.status}
                  </span>
                </div>

                {/* Décision déjà prise : lecture seule */}
                {selected.status !== 'pending' && (
                  <div className={`rounded-xl p-4 ${selected.status === 'approved' ? 'bg-vert-soft' : 'bg-red-50'}`}>
                    <p className="font-bold text-sm">
                      <i className={`fa-solid ${selected.status === 'approved' ? 'fa-circle-check text-vert' : 'fa-circle-xmark text-red-500'} mr-2`}></i>
                      Décidé par {selected.reviewer ? `${selected.reviewer.first_name} ${selected.reviewer.last_name}` : 'un administrateur'}
                      {selected.reviewed_at && ` le ${new Date(selected.reviewed_at).toLocaleString('fr-FR')}`}
                    </p>
                    {selected.rejection_reason && <p className="text-sm text-navy/70 mt-2">Motif du refus : {selected.rejection_reason}</p>}
                  </div>
                )}

                {/* Document images */}
                <div className="grid sm:grid-cols-2 gap-4">
                  {selected.front_url && (
                    <div>
                      <p className="text-xs font-bold text-navy/50 mb-2">Recto</p>
                      <a href={safeUrl(selected.front_url)} target="_blank" rel="noopener noreferrer">
                        <img src={safeUrl(selected.front_url)} alt="Recto" className="w-full rounded-xl shadow-card object-cover max-h-64 hover:scale-[1.02] transition-transform" />
                      </a>
                    </div>
                  )}
                  {selected.back_url && (
                    <div>
                      <p className="text-xs font-bold text-navy/50 mb-2">Verso</p>
                      <a href={safeUrl(selected.back_url)} target="_blank" rel="noopener noreferrer">
                        <img src={safeUrl(selected.back_url)} alt="Verso" className="w-full rounded-xl shadow-card object-cover max-h-64 hover:scale-[1.02] transition-transform" />
                      </a>
                    </div>
                  )}
                  {selected.selfie_url && (
                    <div className="sm:col-span-2">
                      <p className="text-xs font-bold text-navy/50 mb-2">Selfie avec document</p>
                      <a href={safeUrl(selected.selfie_url)} target="_blank" rel="noopener noreferrer">
                        <img src={safeUrl(selected.selfie_url)} alt="Selfie" className="w-full max-w-sm rounded-xl shadow-card object-cover max-h-64 hover:scale-[1.02] transition-transform" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Action area (uniquement pour les dossiers en attente) */}
                {selected.status !== 'pending' ? null : !action ? (
                  <div className="flex gap-3 pt-2">
                    <button onClick={() => setAction('approve')} className="btn-primary flex-1 !py-3">
                      <i className="fa-solid fa-circle-check mr-2"></i>Approuver
                    </button>
                    <button onClick={() => setAction('reject')} className="btn-outline flex-1 !py-3 !border-red-300 !text-red-600 hover:!bg-red-600 hover:!text-white">
                      <i className="fa-solid fa-xmark mr-2"></i>Refuser
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 pt-2">
                    <div className={`rounded-xl p-4 ${action === 'approve' ? 'bg-vert-soft' : 'bg-red-50'}`}>
                      <p className="font-bold text-sm">
                        {action === 'approve' ? (
                          <><i className="fa-solid fa-circle-check text-vert mr-2"></i>Confirmer l'approbation</>
                        ) : (
                          <><i className="fa-solid fa-triangle-exclamation text-red-500 mr-2"></i>Confirmer le refus</>
                        )}
                      </p>
                      {action === 'reject' && (
                        <textarea
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Motif du refus (obligatoire)…"
                          rows={3}
                          className="input-field mt-3 !text-sm"
                        />
                      )}
                    </div>
                    <div className="flex gap-3">
                      <button onClick={() => { setAction(null); setReason(''); }} className="btn-ghost flex-1 !py-3">Annuler</button>
                      <button onClick={review} disabled={busy} className={`flex-1 !py-3 ${action === 'approve' ? 'btn-primary' : 'bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors'}`}>
                        {busy ? <i className="fa-solid fa-spinner animate-spin"></i> : action === 'approve' ? 'Approuver' : 'Refuser'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
