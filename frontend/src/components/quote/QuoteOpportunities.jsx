import React, { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Skeleton } from '../ui/Skeleton';
import EmptyFigure from '../ui/EmptyFigure';

// Côté technicien : les demandes publiées dans MES catégories, pour répondre par un devis
export default function QuoteOpportunities() {
  const toast = useToast();
  const [requests, setRequests] = useState(null);
  const [busy, setBusy] = useState(null); // id de la requête en cours d'envoi
  const [openId, setOpenId] = useState(null); // requête dont le formulaire est ouvert
  const [draft, setDraft] = useState({ amount: '', message: '' });

  const load = useCallback(async () => {
    try {
      const r = await api.get('/artisan/quote-requests');
      setRequests(r.data.requests || []);
    } catch (err) {
      toast(errorMessage(err, 'Chargement impossible.'), 'error');
      setRequests((prev) => prev || []);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const respond = async (id) => {
    if (!draft.message || draft.message.trim().length < 10) {
      toast('Votre message doit faire au moins 10 caractères.', 'error'); return;
    }
    setBusy(id);
    try {
      await api.post(`/artisan/quote-requests/${id}/respond`, {
        amount: draft.amount ? Number(draft.amount) : undefined,
        message: draft.message.trim(),
      });
      toast('Votre devis est envoyé.', 'success');
      setOpenId(null);
      setDraft({ amount: '', message: '' });
      load();
    } catch (err) {
      toast(errorMessage(err, "Envoi impossible."), 'error');
    } finally { setBusy(null); }
  };

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-heading text-xl font-bold">Demandes de devis ouvertes</h3>
          <p className="text-sm text-navy/55 mt-1">Des clients proches de vous décrivent leur besoin. Répondez avec un prix pour gagner le chantier.</p>
        </div>
        <button onClick={load} className="btn-outline !py-2 text-sm"><i className="fa-solid fa-rotate mr-1.5"></i>Actualiser</button>
      </div>

      {requests === null ? (
        <div className="space-y-4"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
      ) : requests.length === 0 ? (
        <div className="card text-center py-12 text-navy/50"><EmptyFigure className="mx-auto mb-3 h-24 w-24" />Aucune demande ouverte dans vos catégories pour le moment.</div>
      ) : requests.map((r) => (
        <div key={r.id} className="card space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h4 className="font-bold">{r.title}</h4>
              <p className="text-xs text-navy/50 mt-1">
                <i className="fa-solid fa-toolbox mr-1"></i>{r.category?.name}
                <i className="fa-solid fa-location-dot mx-1.5"></i>{r.city}
                {r.desired_date && <><i className="fa-regular fa-calendar ml-1.5 mr-1"></i>Souhaitée le {r.desired_date}</>}
                {r.budget ? <><i className="fa-solid fa-coins mx-1.5"></i>Budget client : {Number(r.budget).toLocaleString('fr-FR')} FCFA</> : null}
              </p>
              <p className="text-sm text-navy/70 mt-2">{r.description}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="rounded-full bg-navy/5 px-3 py-1 text-[11px] font-bold text-navy/55"><i className="fa-solid fa-users mr-1"></i>{r.responses_count ?? 0} devis envoyé{(r.responses_count ?? 0) > 1 ? 's' : ''}</span>
              {r.my_response ? (
                <span className="text-[11px] font-bold text-vert"><i className="fa-solid fa-circle-check mr-1"></i>Votre devis envoyé{r.my_response.amount ? ` — ${Number(r.my_response.amount).toLocaleString('fr-FR')} FCFA` : ''}</span>
              ) : (
                <button onClick={() => setOpenId(openId === r.id ? null : r.id)} className="btn-primary !py-2 !px-4 text-xs">{openId === r.id ? 'Fermer' : 'Répondre'}</button>
              )}
            </div>
          </div>

          {openId === r.id && !r.my_response && (
            <form onSubmit={(e) => { e.preventDefault(); respond(r.id); }} className="rounded-2xl bg-vert-soft/40 border border-vert-soft p-4 space-y-3">
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="label-field !text-xs">Votre prix (FCFA)</label>
                  <input type="number" min="100" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} className="input-field !py-2.5" placeholder="Ex : 45000 (facultatif)" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-field !text-xs">Message * (min. 10 caractères)</label>
                  <input autoFocus value={draft.message} onChange={(e) => setDraft({ ...draft, message: e.target.value })} className="input-field !py-2.5" placeholder="Ce que vous proposez, vos délais, vos garanties…" />
                </div>
              </div>
              <button disabled={busy === r.id} className="btn-primary w-full !py-3">{busy === r.id ? 'Envoi…' : 'Envoyer mon devis'}</button>
            </form>
          )}
        </div>
      ))}
    </div>
  );
}
