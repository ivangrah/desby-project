import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Skeleton } from '../ui/Skeleton';
import { DEFAULT_AVATAR } from '../../constants/avatar';
import ClientContextHelp from '../client/illustrations/ClientContextHelp';
import { getClientFeature } from '../client/illustrations/clientFeatures';

const STATUS_LABEL = { open: ['Ouverte', 'bg-sun-soft text-sun-dark'], closed: ['Devis accepté', 'bg-vert-soft text-vert'], cancelled: ['Annulée', 'bg-navy/10 text-navy/50'] };
const DEVIS_ESCROW_HELP = getClientFeature('devis-escrow');

// Espace client : publier un besoin et recevoir des prix de plusieurs techniciens
export default function ClientQuoteRequests() {
  const toast = useToast();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [requests, setRequests] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: '', category_id: '', city: '', budget: '', desired_date: '', description: '' });
  const [expanded, setExpanded] = useState(null);

  const load = useCallback(async () => {
    try {
      const r = await api.get('/quote-requests/mine');
      setRequests(r.data.requests || []);
    } catch {
      setRequests((prev) => prev || []);
    }
  }, []);

  useEffect(() => {
    api.get('/categories').then((r) => {
      const cats = r.data.categories || [];
      setCategories(cats);
      setForm((f) => (f.category_id || !cats.length) ? f : { ...f, category_id: cats[0].id });
    }).catch(() => {});
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || form.description.trim().length < 10) {
      toast('Décrivez votre besoin (min. 10 caractères).', 'error'); return;
    }
    setBusy(true);
    try {
      await api.post('/quote-requests', {
        title: form.title.trim(),
        description: form.description.trim(),
        city: form.city.trim(),
        category_id: form.category_id,
        budget: form.budget ? Number(form.budget) : undefined,
        desired_date: form.desired_date || undefined,
      });
      toast('Demande publiée. Les techniciens vont vous faire des devis.', 'success');
      setForm((f) => ({ ...f, title: '', city: '', budget: '', desired_date: '', description: '' }));
      load();
    } catch (err) {
      toast(errorMessage(err, 'Publication impossible.'), 'error');
    } finally { setBusy(false); }
  };

  const accept = async (reqId, resId) => {
    setBusy(true);
    try {
      const r = await api.post(`/quote-requests/${reqId}/accept/${resId}`);
      toast(r.data.message || 'Réservation créée.', 'success');
      navigate('/dashboard/bookings');
    } catch (err) {
      toast(errorMessage(err, 'Devis déjà pris ou demande clôturée.'), 'error');
      load();
    } finally { setBusy(false); }
  };

  const cancel = async (reqId) => {
    setBusy(true);
    try {
      await api.post(`/quote-requests/${reqId}/cancel`);
      toast('Demande annulée.', 'success');
      load();
    } catch (err) {
      toast(errorMessage(err, 'Annulation impossible.'), 'error');
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <ClientContextHelp feature={DEVIS_ESCROW_HELP} />
      {/* Publier un besoin */}
      <form onSubmit={submit} className="card space-y-4">
        <div>
          <h3 className="font-heading text-xl font-bold">Demander plusieurs devis</h3>
          <p className="text-sm text-navy/55 mt-1">Publiez votre besoin : les techniciens vérifiés correspondant à votre catégorie vous envoient un prix — sans engagement, vous acceptez celui qui vous convient.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label-field !text-xs">Titre du besoin *</label>
            <input required minLength={4} maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" placeholder="Ex : Réparation fuite sous l'évier" />
          </div>
          <div>
            <label className="label-field !text-xs">Catégorie *</label>
            <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input-field">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-field !text-xs">Ville / quartier *</label>
            <input required minLength={2} maxLength={100} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" placeholder="Ex : Cocody, Abidjan" />
          </div>
          <div>
            <label className="label-field !text-xs">Budget indicatif (FCFA)</label>
            <input type="number" min="0" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} className="input-field" placeholder="Ex : 75000" />
          </div>
          <div>
            <label className="label-field !text-xs">Date souhaitée</label>
            <input type="date" min={new Date().toISOString().slice(0, 10)} value={form.desired_date} onChange={(e) => setForm({ ...form, desired_date: e.target.value })} className="input-field" />
          </div>
        </div>
        <div>
          <label className="label-field !text-xs">Description * (min. 10 caractères)</label>
          <textarea required minLength={10} rows={3} maxLength={2000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" placeholder="Décrivez le travail, l'état actuel, l'accès…" />
        </div>
        <button disabled={busy} className="btn-primary !py-3"><i className="fa-solid fa-paper-plane mr-2"></i>{busy ? 'Publication…' : 'Publier ma demande'}</button>
      </form>

      {/* Mes demandes */}
      <div>
        <h3 className="font-heading text-xl font-bold mb-3">Mes demandes</h3>
        {requests === null ? (
          <div className="space-y-4"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
        ) : requests.length === 0 ? (
          <div className="card text-center py-10 text-navy/50"><i className="fa-solid fa-inbox text-3xl mb-3 block"></i>Aucune demande pour le moment.</div>
        ) : (
          <div className="space-y-4">
            {requests.map((r) => {
              const [label, cls] = STATUS_LABEL[r.status] || STATUS_LABEL.open;
              return (
                <div key={r.id} className="card">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold">{r.title}</h4>
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${cls}`}>{label}</span>
                      </div>
                      <p className="text-xs text-navy/50 mt-1"><i className="fa-solid fa-toolbox mr-1"></i>{r.category?.name} · <i className="fa-solid fa-location-dot mx-1"></i>{r.city}{r.budget ? ` · Budget ${Number(r.budget).toLocaleString('fr-FR')} FCFA` : ''}{r.desired_date ? ` · Souhaitée le ${r.desired_date}` : ''}</p>
                    </div>
                    <div className="flex gap-2 items-center">
                      <span className="text-xs font-bold text-navy/55">{(r.responses || []).length} devis</span>
                      {r.status === 'open' && <button disabled={busy} onClick={() => cancel(r.id)} className="text-xs font-semibold text-red-500 hover:text-red-700 transition-colors">Annuler</button>}
                    </div>
                  </div>
                  {(r.responses || []).length > 0 && (
                    <div className="mt-3 divide-y divide-navy/5 border-t border-navy/5">
                      {r.responses.map((res) => (
                        <div key={res.id} className="py-3 flex flex-wrap items-center gap-3">
                          <img src={res.artisan?.avatar || DEFAULT_AVATAR} alt="" className="h-10 w-10 rounded-full object-cover ring-1 ring-navy/10" />
                          <div className="flex-1 min-w-[180px]">
                            <div className="text-sm font-semibold">{res.artisan?.first_name} {res.artisan?.last_name}</div>
                            <div className="text-xs text-navy/55">{res.amount ? <>Proposition : <strong className="text-bordeaux">{Number(res.amount).toLocaleString('fr-FR')} FCFA</strong></> : 'Devis sur étude'}</div>
                            <p className="text-xs text-navy/60 mt-1">{res.message}</p>
                            {res.attachment_url && (
                              <a href={res.attachment_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 mt-2 text-[11px] font-bold text-bordeaux bg-bordeaux-soft hover:bg-bordeaux hover:text-white transition-colors rounded-full px-3 py-1.5 max-w-full" title="Voir la pièce jointe">
                                <i className={`fa-solid ${(res.attachment_mime || '').includes('pdf') ? 'fa-file-pdf' : 'fa-image'}`}></i>
                                <span className="truncate max-w-[220px]">{res.attachment_name || 'Pièce jointe'}</span>
                                <i className="fa-solid fa-arrow-up-right-from-square opacity-70"></i>
                              </a>
                            )}
                          </div>
                          {res.status === 'pending' && r.status === 'open' ? (
                            <button disabled={busy} onClick={() => accept(r.id, res.id)} className="btn-primary !py-2 !px-4 text-xs"><i className="fa-solid fa-handshake mr-1.5"></i>Accepter ce devis</button>
                          ) : <span className="text-[11px] font-bold text-navy/40 uppercase tracking-wide">{res.status === 'accepted' ? '✓ Accepté' : res.status}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
