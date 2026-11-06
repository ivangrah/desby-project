import React, { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SkeletonList } from '../ui/Skeleton';
import { Section, Pagination, Pill, Empty, fdate } from './ui';

export default function ReviewsAdmin() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState({ page: 1, last: 1 });
  const [onlyReported, setOnlyReported] = useState(true);

  const load = useCallback(async (page = 1) => {
    try {
      const res = await api.get('/admin/reviews', { params: { reported: onlyReported ? 1 : undefined, page } });
      const r = res.data.reviews;
      setRows(r.data); setMeta({ page: r.current_page, last: r.last_page });
    } catch { setRows((x) => x || []); }
  }, [onlyReported]);

  useEffect(() => { setRows(null); load(1); }, [load]);

  const act = async (id, action) => {
    try {
      await api.post(`/admin/reviews/${id}/moderate`, { action });
      toast({ hide: 'Avis masqué.', show: 'Avis rétabli.', dismiss: 'Signalement classé sans suite.' }[action]);
      load(meta.page);
    } catch (e) { toast(errorMessage(e), 'error'); }
  };

  return (
    <Section title="Avis & modération" subtitle="Les avis signalés par les techniciens apparaissent en premier." actions={
      <div className="flex gap-1 p-1 bg-vert-pale rounded-full">
        {[[true, 'Signalés'], [false, 'Tous']].map(([v, l]) => <button key={l} onClick={() => setOnlyReported(v)} className={`px-4 py-1.5 rounded-full text-xs font-bold ${onlyReported === v ? 'bg-navy text-white' : 'text-navy/50'}`}>{l}</button>)}
      </div>}>
      {rows === null ? <SkeletonList count={3} /> : rows.length === 0 ? <Empty icon="fa-face-smile">{onlyReported ? 'Aucun avis signalé.' : 'Aucun avis.'}</Empty> : (
        <div className="space-y-4">
          {rows.map((r) => (
            <div key={r.id} className={`rounded-2xl border p-5 space-y-3 ${r.is_reported ? 'border-sun bg-sun-soft/40' : 'border-navy/10'}`}>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <strong>{r.client?.first_name} {r.client?.last_name}</strong><span className="text-navy/40">→</span><strong>{r.artisan?.first_name} {r.artisan?.last_name}</strong>
                <span className="text-sun ml-2">{'★'.repeat(r.rating)}<span className="text-navy/15">{'★'.repeat(5 - r.rating)}</span></span>
                <span className="text-xs text-navy/40 ml-auto">{fdate(r.created_at)}</span>
              </div>
              {r.comment && <p className="text-sm text-navy/75">{r.comment}</p>}
              {r.is_reported && <div className="text-sm"><Pill tone="amber"><i className="fa-solid fa-flag"></i> Signalé</Pill> <span className="text-navy/70 ml-1">« {r.report_reason} »</span></div>}
              <div className="flex flex-wrap gap-2 items-center">
                {r.is_visible ? <button onClick={() => act(r.id, 'hide')} className="btn-outline !py-1.5 !px-4 text-xs !border-red-300 !text-red-600 hover:!bg-red-600 hover:!text-white"><i className="fa-solid fa-eye-slash"></i> Masquer l'avis</button> : <><Pill tone="red">Masqué</Pill><button onClick={() => act(r.id, 'show')} className="btn-outline !py-1.5 !px-4 text-xs">Rétablir</button></>}
                {r.is_reported && <button onClick={() => act(r.id, 'dismiss')} className="btn-ghost !py-1.5 !px-4 text-xs">Classer sans suite</button>}
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={meta.page} last={meta.last} onChange={load} />
    </Section>
  );
}
