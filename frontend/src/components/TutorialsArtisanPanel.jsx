import React, { useCallback, useEffect, useRef, useState } from 'react';
import api, { errorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import EmptyFigure from './ui/EmptyFigure';
import LongPress from './ui/LongPress';

// Espace artisan « Tutoriels » : publier une vidéo (validation administration) + gérer ses tutos
const STATUS_TXT = { draft: 'En attente de validation', published: 'Publié', rejected: 'Refusé' };
const STATUS_TONE = { draft: 'bg-sun-soft text-[#a07400]', published: 'bg-vert text-white', rejected: 'bg-red-50 text-red-600' };

export default function TutorialsArtisanPanel() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);
  const [categories, setCategories] = useState([]);
  const [openId, setOpenId] = useState(null);
  const fileRef = useRef(null);
  const thumbRef = useRef(null);
  const [form, setForm] = useState({ title: '', description: '', category_id: '', price: '', video: null, thumbnail: null });

  const load = useCallback(() => {
    api.get('/artisan/tutorials').then((r) => setRows(r.data.tutorials || [])).catch(() => setRows([]));
  }, []);
  useEffect(() => { load(); api.get('/categories').then((r) => setCategories(r.data.categories || [])).catch(() => setCategories([])); }, [load]);

  const total = rows?.reduce((s, t) => s + ((t.purchase_count || 0)), 0) ?? 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || form.description.trim().length < 20 || !form.video) {
      toast('Titre, description (min. 20 caractères) et vidéo sont requis.', 'error'); return;
    }
    if ((Number(form.price) || 0) < 100) {
      toast('Le prix minimum est de 100 FCFA.', 'error'); return;
    }
    if (form.video.size > 150 * 1024 * 1024) {
      toast('La vidéo dépasse 150 Mo. Compressez-la avant de réessayer.', 'error'); return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('description', form.description.trim());
      fd.append('price', String(Number(form.price) || 0));
      if (form.category_id) fd.append('category_id', String(form.category_id));
      fd.append('video', form.video);
      if (form.thumbnail) fd.append('thumbnail', form.thumbnail);
      await api.post('/artisan/tutorials', fd, { timeout: 600000 });
      toast('Tutoriel soumis : l’équipe Desby vérifie avant publication.', 'success');
      setOpenId(null);
      setForm({ title: '', description: '', category_id: '', price: '', video: null, thumbnail: null });
      if (fileRef.current) fileRef.current.value = '';
      if (thumbRef.current) thumbRef.current.value = '';
      load();
    } catch (err) {
      const msg = err?.response?.status === 413
        ? 'La vidéo est trop volumineuse pour le serveur. Réduisez sa taille puis réessayez.'
        : errorMessage(err, 'Envoi impossible. Vérifiez votre connexion et la taille de la vidéo.');
      toast(msg, 'error');
    } finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (!window.confirm('Supprimer ce tutoriel ? Les achats réalisés restent valables pour vos clients.')) return;
    try { await api.delete(`/artisan/tutorials/${id}`); toast('Tutoriel supprimé.', 'success'); load(); } catch (e) { toast(errorMessage(e, 'Suppression impossible.'), 'error'); }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
      {/* Publier */}
      <div className="xl:col-span-2 space-y-4">
        <div className="card flex items-center gap-4 bg-gradient-to-br from-bordeaux to-[#4E1522] text-white border-0 !p-5 sm:!p-6">
          <img src="/illustrations/tuto-publish.jpeg" alt="" className="h-28 sm:h-40 object-contain shrink-0 drop-shadow-xl" />
          <div className="min-w-0 space-y-2">
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold leading-tight">Partagez votre savoir.</h2>
            <p className="text-sm text-white/85">Chaque vente vous reverse <strong>80 %</strong> (Desby se garde 20 % pour la maintenance). Acheter votre tuto fait grossir votre réputation.</p>
            <button onClick={() => setOpenId('new')} className="btn-primary !bg-sun !text-navy !py-2.5 hover:!bg-white text-sm"><i className="fa-solid fa-clapperboard mr-2"></i>Je publie un tutoriel</button>
          </div>
        </div>

        {rows === null ? <Skeletons /> : rows.length === 0 ? (
          <div className="card text-center py-10 text-navy/55"><EmptyFigure className="mx-auto mb-2 h-24 w-24" /><p className="font-semibold">Aucun tutoriel publié pour le moment.</p><p className="text-sm mt-1">Publiez votre première vidéo ou votre premier PDF : ça rapporte !</p></div>
        ) : (
          <div className="space-y-3">
            {rows.map((t) => (
              <div key={t.id} className="card flex items-center gap-4">
                {t.thumbnail ? <img src={t.thumbnail} alt="" className="h-20 w-32 rounded-xl object-cover border border-navy/10" /> : (
                  <div className="h-20 w-32 rounded-xl bg-navy/5 flex items-center justify-center text-navy/30"><i className="fa-solid fa-video text-2xl" /></div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap"><h4 className="font-heading font-bold">{t.title}</h4><span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${STATUS_TONE[t.status]}`}>{STATUS_TXT[t.status]}</span></div>
                  <div className="text-xs text-navy/50 mt-1 flex items-center gap-2 flex-wrap"><span>{t.category?.name || 'Général'}</span><span>·</span><span className="font-bold text-bordeaux">{Number(t.price || 0).toLocaleString('fr-FR')} FCFA</span><span>·</span><span><i className="fa-solid fa-cart-shopping mr-1"></i>{t.purchase_count ?? 0} vente{(t.purchase_count ?? 0) > 1 ? 's' : ''}</span></div>
                  {t.status === 'rejected' && t.rejection_reason && <p className="text-xs text-red-600 mt-1.5"><i className="fa-solid fa-circle-exclamation mr-1"></i>{t.rejection_reason}</p>}
                </div>
                <LongPress onConfirm={() => remove(t.id)} className="h-10 w-10 shrink-0 rounded-xl bg-red-50 text-red-500 flex items-center justify-center" tone="danger" aria-label="Maintiens pour supprimer"><i className="fa-solid fa-trash text-sm"></i></LongPress>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mon catalogue (ratio visuel) */}
      <div className="space-y-4">
        <div className="card">
          <h3 className="font-heading font-bold flex items-center gap-2 mb-2"><i className="fa-solid fa-trophy text-sun"></i>Pourquoi publier ?</h3>
          <ol className="text-sm text-navy/70 space-y-2 list-decimal list-inside">
            <li>Le tuto apparaît sur le catalogue « Marché des tutos », vu par des milliers d'acheteurs.</li>
            <li>Toutes les ventes sont <strong>80 % pour vous</strong> (payées sur Genius Pay).</li>
            <li>Plus vous publiez, plus les clients vous font confiance et achètent vos interventions.</li>
          </ol>
        </div>
        <div className="card text-center py-6">
          <i className="fa-solid fa-coins text-4xl text-sun mb-2"></i>
          <p className="text-[10px] font-bold uppercase tracking-widest text-navy/45">Recettes de tutos</p>
          <p className="font-heading text-3xl font-extrabold text-bordeaux mt-1">{total.toLocaleString('fr-FR')} vente{total > 1 ? 's' : ''}</p>
          <p className="text-[11px] text-navy/50 mt-1">Les reversements sont envoyés sur votre wallet Mobile Money à la demande.</p>
        </div>
      </div>

      {/* Modal publication */}
      {openId === 'new' && (
        <div className="modal-backdrop" onClick={() => setOpenId(null)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="modal-panel max-w-lg space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-xl font-extrabold">Publier un tutoriel</h3>
              <button type="button" onClick={() => setOpenId(null)} className="h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            </div>
            <div><label className="label-field">Titre *</label><input required autoFocus minLength={6} maxLength={180} className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex : Remplacer un robinet qui fuit en 5 minutes" /></div>
            <div><label className="label-field">Description * (min. 20 caractères)</label><textarea required minLength={20} rows={3} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Étapes, outils, matériel, prix, vérifications." /></div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label className="label-field">Métier</label><select className="input-field" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}><option value="">Sélectionnez</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div><label className="label-field">Prix (FCFA) *</label><input required type="number" min="100" className="input-field" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Ex : 5000" /></div>
            </div>
            <div><label className="label-field !text-xs">Vignette (image, max 2 Mo)</label><input ref={thumbRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setForm({ ...form, thumbnail: e.target.files?.[0] || null })} className="text-sm" />{form.thumbnail && <p className="text-[11px] text-vert font-bold mt-1"><i className="fa-solid fa-check"></i> {form.thumbnail.name}</p>}</div>
            <div><label className="label-field !text-xs">Vidéo * (MP4, WebM, MOV, max 150 Mo)</label><input ref={fileRef} required type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" onChange={(e) => setForm({ ...form, video: e.target.files?.[0] || null })} className="text-sm" />{form.video && <p className="text-[11px] text-vert font-bold mt-1"><i className="fa-solid fa-circle-check"></i> {form.video.name} ({(form.video.size / 1024 / 1024).toFixed(1)} Mo)</p>}<p className="text-[11px] text-navy/45 mt-1">Après envoi, votre tutoriel est vérifié par l’équipe Desby avant d’être visible sur le marché.</p></div>
            <button disabled={busy} className="btn-primary w-full">{busy ? 'Envoi…' : 'Soumettre pour publication'}</button>
          </form>
        </div>
      )}
    </div>
  );
}

function Skeletons() {
  return <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-vert-soft/40" />)}</div>;
}
