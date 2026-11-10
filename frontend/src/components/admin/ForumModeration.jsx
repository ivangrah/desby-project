import React, { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SkeletonList } from '../ui/Skeleton';
import { Section, Pagination, Pill, Empty, fdate } from './ui';

export default function ForumModeration() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState({ page: 1, last: 1 });
  const [onlyReported, setOnlyReported] = useState(true);

  const load = useCallback(async (page = 1) => {
    try {
      const res = await api.get('/admin/forum-reports', { params: { reported: onlyReported ? 1 : undefined, page } });
      const r = res.data.threads;
      setRows(r.data); setMeta({ page: r.current_page, last: r.last_page });
    } catch { setRows((x) => x || []); }
  }, [onlyReported]);

  useEffect(() => { setRows(null); load(1); }, [load]);

  const act = async (id, action) => {
    try {
      await api.post(`/admin/forum-reports/${id}/moderate`, { action });
      toast(action === 'delete' ? 'Sujet supprimé.' : 'Signalement classé sans suite.');
      load(meta.page);
    } catch (e) { toast(errorMessage(e), 'error'); }
  };

  return (
    <Section title="Forum & modération" subtitle="Les sujets signalés par les techniciens apparaissent en premier." actions={
      <div className="flex gap-1 p-1 bg-vert-pale rounded-full">
        {[[true, 'Signalés'], [false, 'Tous']].map(([v, l]) => <button key={l} onClick={() => setOnlyReported(v)} className={`px-4 py-1.5 rounded-full text-xs font-bold ${onlyReported === v ? 'bg-navy text-white' : 'text-navy/50'}`}>{l}</button>)}
      </div>}>
      {rows === null ? <SkeletonList count={3} /> : rows.length === 0 ? <Empty icon="fa-face-smile">{onlyReported ? 'Aucun sujet signalé.' : 'Aucun sujet.'}</Empty> : (
        <div className="space-y-4">
          {rows.map((t) => (
            <div key={t.id} className={`rounded-2xl border p-5 space-y-3 ${t.is_reported ? 'border-sun bg-sun-soft/40' : 'border-navy/10'}`}>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                {t.category && <span className="text-[10px] font-extrabold uppercase tracking-wide bg-bordeaux-soft text-bordeaux px-2 py-0.5 rounded-full">{t.category.name}</span>}
                <strong>{t.user?.first_name} {t.user?.last_name}</strong>
                <span className="text-xs text-navy/40">{t.user?.role}</span>
                {t.pinned && <i className="fa-solid fa-thumbtack text-sun text-xs" title="Épinglé" />}
                {t.locked && <i className="fa-solid fa-lock text-navy/40 text-xs" title="Verrouillé" />}
                <span className="text-xs text-navy/40 ml-auto">{fdate(t.created_at)}</span>
              </div>
              <p className="font-heading font-bold">{t.title}</p>
              <p className="text-sm text-navy/70 line-clamp-2">{t.body}</p>
              <div className="flex flex-wrap gap-4 text-xs text-navy/45">
                <span><i className="fa-regular fa-comment mr-1"></i>{t.replies_count ?? 0} réponse{(t.replies_count ?? 0) > 1 ? 's' : ''}</span>
                <span><i className="fa-regular fa-heart mr-1"></i>{t.reactions_count ?? 0}</span>
                <span><i className="fa-regular fa-eye mr-1"></i>{t.views ?? 0}</span>
              </div>
              {t.is_reported && <div className="text-sm"><Pill tone="amber"><i className="fa-solid fa-flag"></i> Signalé</Pill> <span className="text-navy/70 ml-1">« {t.report_reason} »</span></div>}
              <div className="flex flex-wrap gap-2 items-center">
                <button onClick={() => act(t.id, 'delete')} className="btn-outline !py-1.5 !px-4 text-xs !border-red-300 !text-red-600 hover:!bg-red-600 hover:!text-white"><i className="fa-solid fa-trash-can"></i> Supprimer le sujet</button>
                {t.is_reported && <button onClick={() => act(t.id, 'dismiss')} className="btn-ghost !py-1.5 !px-4 text-xs">Classer sans suite</button>}
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={meta.page} last={meta.last} onChange={load} />
    </Section>
  );
}
