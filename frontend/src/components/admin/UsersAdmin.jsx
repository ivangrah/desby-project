import PhoneField from '../PhoneField';
import CitySelect from '../CitySelect';
import React, { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { SkeletonTable } from '../ui/Skeleton';
import { Section, Table, Pagination, Pill, Empty, Modal, Field, useDebounced, fdate, fdatetime } from './ui';

const ROLE_TONE = { admin: 'navy', artisan: 'bordeaux', client: 'neutral' };
const EMPTY = { first_name: '', last_name: '', email: '', phone: '+225', role: 'client', city: '', password: '' };

export default function UsersAdmin() {
  const toast = useToast();
  const { user: me } = useAuth();
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState({ page: 1, last: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const q = useDebounced(search);

  const [detail, setDetail] = useState(null);       // { user, stats }
  const [editing, setEditing] = useState(null);     // formulaire création / édition
  const [secret, setSecret] = useState(null);       // mot de passe temporaire à afficher une fois
  const [suspend, setSuspend] = useState(null);
  const [reason, setReason] = useState('');
  const [del, setDel] = useState(null);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});

  const load = useCallback(async (page = 1) => {
    try {
      const res = await api.get('/admin/users', { params: { search: q || undefined, role: role || undefined, page } });
      const u = res.data.users;
      setRows(u.data);
      setMeta({ page: u.current_page, last: u.last_page, total: u.total });
    } catch { setRows((r) => r || []); }
  }, [q, role]);

  useEffect(() => { load(1); }, [load]);

  const run = async (fn, ok) => {
    setBusy(true);
    try { const r = await fn(); if (ok) toast(ok); return r; } catch (e) { toast(errorMessage(e, "L'action a échoué."), 'error'); return null; } finally { setBusy(false); }
  };

  const openDetail = async (u) => {
    const r = await run(() => api.get(`/admin/users/${u.id}`));
    if (r) setDetail(r.data);
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErrors({});
    try {
      const isNew = !editing.id;
      const res = isNew ? await api.post('/admin/users', editing) : await api.put(`/admin/users/${editing.id}`, editing);
      toast(res.data.message);
      if (res.data.temporary_password) setSecret({ name: `${editing.first_name} ${editing.last_name}`, email: editing.email, password: res.data.temporary_password });
      setEditing(null); load(meta.page);
    } catch (err) {
      setErrors(err.response?.data?.errors || {});
      toast(errorMessage(err, 'Enregistrement impossible.'), 'error');
    } finally { setBusy(false); }
  };

  const doSuspend = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post(`/admin/users/${suspend.id}/suspend`, { reason }), 'Compte suspendu.');
    if (r) { setSuspend(null); setReason(''); load(meta.page); setDetail(null); }
  };

  const unsuspend = async (u) => { if (await run(() => api.post(`/admin/users/${u.id}/unsuspend`), 'Compte réactivé.')) { load(meta.page); setDetail(null); } };

  const reset = async (u) => {
    if (!window.confirm(`Générer un nouveau mot de passe pour ${u.first_name} ${u.last_name} ? Il sera déconnecté de tous ses appareils.`)) return;
    const r = await run(() => api.post(`/admin/users/${u.id}/reset-password`));
    if (r) setSecret({ name: `${u.first_name} ${u.last_name}`, email: u.email, password: r.data.temporary_password });
  };

  const doDelete = async (e) => {
    e.preventDefault();
    const r = await run(() => api.delete(`/admin/users/${del.id}`, { data: { confirm_email: confirmEmail } }), 'Compte supprimé.');
    if (r) { setDel(null); setConfirmEmail(''); setDetail(null); load(1); }
  };

  const err = (k) => errors[k] && <p className="text-xs text-red-600 mt-1">{errors[k][0]}</p>;
  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.value });

  return (
    <div className="space-y-6">
      <Section
        title="Utilisateurs"
        subtitle={`${meta.total} compte${meta.total > 1 ? 's' : ''} au total`}
        actions={<button onClick={() => { setErrors({}); setEditing({ ...EMPTY }); }} className="btn-primary !py-2.5"><i className="fa-solid fa-user-plus"></i> Créer un compte</button>}
      >
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1"><i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-navy/30"></i><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nom, email ou téléphone…" className="input-field !pl-11" /></div>
          <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field sm:!w-48"><option value="">Tous les rôles</option><option value="client">Clients</option><option value="artisan">Techniciens</option><option value="admin">Administrateurs</option></select>
        </div>

        {rows === null ? <SkeletonTable /> : rows.length === 0 ? <Empty icon="fa-user">Aucun utilisateur ne correspond à cette recherche.</Empty> : (
          <Table head={['Utilisateur', 'Rôle', 'Contact', 'Inscrit le', 'Statut', { label: 'Actions', right: true }]}>
            {rows.map((u) => (
              <tr key={u.id} className="hover:bg-vert-pale/60 transition-colors">
                <td className="px-3 py-3"><button onClick={() => openDetail(u)} className="flex items-center gap-3 text-left group">
                  {u.avatar ? <img src={u.avatar} alt="" className="h-10 w-10 rounded-xl object-cover" /> : <span className="h-10 w-10 rounded-xl bg-navy text-white flex items-center justify-center font-heading font-bold text-sm">{u.first_name[0]}{u.last_name[0]}</span>}
                  <span><span className="font-semibold block group-hover:text-bordeaux">{u.first_name} {u.last_name}</span><span className="text-xs text-navy/40">{u.city || '—'}</span></span>
                </button></td>
                <td className="px-3 py-3"><Pill tone={ROLE_TONE[u.role]}>{u.role}</Pill></td>
                <td className="px-3 py-3 text-xs"><div>{u.email}</div><div className="text-navy/40">{u.phone}</div></td>
                <td className="px-3 py-3 text-xs text-navy/60">{fdate(u.created_at)}</td>
                <td className="px-3 py-3">{u.suspended_at ? <Pill tone="red"><i className="fa-solid fa-ban"></i> Suspendu</Pill> : u.role === 'artisan' && !u.is_verified ? <Pill tone="amber">En attente</Pill> : <Pill tone="green">Actif</Pill>}</td>
                <td className="px-3 py-3"><div className="flex justify-end gap-1">
                  <button onClick={() => openDetail(u)} title="Détails" className="h-9 w-9 rounded-full hover:bg-vert-soft"><i className="fa-regular fa-eye"></i></button>
                  <button onClick={() => { setErrors({}); setEditing({ id: u.id, first_name: u.first_name, last_name: u.last_name, email: u.email, phone: u.phone, city: u.city || '', role: u.role }); }} title="Modifier" className="h-9 w-9 rounded-full hover:bg-vert-soft"><i className="fa-solid fa-pen"></i></button>
                  {u.id !== me.id && <button onClick={() => reset(u)} title="Réinitialiser le mot de passe" className="h-9 w-9 rounded-full hover:bg-vert-soft"><i className="fa-solid fa-key"></i></button>}
                </div></td>
              </tr>
            ))}
          </Table>
        )}
        <Pagination page={meta.page} last={meta.last} onChange={load} />
      </Section>

      {/* Détail */}
      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail && `${detail.user.first_name} ${detail.user.last_name}`} subtitle={detail && detail.user.email} size="max-w-xl">
        {detail && (() => { const u = detail.user; const st = detail.stats; return (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2"><Pill tone={ROLE_TONE[u.role]}>{u.role === 'artisan' ? 'technicien' : u.role}</Pill>{u.suspended_at ? <Pill tone="red">Suspendu</Pill> : <Pill tone="green">Actif</Pill>}{u.artisan_profile && <Pill tone={u.artisan_profile.is_approved ? 'green' : 'amber'}>{u.artisan_profile.verification_status}</Pill>}{u.subscription && u.subscription.plan && !u.subscription.plan.endsWith('free') && <Pill tone="bordeaux">Plan {u.subscription.plan.replace('client_', '')}</Pill>}</div>
            {u.suspended_at && <div className="rounded-xl bg-red-50 text-red-700 text-sm p-3">Suspendu le {fdatetime(u.suspended_at)} — {u.suspension_reason}</div>}
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div><dt className="text-navy/40 text-xs">Téléphone</dt><dd className="font-semibold">{u.phone}</dd></div>
              <div><dt className="text-navy/40 text-xs">Ville</dt><dd className="font-semibold">{u.city || '—'}</dd></div>
              <div><dt className="text-navy/40 text-xs">Inscrit le</dt><dd className="font-semibold">{fdate(u.created_at)}</dd></div>
              <div><dt className="text-navy/40 text-xs">Dernière activité</dt><dd className="font-semibold">{st.last_login ? fdatetime(st.last_login) : '—'}</dd></div>
              {u.role === 'artisan' ? (<>
                <div><dt className="text-navy/40 text-xs">Interventions reçues</dt><dd className="font-semibold">{st.bookings_as_artisan}</dd></div>
                <div><dt className="text-navy/40 text-xs">Avis reçus</dt><dd className="font-semibold">{st.reviews_received}</dd></div>
              </>) : (<>
                <div><dt className="text-navy/40 text-xs">Réservations</dt><dd className="font-semibold">{st.bookings_as_client}</dd></div>
                <div><dt className="text-navy/40 text-xs">Avis rédigés</dt><dd className="font-semibold">{st.reviews_written}</dd></div>
              </>)}
            </dl>
            {u.id !== me.id && u.role !== 'admin' && (
              <div className="flex flex-wrap gap-2 pt-4 border-t border-navy/5">
                {u.suspended_at ? <button disabled={busy} onClick={() => unsuspend(u)} className="btn-primary !py-2.5 text-sm"><i className="fa-solid fa-rotate-left"></i> Réactiver</button> : <button onClick={() => { setSuspend(u); setReason(''); }} className="btn-outline !py-2.5 text-sm"><i className="fa-solid fa-ban"></i> Suspendre</button>}
                <button onClick={() => reset(u)} className="btn-outline !py-2.5 text-sm"><i className="fa-solid fa-key"></i> Mot de passe</button>
                <button onClick={() => { setDel(u); setConfirmEmail(''); }} className="btn-outline !py-2.5 text-sm !border-red-300 !text-red-600 hover:!bg-red-600 hover:!text-white ml-auto"><i className="fa-solid fa-trash"></i> Supprimer</button>
              </div>
            )}
          </div>
        ); })()}
      </Modal>

      {/* Création / édition */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Modifier le compte' : 'Créer un compte'} subtitle={editing?.id ? null : 'Le compte est vérifié immédiatement. Un mot de passe temporaire est généré si vous n\'en saisissez pas.'}>
        {editing && (
          <form onSubmit={save} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Prénom *"><input required className="input-field" value={editing.first_name} onChange={set('first_name')} />{err('first_name')}</Field>
              <Field label="Nom *"><input required className="input-field" value={editing.last_name} onChange={set('last_name')} />{err('last_name')}</Field>
            </div>
            <Field label="Email *"><input required type="email" className="input-field" value={editing.email} onChange={set('email')} />{err('email')}</Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Téléphone *"><PhoneField value={editing.phone} onChange={(v) => setEditing({ ...editing, phone: v })} />{err('phone')}</Field>
              <Field label="Ville"><CitySelect value={editing.city} onChange={(v) => setEditing({ ...editing, city: v })} /></Field>
            </div>
            {!editing.id && (
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Rôle *"><select className="input-field" value={editing.role} onChange={set('role')}><option value="client">Client</option><option value="artisan">Technicien</option><option value="admin">Administrateur</option></select></Field>
                <Field label="Mot de passe" hint="Laissez vide pour en générer un"><input type="text" className="input-field" value={editing.password} onChange={set('password')} placeholder="Auto-généré" />{err('password')}</Field>
              </div>
            )}
            <button disabled={busy} className="btn-primary w-full !py-3.5">{busy ? 'Enregistrement…' : editing.id ? 'Enregistrer' : 'Créer le compte'}</button>
          </form>
        )}
      </Modal>

      {/* Suspension */}
      <Modal open={!!suspend} onClose={() => setSuspend(null)} title="Suspendre le compte" subtitle={suspend && `${suspend.first_name} ${suspend.last_name} sera déconnecté et ne pourra plus se connecter.`}>
        <form onSubmit={doSuspend} className="space-y-4">
          <Field label="Motif * (visible par l'utilisateur)"><textarea required rows={3} className="input-field" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex : comportement abusif, fausse identité…" /></Field>
          <button disabled={busy} className="w-full py-3.5 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors">{busy ? 'Suspension…' : 'Suspendre le compte'}</button>
        </form>
      </Modal>

      {/* Suppression */}
      <Modal open={!!del} onClose={() => setDel(null)} title="Supprimer définitivement" subtitle="Cette action est irréversible : ses réservations, avis et messages seront aussi supprimés.">
        {del && (
          <form onSubmit={doDelete} className="space-y-4">
            <div className="rounded-xl bg-red-50 text-red-700 text-sm p-3">Pour confirmer, saisissez l'email du compte : <strong>{del.email}</strong></div>
            <input required className="input-field" value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} placeholder={del.email} />
            <button disabled={busy || confirmEmail !== del.email} className="w-full py-3.5 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors disabled:opacity-40">{busy ? 'Suppression…' : 'Supprimer définitivement'}</button>
          </form>
        )}
      </Modal>

      {/* Mot de passe temporaire */}
      <Modal open={!!secret} onClose={() => setSecret(null)} title="Mot de passe temporaire" subtitle="Il ne sera plus affiché ensuite. Transmettez-le de manière sécurisée.">
        {secret && (
          <div className="space-y-4">
            <div className="text-sm text-navy/60">{secret.name} · {secret.email}</div>
            <div className="flex items-center gap-2 bg-vert-pale rounded-xl p-4">
              <code className="flex-1 font-mono text-lg font-bold tracking-wider break-all">{secret.password}</code>
              <button onClick={() => { navigator.clipboard?.writeText(secret.password); toast('Mot de passe copié.'); }} className="btn-outline !py-2 !px-4 text-sm"><i className="fa-regular fa-copy"></i> Copier</button>
            </div>
            <p className="text-xs text-navy/40">Un email a aussi été envoyé à l'utilisateur si la messagerie du serveur est configurée.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
