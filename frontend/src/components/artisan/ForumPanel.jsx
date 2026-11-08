import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Skeleton } from '../ui/Skeleton';

// Forum techniciens — ouverts aux 3 plans (Gratuit / Premium / Pro)
// Réponses/likes/épinglageurs/modérateurs admins uniquement.
export default function ForumPanel() {
  const { user } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [categories, setCategories] = useState(null);
  const [activeCat, setActiveCat] = useState('all');
  const [query, setQuery] = useState('');
  const [threads, setThreads] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [activeThread, setActiveThread] = useState(null); // thread detail modal
  const [replies, setReplies] = useState(null);
  const [newThreadOpen, setNewThreadOpen] = useState(false);

  // Form create thread
  const [form, setForm] = useState({ category_id: '', title: '', body: '', photo: null });
  const fileRef = useRef(null);

  const canPost = user?.role === 'artisan';
  const isAdmin = user?.role === 'admin';

  // Charger les catégories une fois
  useEffect(() => {
    api.get('/forum/categories').then((r) => {
      setCategories(r.data.categories || []);
      setForm((f) => (f.category_id || !r.data.categories?.length) ? f : { ...f, category_id: r.data.categories[0].id });
    }).catch(() => setCategories([]));
  }, []);

  const load = useCallback(async (p = 1, append = false) => {
    setLoading(true);
    try {
      const params = { page: p };
      if (activeCat !== 'all') params.category_id = activeCat;
      if (query.trim()) params.q = query.trim();
      const r = await api.get('/forum/threads', { params });
      const list = r.data.threads || [];
      setThreads((prev) => (append && prev ? [...prev, ...list] : list));
      setHasMore(list.length >= 15 && (r.data?.pagination?.last_page ?? 1) > p);
      setPage(p);
    } catch (e) {
      toast(errorMessage(e), 'error');
      if (!append) setThreads([]);
    } finally {
      setLoading(false);
    }
  }, [activeCat, query, toast]);

  useEffect(() => { load(1, false); }, [activeCat, /* pagination sur changement filtre */ load]);

  const openThread = async (id) => {
    setActiveThread({ loading: true });
    setReplies(null);
    try {
      const r = await api.get(`/forum/threads/${id}`);
      setActiveThread(r.data.thread);
      setReplies(r.data.replies || []);
    } catch (e) {
      toast(errorMessage(e, 'Discussion indisponible.'), 'error');
      setActiveThread(null);
    }
  };

  const toggleLike = async (type, id) => {
    try {
      const r = await api.post('/forum/react', { type, id });
      if (type === 'thread' && activeThread?.id === id) {
        setActiveThread((t) => (t ? { ...t, like_count: r.data.count, liked: r.data.liked } : t));
      } else if (type === 'reply') {
        setReplies((prev) => (prev || []).map((rep) => (rep.id === id ? { ...rep, like_count: r.data.count, liked: r.data.liked } : rep)));
      } else if (type === 'thread') {
        setThreads((prev) => (prev || []).map((t) => (t.id === id ? { ...t, like_count: r.data.count, liked: r.data.liked } : t)));
      }
    } catch (e) { toast(errorMessage(e), 'error'); }
  };

  const createThread = async (e) => {
    e.preventDefault();
    if (!canPost) return toast('Connectez-vous comme technicien.', 'error');
    const { title, body, category_id } = form;
    if (!title.trim() || title.trim().length < 4) return toast('Titre min. 4 caractères.', 'error');
    if (!body.trim() || body.trim().length < 10) return toast('Message min. 10 caractères.', 'error');
    const fd = new FormData();
    fd.append('category_id', category_id);
    fd.append('title', title.trim());
    fd.append('body', body.trim());
    if (form.photo) fd.append('photo', form.photo);
    try {
      const r = await api.post('/forum/threads', fd);
      toast(r.data.message || 'Discussion créée.', 'success');
      setNewThreadOpen(false);
      setForm((f) => ({ ...f, title: '', body: '', photo: null }));
      load(1, false);
    } catch (e) {
      toast(errorMessage(e, "Impossible de publier."), 'error');
    }
  };

  const addReply = async (e) => {
    e.preventDefault();
    const formEl = e.target;
    const body = formEl.body.value;
    const fd = new FormData();
    fd.append('body', body);
    if (formEl.photo?.files?.[0]) fd.append('photo', formEl.photo.files[0]);
    try {
      const r = await api.post(`/forum/threads/${activeThread.id}/replies`, fd);
      toast(r.data.message || 'Réponse ajoutée.', 'success');
      formEl.reset();
      openThread(activeThread.id);
    } catch (e) { toast(errorMessage(e, 'Réponse impossible.'), 'error'); }
  };

  const togglePin = async (id) => {
    if (!isAdmin) return;
    try { await api.post(`/forum/threads/${id}/pin`); openThread(id); } catch (e) { toast(errorMessage(e), 'error'); }
  };
  const toggleLock = async (id) => {
    if (!isAdmin) return;
    try { await api.post(`/forum/threads/${id}/lock`); openThread(id); } catch (e) { toast(errorMessage(e), 'error'); }
  };
  const deleteThread = async (id) => {
    if (!window.confirm('Supprimer définitivement cette discussion ?')) return;
    try { await api.delete(`/forum/threads/${id}`); setActiveThread(null); load(1, false); toast('Discussion supprimée.', 'success'); }
    catch (e) { toast(errorMessage(e), 'error'); }
  };
  const deleteReply = async (id) => {
    if (!window.confirm('Supprimer cette réponse ?')) return;
    try { await api.delete(`/forum/replies/${id}`); openThread(activeThread.id); } catch (e) { toast(errorMessage(e), 'error'); }
  };

  const catFilter = useMemo(() => ['all', ...(categories || []).map((c) => String(c.id))], [categories]);

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Sidebar : filtres + bouton nouveau */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="card">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h3 className="font-heading text-lg font-bold">Forum techniciens</h3>
            {canPost && <button onClick={() => setNewThreadOpen(true)} className="btn-primary !py-2 !px-4 text-xs"><i className="fa-solid fa-plus mr-1.5"></i>Nouveau</button>}
          </div>
          <div className="relative mb-3">
            <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-navy/30 text-sm" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un sujet…" className="input-field !pl-9 !py-2.5 text-sm w-full" />
          </div>
          <div className="divide-y divide-navy/5">
            <button onClick={() => setActiveCat('all')} className={`w-full text-left px-3 py-2 text-sm font-semibold rounded-lg transition-colors ${activeCat === 'all' ? 'bg-bordeaux text-white' : 'hover:bg-vert-soft'}`}>Tous les sujets ({threads === null ? '…' : '…'})</button>
            {(categories || []).map((c) => (
              <button key={c.id} onClick={() => setActiveCat(String(c.id))} className={`w-full text-left px-3 py-2 text-sm font-semibold rounded-lg transition-colors flex items-center justify-between gap-3 ${String(activeCat) === String(c.id) ? 'bg-bordeaux text-white' : 'hover:bg-vert-soft'}`}><span className="truncate">{c.name}</span><span className={`text-[10px] font-bold ${String(activeCat) === String(c.id) ? 'text-white/80' : 'text-navy/45'}`}>{c.threads_count}</span></button>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-navy/45 px-3">« Le rendez-vous des pros : demandez conseil, partagez vos retours d'expérience. »</p>
      </aside>

      {/* Liste */}
      <section className="lg:col-span-8 space-y-3">
        {threads === null && <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div>}
        {loading && threads?.length === 0 && <p className="text-center text-navy/45 py-8">Chargement…</p>}
        {!loading && threads?.length === 0 && (
          <div className="card text-center py-10 text-navy/50">
            <i className="fa-regular fa-comments text-3xl mb-3 block text-navy/20"></i>Aucun sujet pour le moment.{canPost && <> Ouvrez la discussion (« Nouveau »).</>}
          </div>
        )}
        {threads?.map((t) => (
          <article key={t.id} className="card group">
            <div className="flex items-start gap-3">
              {t.artisan?.avatar ? <img src={t.artisan.avatar} alt="" className="h-11 w-11 rounded-2xl object-cover shrink-0 ring-1 ring-navy/5" /> : <div className="h-11 w-11 rounded-2xl bg-bordeaux-soft text-bordeaux flex items-center justify-center font-bold text-xs shrink-0">{t.artisan?.first_name?.[0]}{t.artisan?.last_name?.[0]}</div>}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold">{t.artisan?.first_name} {t.artisan?.last_name}</span>
                  {t.artisan?.city && <span className="text-[10px] text-navy/40"><i className="fa-solid fa-location-dot mr-1"></i>{t.artisan.city}</span>}
                  {t.pinned && <span className="text-[9px] uppercase tracking-wide font-extrabold text-sun"><i className="fa-solid fa-thumbtack mr-1"></i>Épinglé</span>}
                  {t.locked && <span className="text-[9px] uppercase tracking-wide font-extrabold text-navy/35"><i className="fa-solid fa-lock mr-1"></i>Verrouillé</span>}
                </div>
                <button onClick={() => openThread(t.id)} className="mt-1 font-heading font-bold text-left text-navy hover:text-bordeaux transition-colors leading-snug">{t.title}</button>
                <p className="text-sm text-navy/65 leading-snug line-clamp-2 mt-0.5">{t.body}</p>
                {t.photo && <img loading="lazy" src={t.photo} alt="" className="mt-2 rounded-xl max-h-40 object-cover w-auto border border-navy/5" />}
                <div className="flex items-center gap-3 mt-2 text-[11px] text-navy/45">
                  {t.category && <span className="text-[10px] font-extrabold uppercase tracking-wide bg-bordeaux-soft text-bordeaux px-2 py-0.5 rounded-full">{t.category.name}</span>}
                  <button onClick={() => toggleLike('thread', t.id)} className={`flex items-center gap-1 font-bold transition-colors ${t.liked ? 'text-bordeaux' : 'hover:text-bordeaux'}`}><i className={`fa-${t.liked ? 'solid' : 'regular'} fa-heart`}></i>{t.like_count}</button>
                  <span><i className="fa-regular fa-comment mr-1"></i>{t.reply_count} réponse{(t.reply_count ?? 0) > 1 ? 's' : ''}</span>
                  <span><i className="fa-regular fa-eye mr-1"></i>{t.views}</span>
                  <span className="text-[10px]">{new Date(t.created_at).toLocaleDateString('fr-FR')}</span>
                </div>
              </div>
            </div>
          </article>
        ))}
        <div className="text-center">
          {loading && <i className="fa-solid fa-spinner animate-spin text-bordeaux text-lg"></i>}
          {hasMore && !loading && <button onClick={() => load(page + 1, true)} className="btn-outline text-sm">Charger plus</button>}
        </div>
      </section>

      {/* ===== Modale création ===== */}
      {newThreadOpen && (
        <div className="modal-backdrop">
          <form onSubmit={createThread} className="modal-panel max-w-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-2xl font-extrabold">Nouveau sujet</h3>
              <button type="button" onClick={() => setNewThreadOpen(false)} className="h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            </div>
            <div>
              <label className="label-field">Catégorie *</label>
              <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input-field">
                {(categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-field">Titre *</label>
              <input required autoFocus minLength={4} maxLength={180} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" placeholder="Ex : Refoulement de colonne montante : que faire ?" />
            </div>
            <div>
              <label className="label-field">Message * (min. 10 car.)</label>
              <textarea required minLength={10} rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="input-field" placeholder="Décrivez votre problème, ce que vous avez essayé, et la question que vous vous posez." />
            </div>
            <div>
              <label className="label-field">Photo (facultatif)</label>
              <input ref={fileRef} type="file" accept="image/*" onChange={(e) => setForm({ ...form, photo: e.target.files?.[0] || null })} className="text-sm" />
            </div>
            <button className="btn-primary w-full !py-3"><i className="fa-solid fa-paper-plane mr-2"></i>Publier</button>
          </form>
        </div>
      )}

      {/* ===== Modale thread (détail) ===== */}
      {activeThread && (
        <div className="modal-backdrop">
          <div className="modal-panel max-w-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {activeThread.loading ? (
                  <Skeleton className="h-8 w-64" />
                ) : (
                  <>
                    <h3 className="font-heading text-xl sm:text-2xl font-extrabold">{activeThread.title}</h3>
                    <p className="text-xs text-navy/50 mt-1">{activeThread.artisan?.first_name} {activeThread.artisan?.last_name} · {activeThread.category?.name} · <i className="fa-regular fa-eye mr-1"></i>{activeThread.views} vue{activeThread.views > 1 ? 's' : ''} · <i className="fa-regular fa-clock mr-1"></i>{activeThread.created_at && new Date(activeThread.created_at).toLocaleDateString('fr-FR')}</p>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {activeThread.can_pin && <button onClick={() => togglePin(activeThread.id)} className="h-9 w-9 rounded-full hover:bg-vert-soft" title="Épingler" aria-label="Épingler"><i className="fa-solid fa-thumbtack text-sm"></i></button>}
                {activeThread.can_lock && <button onClick={() => toggleLock(activeThread.id)} className="h-9 w-9 rounded-full hover:bg-vert-soft" title="Verrouiller" aria-label="Verrouiller"><i className={`fa-solid ${activeThread.locked ? 'fa-lock-open' : 'fa-lock'} text-sm`}></i></button>}
                {activeThread.can_delete && <button onClick={() => deleteThread(activeThread.id)} className="h-9 w-9 rounded-full text-red-500 hover:bg-red-50" aria-label="Supprimer"><i className="fa-solid fa-trash-can text-sm"></i></button>}
                <button onClick={() => setActiveThread(null)} className="h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark text-sm"></i></button>
              </div>
            </div>

            {activeThread.loading ? <Skeleton className="h-32" /> : (
              <>
                {activeThread.photo && <img src={activeThread.photo} alt="" className="rounded-2xl border border-navy/10 max-h-64 w-full object-cover" />}
                <p className="text-navy/80 leading-relaxed whitespace-pre-line">{activeThread.body}</p>
                <div className="flex items-center gap-3 text-xs text-navy/45 border-t border-navy/5 pt-3">
                  <button onClick={() => toggleLike('thread', activeThread.id)} className={`font-bold flex items-center gap-1.5 ${activeThread.liked ? 'text-bordeaux' : 'hover:text-bordeaux'}`}><i className={`fa-${activeThread.liked ? 'solid' : 'regular'} fa-heart`}></i>{activeThread.like_count}</button>
                  {activeThread.locked && <span className="text-navy/35"><i className="fa-solid fa-lock mr-1"></i>Discussion verrouillée</span>}
                </div>

                {/* Réponses */}
                <div className="divide-y divide-navy/5 border-t border-navy/10 pt-2">
                  {replies === null && <Skeleton className="h-16" />}
                  {replies?.length === 0 && <p className="text-sm text-navy/45 py-4 text-center">Pas encore de réponse. Soyez le premier !</p>}
                  {replies?.map((r) => (
                    <div key={r.id} className="py-3 flex items-start gap-3">
                      {r.artisan?.avatar
                        ? <img src={r.artisan.avatar} alt="" className="h-9 w-9 rounded-xl object-cover" />
                        : <div className="h-9 w-9 rounded-xl bg-bordeaux-soft text-bordeaux flex items-center justify-center font-bold text-xs">{r.artisan?.first_name?.[0]}{r.artisan?.last_name?.[0]}</div>}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold">{r.artisan?.first_name} {r.artisan?.last_name}</span>
                          <button onClick={() => toggleLike('reply', r.id)} className={`text-[11px] font-semibold ml-auto flex items-center gap-1 ${r.liked ? 'text-bordeaux' : 'text-navy/45 hover:text-bordeaux'}`}><i className={`fa-${r.liked ? 'solid' : 'regular'} fa-heart`}></i>{r.like_count}</button>
                          {r.can_delete && <button onClick={() => deleteReply(r.id)} className="text-[10px] text-red-400 hover:text-red-600"><i className="fa-solid fa-trash-can"></i></button>}
                        </div>
                        <p className="text-sm text-navy/80 mt-0.5 whitespace-pre-line">{r.body}</p>
                        {r.photo && <img src={r.photo} alt="" className="mt-1.5 rounded-lg max-h-40 border border-navy/5" />}
                        <div className="text-[10px] text-navy/35 mt-1">{new Date(r.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Répondre */}
                {!activeThread.locked && (
                  <form onSubmit={addReply} className="border-t border-navy/10 pt-3 flex items-start gap-2">
                    <input name="body" required minLength={2} placeholder="Votre réponse…" className="input-field !py-3 flex-1 min-w-0" />
                    <input name="photo" type="file" accept="image/*" className="hidden" id={`reply-photo-${activeThread.id}`} />
                    <label htmlFor={`reply-photo-${activeThread.id}`} className="h-11 w-11 rounded-full border border-navy/10 flex items-center justify-center cursor-pointer hover:bg-vert-soft" title="Ajouter une photo"><i className="fa-regular fa-image"></i></label>
                    <button type="submit" className="btn-primary !py-3 !px-5"><i className="fa-solid fa-paper-plane"></i></button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
