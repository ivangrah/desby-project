import React, { useEffect, useState } from 'react';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const Stars = ({ n }) => <span className="text-sun">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={`fa-${i <= n ? 'solid' : 'regular'} fa-star text-sm`}></i>)}</span>;

const CRITERIA = [['punctuality_rating', 'Ponctualité'], ['quality_rating', 'Qualité'], ['value_rating', 'Prix'], ['communication_rating', 'Communication']];

export default function ReviewsPanel() {
  const toast = useToast();
  const [reviews, setReviews] = useState(null);
  const [replying, setReplying] = useState(null);
  const [text, setText] = useState('');

  const load = () => api.get('/artisan/reviews').then((r) => setReviews(r.data.reviews)).catch(() => toast('Avis indisponibles.', 'error'));
  useEffect(() => { load(); }, []);

  const reply = async (id) => {
    try {
      await api.post(`/reviews/${id}/reply`, { artisan_reply: text });
      toast('Réponse publiée.');
      setReplying(null); setText(''); load();
    } catch (e) { toast(errorMessage(e, 'Réponse impossible.'), 'error'); }
  };

  const report = async (id) => {
    const reason = window.prompt("Pourquoi signaler cet avis ? (propos injurieux, faux avis…)");
    if (!reason?.trim()) return;
    try {
      await api.post(`/reviews/${id}/report`, { reason });
      toast("Avis signalé à l'équipe Desby.");
      load();
    } catch { toast('Signalement impossible.', 'error'); }
  };

  if (!reviews) return <div className="card h-48 animate-pulse" />;
  if (!reviews.length) return <div className="card text-center py-16 text-navy/45"><i className="fa-regular fa-star text-5xl mb-4 block"></i><p className="font-semibold">Aucun avis pour l'instant.</p><p className="text-sm mt-1">Ils apparaîtront ici après vos premières interventions terminées.</p></div>;

  return (
    <div className="space-y-4 stagger">
      {reviews.map((r) => (
        <div key={r.id} className="card space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-navy text-white flex items-center justify-center font-heading font-bold">{r.client.first_name[0]}{r.client.last_name[0]}</div>
              <div>
                <div className="font-semibold">{r.client.first_name} {r.client.last_name}</div>
                <div className="text-xs text-navy/40">{new Date(r.created_at).toLocaleDateString('fr-FR')} {r.booking?.category && `· ${r.booking.category.name}`}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Stars n={r.rating} />
              {!r.is_visible && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-600">Masqué</span>}
              {r.is_reported && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sun-soft text-navy">Signalé</span>}
            </div>
          </div>

          {r.comment && <p className="text-sm text-navy/75 leading-relaxed">{r.comment}</p>}
          <div className="flex flex-wrap gap-2">
            {CRITERIA.filter(([k]) => r[k]).map(([k, l]) => <span key={k} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-vert-pale">{l} <strong>{r[k]}/5</strong></span>)}
          </div>

          {r.artisan_reply ? (
            <div className="rounded-xl bg-vert-pale p-4 text-sm"><span className="text-xs font-bold text-bordeaux block mb-1">Votre réponse</span>{r.artisan_reply}</div>
          ) : replying === r.id ? (
            <div className="space-y-2">
              <textarea rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Remerciez le client, apportez une précision…" className="input-field" />
              <div className="flex gap-2">
                <button onClick={() => reply(r.id)} disabled={!text.trim()} className="btn-primary !py-2 text-sm">Publier</button>
                <button onClick={() => { setReplying(null); setText(''); }} className="btn-ghost !py-2 text-sm">Annuler</button>
              </div>
            </div>
          ) : (
            <div className="flex gap-4 text-sm font-semibold">
              <button onClick={() => { setReplying(r.id); setText(''); }} className="text-bordeaux hover:underline"><i className="fa-solid fa-reply mr-1"></i>Répondre</button>
              {!r.is_reported && <button onClick={() => report(r.id)} className="text-navy/40 hover:text-red-600"><i className="fa-regular fa-flag mr-1"></i>Signaler</button>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
