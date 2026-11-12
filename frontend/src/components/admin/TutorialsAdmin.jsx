import React, { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SkeletonList } from '../ui/Skeleton';
import { Section, Pagination, Pill, Empty, fdate } from './ui';

const STATUS = {
  draft: { label: 'En attente', tone: 'warning' },
  published: { label: 'Publié', tone: 'success' },
  rejected: { label: 'Refusé', tone: 'error' },
};

export default function TutorialsAdmin() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState({ page: 1, last: 1 });
  const [counts, setCounts] = useState({ draft: 0, published: 0, rejected: 0 });
  const [filter, setFilter] = useState('draft');
  const [preview, setPreview] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async (page = 1) => {
    try {
      const res = await api.get('/admin/tutorials', { params: { status: filter || undefined, page } });
      setRows(res.data.tutorials || []);
      setMeta({ page: res.data.pagination?.current_page || 1, last: res.data.pagination?.last_page || 1 });
      if (res.data.counts) setCounts(res.data.counts);
    } catch (e) {
      setRows((x) => x || []);
      toast(errorMessage(e, 'Chargement impossible.'), 'error');
    }
  }, [filter, toast]);

  useEffect(() => { setRows(null); load(1); }, [load]);

  const approve = async (id) => {
    setBusyId(id);
    try {
      await api.post(`/admin/tutorials/${id}/approve`);
      toast('Tutoriel publié.', 'success');
      setPreview(null);
      load(meta.page);
    } catch (e) { toast(errorMessage(e, 'Publication impossible.'), 'error'); }
    finally { setBusyId(null); }
  };

  const reject = async (id) => {
    setBusyId(id);
    try {
      await api.post(`/admin/tutorials/${id}/reject`, { reason: reason.trim() || undefined });
      toast('Tutoriel refusé.', 'success');
      setRejecting(null); setReason(''); setPreview(null);
      load(meta.page);
    } catch (e) { toast(errorMessage(e, 'Refus impossible.'), 'error'); }
    finally { setBusyId(null); }
  };

  return (
    <Section
      title="Tutoriels vidéo"
      subtitle="Validez les tutoriels soumis par les artisans avant publication."
      actions={
        <div className="flex gap-1 p-1 bg-vert-pale rounded-full flex-wrap">
          {[
            ['draft', `En attente (${counts.draft})`],
            ['published', `Publiés (${counts.published})`],
            ['rejected', `Refusés (${counts.rejected})`],
            ['', 'Tous'],
          ].map(([v, l]) => (
            <button key={v || 'all'} onClick={() => setFilter(v)} className={`px-3 py-1.5 rounded-full text-xs font-bold ${filter === v ? 'bg-navy text-white' : 'text-navy/50'}`}>{l}</button>
          ))}
        </div>
      }
    >
      {rows === null ? <SkeletonList count={4} /> : rows.length === 0 ? <Empty icon="fa-clapperboard">Aucun tutoriel dans cette catégorie.</Empty> : (
        <div className="space-y-4">
          {rows.map((t) => (
            <div key={t.id} className={`rounded-2xl border p-4 sm:p-5 ${t.status === 'draft' ? 'border-sun bg-sun-soft/30' : 'border-navy/10'}`}>
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="w-full lg:w-64 shrink-0">
                  {t.thumbnail ? <img src={t.thumbnail} alt="" className="w-full h-36 object-cover rounded-xl border border-navy/10 bg-navy/5" /> : <div className="w-full h-36 rounded-xl bg-navy/5 flex items-center justify-center text-navy/30"><i className="fa-solid fa-video text-3xl"></i></div>}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading font-extrabold text-lg text-navy">{t.title}</h3>
                    <Pill tone={STATUS[t.status]?.tone}>{STATUS[t.status]?.label || t.status}</Pill>
                    {t.category?.name && <span className="text-[11px] font-bold uppercase tracking-wide text-navy/45">{t.category.name}</span>}
                  </div>
                  <p className="text-sm text-navy/70 whitespace-pre-line line-clamp-3">{t.description}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-navy/55">
                    <span><i className="fa-solid fa-user mr-1"></i>{t.author ? `${t.author.first_name || ''} ${t.author.last_name || ''}`.trim() : '—'} {t.author?.email ? `· ${t.author.email}` : ''}</span>
                    <span><i className="fa-solid fa-tag mr-1"></i>{Number(t.price || 0).toLocaleString('fr-FR')} FCFA</span>
                    <span><i className="fa-solid fa-cart-shopping mr-1"></i>{t.purchase_count || 0} vente(s)</span>
                    <span><i className="fa-regular fa-clock mr-1"></i>{fdate(t.created_at)}</span>
                  </div>
                  {t.status === 'rejected' && t.rejection_reason && <p className="text-xs text-red-600"><i className="fa-solid fa-circle-exclamation mr-1"></i>Motif : {t.rejection_reason}</p>}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {t.video_url && <button onClick={() => setPreview(preview === t.id ? null : t.id)} className="h-9 px-4 rounded-xl border border-navy/15 text-sm font-semibold hover:bg-vert-soft"><i className={`fa-solid ${preview === t.id ? 'fa-eye-slash' : 'fa-play'} mr-1.5`}></i>{preview === t.id ? 'Masquer' : 'Voir la vidéo'}</button>}
                    {t.status !== 'published' && <button disabled={busyId === t.id} onClick={() => approve(t.id)} className="h-9 px-4 rounded-xl bg-vert text-white text-sm font-bold hover:bg-vert/90 disabled:opacity-50"><i className="fa-solid fa-check mr-1.5"></i>Publier</button>}
                    {t.status !== 'rejected' && <button disabled={busyId === t.id} onClick={() => { setRejecting(rejecting === t.id ? null : t.id); setReason(t.rejection_reason || ''); }} className="h-9 px-4 rounded-xl bg-red-50 text-red-600 text-sm font-bold hover:bg-red-100 disabled:opacity-50"><i className="fa-solid fa-xmark mr-1.5"></i>Refuser</button>}
                  </div>
                  {rejecting === t.id && (
                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motif du refus (visible par l'artisan)" className="input-field !py-2 text-sm flex-1" />
                      <button disabled={busyId === t.id} onClick={() => reject(t.id)} className="h-10 px-4 rounded-xl bg-red-600 text-white text-sm font-bold hover:bg-red-700 disabled:opacity-50">Confirmer le refus</button>
                    </div>
                  )}
                </div>
              </div>
              {preview === t.id && t.video_url && (
                <div className="mt-4 rounded-xl overflow-hidden border border-navy/10 bg-black">
                  <video src={t.video_url} controls className="w-full max-h-[480px]" preload="metadata" />
                </div>
              )}
            </div>
          ))}
          <Pagination page={meta.page} last={meta.last} onChange={load} />
        </div>
      )}
    </Section>
  );
}
