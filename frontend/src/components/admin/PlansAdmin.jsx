import React, { useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Skeleton } from '../ui/Skeleton';
import { Section, Pill, Modal, Field, Toggle, fcfa } from './ui';

const BLANK = { audience: 'artisan', billing_period: 'monthly', favorites_limit: null, bookings_limit: null, offers_limit: null, code: '', name: '', description: '', price: 5000, duration_days: 30, portfolio_limit: 10, boosts_count: 0, badge: true, search_boost: true, analytics: false, priority_support: false, guarantee: false, video_calls: false, video_calls_limit: 0, perks: [{ text: '', included: true }], is_popular: false, is_active: true, sort_order: 10 };

export default function PlansAdmin() {
  const toast = useToast();
  const [plans, setPlans] = useState(null);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [aud, setAud] = useState('artisan');

  const load = () => api.get('/admin/plans').then((r) => setPlans(r.data.plans)).catch(() => setPlans([]));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { ...edit, perks: edit.perks.filter((p) => p.text.trim()) };
    delete body.id; delete body.subscribers; delete body.created_at; delete body.updated_at;
    try {
      if (edit.id) await api.put(`/admin/plans/${edit.id}`, body); else await api.post('/admin/plans', body);
      toast(edit.id ? 'Offre mise à jour.' : 'Offre créée.');
      setEdit(null); load();
    } catch (err) { toast(errorMessage(err, 'Enregistrement impossible.'), 'error'); } finally { setBusy(false); }
  };

  const remove = async (p) => {
    if (!window.confirm(`Supprimer l'offre « ${p.name} » ?`)) return;
    try { await api.delete(`/admin/plans/${p.id}`); toast('Offre supprimée.'); load(); } catch (err) { toast(errorMessage(err), 'error'); }
  };

  const toggleActive = async (p) => {
    try { await api.put(`/admin/plans/${p.id}`, { ...p, perks: p.perks || [], is_active: !p.is_active }); toast(p.is_active ? 'Offre désactivée : plus visible par les techniciens.' : 'Offre activée.'); load(); } catch (err) { toast(errorMessage(err), 'error'); }
  };

  const setPerk = (i, patch) => setEdit({ ...edit, perks: edit.perks.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
  const num = (k) => (e) => setEdit({ ...edit, [k]: e.target.value === '' ? '' : Number(e.target.value) });

  return (
    <Section title="Offres d'abonnement" subtitle="Prix, durée, avantages et limites des offres clients et techniciens, affichés sur le site et appliqués à tous les abonnés." actions={<button onClick={() => setEdit({ ...BLANK, audience: aud, code: '', ...(aud === 'client' ? { portfolio_limit: 1, price: 2000, favorites_limit: 25, bookings_limit: 5, offers_limit: 15, search_boost: false } : {}) })} className="btn-primary !py-2.5"><i className="fa-solid fa-plus"></i> Nouvelle offre</button>}>
      <div className="flex gap-1 p-1 bg-vert-pale rounded-full w-fit mb-6">
        {[['artisan', 'Offres techniciens', 'fa-screwdriver-wrench'], ['client', 'Offres clients', 'fa-user']].map(([k, l, ic]) => <button key={k} onClick={() => setAud(k)} className={`px-5 py-2 rounded-full text-sm font-bold transition-colors ${aud === k ? 'bg-navy text-white' : 'text-navy/50 hover:text-navy'}`}><i className={`fa-solid ${ic} mr-2`}></i>{l}{plans && <span className={`ml-2 text-xs ${aud === k ? 'text-white/60' : 'text-navy/30'}`}>{plans.filter((p) => p.audience === k).length}</span>}</button>)}
      </div>
      {plans === null ? <div className="grid md:grid-cols-3 gap-5">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-80 !rounded-2xl" />)}</div> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5 stagger">
          {plans.filter((p) => p.audience === aud).map((p) => (
            <div key={p.id} className={`rounded-2xl border-2 p-6 flex flex-col ${p.is_active ? (p.is_popular ? 'border-bordeaux' : 'border-navy/10') : 'border-dashed border-navy/15 bg-vert-pale'}`}>
              <div className="flex items-start justify-between gap-2">
                <div><div className="font-heading text-2xl font-bold">{p.name}</div><code className="text-xs text-navy/40">{p.code}</code></div>
                <div className="flex flex-col items-end gap-1">{p.is_popular && <Pill tone="bordeaux">Populaire</Pill>}{!p.is_active && <Pill tone="neutral">Désactivée</Pill>}</div>
              </div>
              <div className="mt-3 font-heading text-3xl font-extrabold text-bordeaux">{fcfa(p.price)}<span className="text-sm text-navy/40 font-semibold"> / {p.duration_days >= 3650 ? 'illimité' : p.duration_days >= 365 ? `${Math.floor(p.duration_days / 365)} an(s)` : `${p.duration_days} j`}</span>{p.billing_period === 'annual' && <span className="ml-2 text-[10px] font-extrabold uppercase tracking-widest align-middle bg-sun-soft text-[#a07400] px-2 py-0.5 rounded-full">Annuel</span>}</div>
              <ul className="mt-4 text-xs text-navy/60 space-y-1.5 flex-1">
                {p.audience === 'client' ? (<>
                  <li><i className="fa-solid fa-heart w-5"></i>{p.favorites_limit ?? '∞'} favoris</li>
                  <li><i className="fa-solid fa-calendar-check w-5"></i>{p.bookings_limit ?? '∞'} demandes ouvertes</li>
                  <li><i className="fa-solid fa-tag w-5"></i>{p.offers_limit ?? '∞'} offres de prix / mois</li>
                  <li className="flex flex-wrap gap-1 pt-1">{p.badge && <Pill tone="green">Badge client</Pill>}{p.priority_support && <Pill tone="green">Support</Pill>}</li>
                </>) : (<>
                  <li><i className="fa-solid fa-images w-5"></i>{p.portfolio_limit} réalisations</li>
                  <li><i className="fa-solid fa-rocket w-5"></i>{p.boosts_count} boost(s)/mois</li>
                  <li className="flex flex-wrap gap-1 pt-1">{p.badge && <Pill tone="green">Badge</Pill>}{p.search_boost && <Pill tone="green">Mise en avant</Pill>}{p.analytics && <Pill tone="green">Statistiques</Pill>}{p.priority_support && <Pill tone="green">Support</Pill>}{p.guarantee && <Pill tone="bordeaux">Garantie 30 jours</Pill>}{p.video_calls && <Pill tone="green">{p.video_calls_limit === null || p.video_calls_limit === undefined ? "Appels vidéo ∞" : p.video_calls_limit > 0 ? `${p.video_calls_limit} visios/mois` : "Vidéo"}</Pill>}</li>
                </>)}
              </ul>
              <div className="flex items-center justify-between mt-5 pt-4 border-t border-navy/5 text-sm"><span className="font-semibold"><i className="fa-solid fa-user-check text-vert mr-1.5"></i>{p.subscribers} abonné{p.subscribers > 1 ? 's' : ''}</span></div>
              <div className="flex gap-2 mt-3">
                <button onClick={() => setEdit({ ...p, perks: p.perks?.length ? p.perks : [{ text: '', included: true }] })} className="btn-outline !py-2 text-xs flex-1"><i className="fa-solid fa-pen"></i> Modifier</button>
                {!p.is_default && <button onClick={() => toggleActive(p)} className="btn-ghost !py-2 !px-3 text-xs" title={p.is_active ? 'Désactiver' : 'Activer'}><i className={`fa-solid ${p.is_active ? 'fa-eye-slash' : 'fa-eye'}`}></i></button>}
                {!p.is_default && <button onClick={() => remove(p)} className="btn-ghost !py-2 !px-3 text-xs text-red-600" title="Supprimer"><i className="fa-solid fa-trash"></i></button>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} size="max-w-2xl" title={edit?.id ? `Modifier « ${edit.name} »` : 'Nouvelle offre'} subtitle="Les avantages et limites modifiés s'appliquent immédiatement à tous les abonnés ; le nouveau prix vaut pour les prochains paiements.">
        {edit && (
          <form onSubmit={save} className="space-y-5">
            <Field label="Période d'abonnement *"><div className="inline-flex p-1.5 bg-vert-pale rounded-full">
              {[['monthly','Mensuel'],['annual','Annuel']].map(([v,l]) => <button key={v} type="button" onClick={() => setEdit({ ...edit, billing_period: v, duration_days: v === 'annual' ? 365 : 30 })} className={`px-4 py-1.5 rounded-full text-xs font-bold ${edit.billing_period === v ? 'bg-navy text-white' : 'text-navy/55'}`}>{l}</button>)}
            </div></Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Nom affiché *"><input required className="input-field" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
              <Field label="Code technique *" hint={`Lettres, chiffres et tirets. Non modifiable ensuite.${edit.audience === 'client' && !edit.id ? ' Conseil : préfixe « client_ ».' : ''}`}><input required disabled={!!edit.id} className="input-field disabled:bg-vert-pale" value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') })} /></Field>
            </div>
            <Field label="Description courte"><input className="input-field" maxLength={300} value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <div className="grid sm:grid-cols-3 gap-4">
              <Field label="Prix (FCFA) *"><input required type="number" min="0" disabled={edit.is_default} className="input-field disabled:bg-vert-pale" value={edit.price} onChange={num('price')} /></Field>
              <Field label="Durée (jours) *"><input required type="number" min="1" className="input-field" value={edit.duration_days} onChange={num('duration_days')} /></Field>
              <Field label="Ordre d'affichage"><input type="number" min="0" className="input-field" value={edit.sort_order ?? 0} onChange={num('sort_order')} /></Field>
            </div>
            {edit.audience === 'client' ? (
              <div className="p-4 bg-vert-pale rounded-2xl space-y-3">
                <div className="text-xs font-bold uppercase tracking-widest text-navy/40">Limites du client <span className="normal-case font-medium tracking-normal">(laisser vide = illimité)</span></div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <Field label="Techniciens en favoris"><input type="number" min="0" placeholder="Illimité" className="input-field" value={edit.favorites_limit ?? ''} onChange={(e) => setEdit({ ...edit, favorites_limit: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
                  <Field label="Demandes ouvertes"><input type="number" min="0" placeholder="Illimité" className="input-field" value={edit.bookings_limit ?? ''} onChange={(e) => setEdit({ ...edit, bookings_limit: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
                  <Field label="Offres de prix / mois"><input type="number" min="0" placeholder="Illimité" className="input-field" value={edit.offers_limit ?? ''} onChange={(e) => setEdit({ ...edit, offers_limit: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Réalisations du portfolio *"><input required type="number" min="1" className="input-field" value={edit.portfolio_limit} onChange={num('portfolio_limit')} /></Field>
                <Field label="Boosts par mois"><input type="number" min="0" className="input-field" value={edit.boosts_count} onChange={num('boosts_count')} /></Field>
              </div>
            )}
            <div className="grid sm:grid-cols-2 gap-3 p-4 bg-vert-pale rounded-2xl">
              <Toggle on={edit.badge} onChange={(v) => setEdit({ ...edit, badge: v })} label={edit.audience === 'client' ? 'Badge « Client Premium »' : 'Badge sur le profil'} />
              {edit.audience === 'artisan' && <Toggle on={edit.search_boost} onChange={(v) => setEdit({ ...edit, search_boost: v })} label="Mise en avant dans la recherche" />}
              {edit.audience === 'artisan' && <Toggle on={edit.analytics} onChange={(v) => setEdit({ ...edit, analytics: v })} label="Statistiques détaillées" />}
              {edit.audience === 'artisan' && <Toggle on={!!edit.guarantee} onChange={(v) => setEdit({ ...edit, guarantee: v })} label="Intervention garantie 30 jours" />}
              <Toggle on={edit.priority_support} onChange={(v) => setEdit({ ...edit, priority_support: v })} label="Support prioritaire" />
              <div className="col-span-full flex flex-wrap items-center gap-3 pl-1">
                <Toggle on={!!edit.video_calls} onChange={(v) => setEdit({ ...edit, video_calls: v, video_calls_limit: v ? (edit.video_calls_limit === null || edit.video_calls_limit === undefined || edit.video_calls_limit === 0 ? 2 : edit.video_calls_limit) : 0 })} label="Appels vidéo" />
                {edit.video_calls && (
                  <div className="flex items-center gap-2 text-sm">
                    <label htmlFor="vcl" className="font-semibold text-navy/60">Limite / mois (vide = illimité)</label>
                    <input id="vcl" type="number" min="0" placeholder="∞" value={edit.video_calls_limit ?? ''} onChange={(e) => setEdit({ ...edit, video_calls_limit: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0) })} className="input-field !w-24 !py-1.5 text-center" />
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="label-field">Lignes affichées sur la page des offres</label>
              <div className="space-y-2">
                {edit.perks.map((p, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <button type="button" onClick={() => setPerk(i, { included: !p.included })} className={`h-10 w-10 shrink-0 rounded-xl transition-colors ${p.included ? 'bg-vert-soft text-vert' : 'bg-vert-pale text-navy/30'}`} title="Inclus / non inclus"><i className={`fa-solid ${p.included ? 'fa-check' : 'fa-xmark'}`}></i></button>
                    <input className="input-field !py-2.5" maxLength={140} placeholder="Ex : 10 photos de réalisations" value={p.text} onChange={(e) => setPerk(i, { text: e.target.value })} />
                    <button type="button" onClick={() => setEdit({ ...edit, perks: edit.perks.filter((_, j) => j !== i) })} className="h-10 w-10 shrink-0 rounded-xl hover:bg-red-50 text-red-500"><i className="fa-solid fa-trash text-sm"></i></button>
                  </div>
                ))}
              </div>
              {edit.perks.length < 12 && <button type="button" onClick={() => setEdit({ ...edit, perks: [...edit.perks, { text: '', included: true }] })} className="text-sm font-semibold text-bordeaux hover:underline mt-3"><i className="fa-solid fa-plus mr-1"></i>Ajouter une ligne</button>}
            </div>

            <div className="flex flex-wrap gap-6">
              <Toggle on={edit.is_popular} onChange={(v) => setEdit({ ...edit, is_popular: v })} label="Mettre en avant (« Populaire »)" />
              {!edit.is_default && <Toggle on={edit.is_active} onChange={(v) => setEdit({ ...edit, is_active: v })} label="Offre active" />}
            </div>
            <button disabled={busy} className="btn-primary w-full !py-3.5">{busy ? 'Enregistrement…' : 'Enregistrer l\'offre'}</button>
          </form>
        )}
      </Modal>
    </Section>
  );
}
