import React, { useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Skeleton } from '../ui/Skeleton';
import { Section, Pill, Modal, Field, Toggle } from './ui';

const ICONS = ['fa-wrench', 'fa-bolt', 'fa-hammer', 'fa-trowel-bricks', 'fa-paint-roller', 'fa-snowflake', 'fa-key', 'fa-seedling', 'fa-broom', 'fa-faucet', 'fa-tv', 'fa-car', 'fa-scissors', 'fa-truck', 'fa-couch', 'fa-fan', 'fa-plug', 'fa-screwdriver-wrench', 'fa-shirt', 'fa-utensils'];

export default function CategoriesAdmin() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/admin/all-categories').then((r) => setItems(r.data.categories)).catch(() => setItems([]));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { name: edit.name, icon: `fa-solid ${edit.icon}`, description: edit.description, is_active: edit.is_active };
    try {
      if (edit.id) await api.put(`/admin/categories/${edit.id}`, body); else await api.post('/admin/categories', body);
      toast(edit.id ? 'Métier mis à jour.' : 'Métier créé.');
      setEdit(null); load();
    } catch (err) { toast(errorMessage(err, 'Enregistrement impossible.'), 'error'); } finally { setBusy(false); }
  };

  const toggle = async (c) => {
    try {
      await api.put(`/admin/categories/${c.id}`, { name: c.name, icon: c.icon, description: c.description, is_active: !c.is_active });
      toast(c.is_active ? 'Métier masqué du site.' : 'Métier réactivé.');
      load();
    } catch (err) { toast(errorMessage(err), 'error'); }
  };

  const remove = async (c) => {
    if (!window.confirm(`Supprimer définitivement le métier "${c.name}" ? Cette action est irréversible.`)) return;
    setBusy(true);
    try {
      await api.delete(`/admin/categories/${c.id}`);
      toast('Métier supprimé définitivement.');
      load();
    } catch (err) { toast(errorMessage(err, 'Suppression impossible.'), 'error'); } finally { setBusy(false); }
  };

  const open = (c) => setEdit(c ? { id: c.id, name: c.name, icon: (c.icon || '').split(' ').find((x) => x.startsWith('fa-') && x !== 'fa-solid') || ICONS[0], description: c.description || '', is_active: c.is_active } : { name: '', icon: ICONS[0], description: '', is_active: true });

  return (
    <Section title="Métiers" subtitle="Les catégories proposées aux clients et aux techniciens." actions={<button onClick={() => open(null)} className="btn-primary !py-2.5"><i className="fa-solid fa-plus"></i> Nouveau métier</button>}>
      {items === null ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-28 !rounded-2xl" />)}</div> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
          {items.map((c) => (
            <div key={c.id} className={`rounded-2xl border-2 p-5 transition-all ${c.is_active ? 'border-navy/5 bg-white hover:shadow-card' : 'border-dashed border-navy/15 bg-vert-pale opacity-70'}`}>
              <div className="flex items-start gap-3">
                <span className="h-12 w-12 rounded-xl bg-bordeaux text-white flex items-center justify-center text-lg shrink-0"><i className={c.icon?.startsWith('fa-') ? c.icon : `fa-solid ${c.icon}`}></i></span>
                <div className="min-w-0 flex-1"><div className="font-heading font-bold text-lg leading-tight">{c.name}</div><div className="text-xs text-navy/45 mt-0.5">{c.artisans_count} technicien(s)</div></div>
                {c.is_active ? <Pill tone="green">Disponible</Pill> : <Pill tone="neutral">Indisponible</Pill>}
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => open(c)} className="btn-outline !py-1.5 !px-4 text-xs flex-1"><i className="fa-solid fa-pen"></i> Modifier</button>
                <button onClick={() => toggle(c)} className="btn-ghost !py-1.5 !px-4 text-xs">{c.is_active ? 'Masquer' : 'Réactiver'}</button>
                <button onClick={() => remove(c)} disabled={busy} className="btn-ghost !py-1.5 !px-4 text-xs text-red-600 hover:bg-red-50"><i className="fa-solid fa-trash"></i> Suppr</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Modifier le métier' : 'Nouveau métier'}>
        {edit && (
          <form onSubmit={save} className="space-y-4">
            <Field label="Nom *"><input required maxLength={60} className="input-field" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Icône">
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {ICONS.map((ic) => <button type="button" key={ic} onClick={() => setEdit({ ...edit, icon: ic })} className={`h-10 rounded-xl transition-all active:scale-90 ${edit.icon === ic ? 'bg-bordeaux text-white' : 'bg-vert-pale hover:bg-vert-soft'}`}><i className={`fa-solid ${ic}`}></i></button>)}
              </div>
            </Field>
            <Field label="Description"><textarea rows={2} className="input-field" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <Toggle on={edit.is_active} onChange={(v) => setEdit({ ...edit, is_active: v })} label="Visible sur le site" />
            <button disabled={busy} className="btn-primary w-full !py-3.5">{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
          </form>
        )}
      </Modal>
    </Section>
  );
}
