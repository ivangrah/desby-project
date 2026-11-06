import React, { useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SkeletonList } from '../ui/Skeleton';
import { Section, Pagination, Pill, Empty, Field, Toggle, fdatetime } from './ui';

const AUDIENCES = [
  ['all', 'Tous les utilisateurs', 'fa-users'],
  ['clients', 'Tous les clients', 'fa-user'],
  ['artisans', 'Tous les techniciens', 'fa-screwdriver-wrench'],
  ['user', 'Une personne', 'fa-user-tag'],
];
const LEVELS = [['info', 'Information', 'bg-navy'], ['success', 'Bonne nouvelle', 'bg-vert'], ['warning', 'Important', 'bg-sun']];
const BLANK = { title: '', body: '', audience: 'all', user: null, level: 'info', is_banner: true, send_email: false, expires_in_hours: 48 };

export default function AnnouncementsAdmin() {
  const toast = useToast();
  const [f, setF] = useState(BLANK);
  const [history, setHistory] = useState(null);
  const [meta, setMeta] = useState({ page: 1, last: 1 });
  const [term, setTerm] = useState('');
  const [found, setFound] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = (page = 1) => api.get('/admin/announcements', { params: { page } }).then((r) => { setHistory(r.data.announcements.data); setMeta({ page: r.data.announcements.current_page, last: r.data.announcements.last_page }); }).catch(() => setHistory([]));
  useEffect(() => { load(1); }, []);

  const search = async (t) => {
    setTerm(t);
    if (t.length < 2) return setFound([]);
    const r = await api.get('/admin/users', { params: { search: t } }).catch(() => null);
    if (r) setFound(r.data.users.data.filter((u) => u.role !== 'admin').slice(0, 5));
  };

  const send = async (e) => {
    e.preventDefault();
    if (f.audience === 'user' && !f.user) return toast('Choisissez le destinataire.', 'error');
    if (f.audience !== 'user' && !window.confirm(`Envoyer ce message à ${AUDIENCES.find((a) => a[0] === f.audience)[1].toLowerCase()} ?`)) return;
    setBusy(true);
    try {
      const r = await api.post('/admin/announcements', {
        title: f.title, body: f.body, audience: f.audience, user_id: f.user?.id, level: f.level,
        is_banner: f.is_banner && f.audience !== 'user' ? true : f.is_banner, send_email: f.send_email, expires_in_hours: f.is_banner ? f.expires_in_hours : undefined,
      });
      toast(r.data.message);
      setF(BLANK); setTerm(''); load(1);
    } catch (err) { toast(errorMessage(err, "L'envoi a échoué."), 'error'); } finally { setBusy(false); }
  };

  const retract = async (a) => { try { await api.delete(`/admin/announcements/${a.id}`); toast('Bandeau retiré.'); load(meta.page); } catch (err) { toast(errorMessage(err), 'error'); } };

  return (
    <div className="grid xl:grid-cols-5 gap-6">
      <Section className="xl:col-span-3" title="Envoyer un message" subtitle="Chaque destinataire reçoit une notification ; vous pouvez aussi afficher un bandeau en haut du site et envoyer un email.">
        <form onSubmit={send} className="space-y-5">
          <div>
            <label className="label-field">Destinataires</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {AUDIENCES.map(([k, l, ic]) => <button type="button" key={k} onClick={() => setF({ ...f, audience: k, user: null })} className={`p-3 rounded-2xl border-2 text-left transition-all active:scale-95 ${f.audience === k ? 'border-bordeaux bg-bordeaux-soft' : 'border-navy/10 hover:border-bordeaux/40'}`}><i className={`fa-solid ${ic} ${f.audience === k ? 'text-bordeaux' : 'text-navy/40'}`}></i><div className="text-xs font-bold mt-1.5">{l}</div></button>)}
            </div>
          </div>

          {f.audience === 'user' && (
            <Field label="Destinataire *">
              {f.user ? <div className="flex items-center justify-between bg-vert-soft rounded-xl px-4 py-3"><span className="font-semibold">{f.user.first_name} {f.user.last_name} <span className="text-navy/40 font-normal">· {f.user.role}</span></span><button type="button" onClick={() => setF({ ...f, user: null })} className="text-xs font-bold text-bordeaux">Changer</button></div> : (
                <div className="relative"><input className="input-field" placeholder="Nom, email ou téléphone…" value={term} onChange={(e) => search(e.target.value)} />
                  {found.length > 0 && <div className="absolute z-10 mt-1 w-full bg-white rounded-xl shadow-elevated overflow-hidden">{found.map((u) => <button type="button" key={u.id} onClick={() => { setF({ ...f, user: u }); setFound([]); }} className="w-full text-left px-4 py-2.5 hover:bg-vert-pale text-sm"><strong>{u.first_name} {u.last_name}</strong> <span className="text-navy/40">· {u.email}</span></button>)}</div>}
                </div>)}
            </Field>
          )}

          <Field label="Titre *"><input required maxLength={120} className="input-field" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ex : Maintenance programmée ce soir" /></Field>
          <Field label="Message *"><textarea required rows={4} maxLength={2000} className="input-field" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="Votre message…" /><div className="text-xs text-navy/35 text-right mt-1">{f.body.length}/2000</div></Field>

          <div>
            <label className="label-field">Ton du message</label>
            <div className="flex gap-2">{LEVELS.map(([k, l, c]) => <button type="button" key={k} onClick={() => setF({ ...f, level: k })} className={`px-4 py-2 rounded-full text-sm font-semibold border-2 flex items-center gap-2 transition-all ${f.level === k ? 'border-navy' : 'border-navy/10'}`}><span className={`h-3 w-3 rounded-full ${c}`}></span>{l}</button>)}</div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 p-4 bg-vert-pale rounded-2xl">
            <Toggle on={f.is_banner} onChange={(v) => setF({ ...f, is_banner: v })} label="Afficher en bandeau sur le site" />
            <Toggle on={f.send_email} onChange={(v) => setF({ ...f, send_email: v })} label="Envoyer aussi par email" />
            {f.is_banner && <Field label="Bandeau visible pendant" className="sm:col-span-2"><select className="input-field !w-auto" value={f.expires_in_hours} onChange={(e) => setF({ ...f, expires_in_hours: Number(e.target.value) })}><option value={6}>6 heures</option><option value={24}>24 heures</option><option value={48}>2 jours</option><option value={168}>7 jours</option><option value={720}>30 jours</option></select></Field>}
          </div>

          {f.title && (
            <div><div className="text-xs font-bold uppercase tracking-widest text-navy/40 mb-2">Aperçu du bandeau</div>
              <div className={`${LEVELS.find((l) => l[0] === f.level)[2]} ${f.level === 'warning' ? 'text-navy' : 'text-white'} rounded-xl text-sm py-2.5 px-4 flex items-center gap-3`}><i className="fa-solid fa-bullhorn"></i><span><strong>{f.title}</strong>{f.body && ` — ${f.body.slice(0, 90)}${f.body.length > 90 ? '…' : ''}`}</span></div></div>
          )}

          <button disabled={busy} className="btn-primary !py-3.5 w-full sm:w-auto"><i className="fa-solid fa-paper-plane"></i> {busy ? 'Envoi…' : 'Envoyer le message'}</button>
        </form>
      </Section>

      <Section className="xl:col-span-2" title="Historique">
        {history === null ? <SkeletonList count={3} /> : history.length === 0 ? <Empty icon="fa-paper-plane">Aucun message envoyé.</Empty> : (
          <div className="space-y-3">
            {history.map((a) => (
              <div key={a.id} className="rounded-2xl border border-navy/10 p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-2"><div className="font-semibold text-sm">{a.title}</div>{a.is_banner && (a.is_active && (!a.expires_at || new Date(a.expires_at) > new Date()) ? <Pill tone="green">Bandeau actif</Pill> : <Pill tone="neutral">Terminé</Pill>)}</div>
                <p className="text-xs text-navy/55 line-clamp-2">{a.body}</p>
                <div className="flex flex-wrap items-center gap-x-3 text-[11px] text-navy/40"><span>{fdatetime(a.created_at)}</span><span><i className="fa-solid fa-users mr-1"></i>{a.recipients}</span><span>{a.audience === 'user' ? a.target?.first_name : a.audience}</span>
                  {a.is_banner && a.is_active && <button onClick={() => retract(a)} className="ml-auto font-bold text-red-600 hover:underline">Retirer le bandeau</button>}</div>
              </div>
            ))}
            <Pagination page={meta.page} last={meta.last} onChange={load} />
          </div>
        )}
      </Section>
    </div>
  );
}
