import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { Skeleton } from '../ui/Skeleton';
import { DEFAULT_AVATAR } from '../../constants/avatar';
import LongPress from '../ui/LongPress';

// Forum techniciens — layout 3 colonnes inspiré de « Bootstrap Forum »
// Gauche : forums · Centre : fil · Droite : contributeurs / recommandés
export default function ForumPanel() {
  const { user } = useAuth();
  const toast = useToast();

  const [categories, setCategories] = useState(null);
  const [activeCat, setActiveCat] = useState('all');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('popular'); // popular | featured | recent | unanswered
  const [threads, setThreads] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [activeThread, setActiveThread] = useState(null); // modal thread ouvert
  const [replies, setReplies] = useState(null);
  const [newThreadOpen, setNewThreadOpen] = useState(false);

  // Formulaire nouveau sujet
  const [form, setForm] = useState({ category_id: '', title: '', body: '', photo: null });
  const fileRef = useRef(null);
  // Enregistrements (signet local) + états de soumission + édition auteur
  const [bookmarks, setBookmarks] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem('desby.forum.bookmarks') || '[]'); } catch { return []; }
  });
  const [submitting, setSubmitting] = useState(false);
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', body: '' });
  const [searchParams, setSearchParams] = useSearchParams();
  const openedOnce = useRef(null);

  const canPost = user?.role === 'artisan' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  // Chargement initial des catégories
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

  useEffect(() => { load(1, false); }, [activeCat, query]);

  // Ouvrir un sujet (charger le détail)
  const openThread = async (id) => {
    setEditMode(false);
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
    if (!canPost) return toast('Réservé aux techniciens.', 'error');
    const { title, body, category_id } = form;
    if (!title.trim() || title.trim().length < 4) return toast('Titre min. 4 caractères.', 'error');
    if (!body.trim() || body.trim().length < 10) return toast('Message min. 10 caractères.', 'error');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('category_id', category_id);
      fd.append('title', title.trim());
      fd.append('body', body.trim());
      if (form.photo) fd.append('photo', form.photo);
      const r = await api.post('/forum/threads', fd);
      toast(r.data.message || 'Discussion créée.', 'success');
      setNewThreadOpen(false);
      setForm((f) => ({ ...f, title: '', body: '', photo: null }));
      load(1, false);
    } catch (e) { toast(errorMessage(e, 'Impossible de publier.'), 'error'); }
    finally { setSubmitting(false); }
  };

  const addReply = async (e) => {
    e.preventDefault();
    const formEl = e.target;
    const fd = new FormData();
    fd.append('body', formEl.body.value);
    if (formEl.photo?.files?.[0]) fd.append('photo', formEl.photo.files[0]);
    setReplySubmitting(true);
    try {
      const r = await api.post(`/forum/threads/${activeThread.id}/replies`, fd);
      toast(r.data.message || 'Réponse ajoutée.', 'success');
      formEl.reset();
      openThread(activeThread.id);
    } catch (err) { toast(errorMessage(err, 'Réponse impossible.'), 'error'); }
    finally { setReplySubmitting(false); }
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
    if (!window.confirm('Supprimer cette discussion ?')) return;
    try { await api.delete(`/forum/threads/${id}`); setActiveThread(null); load(1, false); toast('Discussion supprimée.', 'success'); }
    catch (e) { toast(errorMessage(e), 'error'); }
  };
  const deleteReply = async (id) => {
    if (!window.confirm('Supprimer cette réponse ?')) return;
    try { await api.delete(`/forum/replies/${id}`); openThread(activeThread.id); } catch (e) { toast(errorMessage(e), 'error'); }
  };

  const toggleBookmark = (t) => {
    setBookmarks((prev) => {
      const exists = prev.includes(t.id);
      const next = exists ? prev.filter((x) => x !== t.id) : [...prev, t.id];
      try { window.localStorage.setItem('desby.forum.bookmarks', JSON.stringify(next)); } catch { /* stockage indisponible */ }
      toast(exists ? 'Retiré des sujets enregistrés.' : 'Sujet enregistré.', 'success');
      return next;
    });
  };
  const shareThread = (t) => {
    const url = `${window.location.origin}/artisan/dashboard/forum?thread=${t.id}`;
    const done = () => toast('Lien du sujet copié dans le presse-papier.', 'success');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => toast('Impossible de copier le lien.', 'error'));
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = url; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch { toast('Impossible de copier le lien.', 'error'); }
    document.body.removeChild(ta);
  };
  const reportThread = (t) => {
    const reason = window.prompt('Pourquoi signaler ce sujet ? (propos, contenu abusif, faux profil…)');
    if (!reason?.trim()) return;
    api.post(`/forum/threads/${t.id}/report`, { reason: reason.trim() })
      .then((r) => toast(r.data.message || 'Sujet signalé.', 'success'))
      .catch((e) => toast(errorMessage(e, 'Signalement impossible.'), 'error'));
  };
  const startEdit = (t) => {
    setEditForm({ title: t.title || '', body: t.body || '' });
    setEditMode(true);
  };
  const saveEdit = async () => {
    if (!activeThread?.id) return;
    if (editForm.title.trim().length < 4) return toast('Titre min. 4 caractères.', 'error');
    if (editForm.body.trim().length < 10) return toast('Message min. 10 caractères.', 'error');
    setSubmitting(true);
    try {
      const r = await api.patch(`/forum/threads/${activeThread.id}`, { title: editForm.title.trim(), body: editForm.body.trim() });
      toast(r.data.message || 'Sujet modifié.', 'success');
      setEditMode(false);
      openThread(activeThread.id);
      load(page, true);
    } catch (e) { toast(errorMessage(e, 'Modification impossible.'), 'error'); }
    finally { setSubmitting(false); }
  };
  // Deep-link : /artisan/dashboard/forum?thread=ID ouvre le sujet directement
  useEffect(() => {
    const tid = Number(searchParams.get('thread'));
    if (tid && openedOnce.current !== tid) {
      openedOnce.current = tid;
      openThread(tid);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const closeThreadModal = () => {
    setActiveThread(null);
    setEditMode(false);
    if (searchParams.get('thread')) {
      const p = new URLSearchParams(searchParams);
      p.delete('thread');
      setSearchParams(p, { replace: true });
    }
  };

  // Tabs: popular | featured | recent | unanswered — filtrer côté client pour MVP
  const filtered = useMemo(() => {
    if (!threads) return null;
    let list = [...threads];
    if (tab === 'saved') return list.filter(t => bookmarks.includes(t.id));
    if (tab === 'featured') return list.filter(t => t.pinned).concat(list.filter(t => !t.pinned)); // épinglés en haut
    if (tab === 'recent') return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    if (tab === 'unanswered') return list.filter(t => (t.reply_count || 0) === 0);
    // popular: tri par likes desc puis réponses
    return list.sort((a, b) => ((b.like_count || 0) - (a.like_count || 0)) || ((b.reply_count || 0) - (a.reply_count || 0)));
  }, [threads, tab, bookmarks]);

  // Top contributeurs : collaborateurs récents / plus actifs (dérivés des threads visibles)
  const contributors = useMemo(() => {
    if (!threads) return [];
    const counts = {};
    for (const t of threads) {
      const id = t.artisan?.id;
      if (!id) continue;
      counts[id] = counts[id] || { id, name: `${t.artisan.first_name} ${t.artisan.last_name}`, avatar: t.artisan.avatar, count: 0 };
      counts[id].count += (t.reply_count || 0) + 1;
    }
    return Object.values(counts).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [threads]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

      {/* ===== Colonne gauche : liste des forums ===== */}
      <aside className="lg:col-span-3 space-y-4">
        <div className="card">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-heading text-base font-extrabold flex items-center gap-2"><i className="fa-solid fa-comments text-bordeaux"></i> Forums</h3>
            {canPost && <button onClick={() => setNewThreadOpen(true)} className="h-9 w-9 rounded-full bg-bordeaux text-white flex items-center justify-center" title="Nouvelle discussion"><i className="fa-solid fa-plus text-sm"></i></button>}
          </div>
          <div className="relative mb-2">
            <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-navy/30 text-xs" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher…" className="input-field !pl-9 !py-2.5 text-xs w-full" />
          </div>
          <div className="space-y-1">
            <button onClick={() => setActiveCat('all')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors ${activeCat === 'all' ? 'bg-bordeaux text-white' : 'hover:bg-vert-soft'}`}><i className="fa-solid fa-layer-group w-5 text-center" /><span className="text-sm font-semibold flex-1">Tous</span><span className="text-[10px] font-bold opacity-70">{threads === null ? '…' : threads.length}</span></button>
            {(categories || []).map((c) => (
              <button key={c.id} onClick={() => setActiveCat(String(c.id))} className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors ${String(activeCat) === String(c.id) ? 'bg-bordeaux text-white' : 'hover:bg-vert-soft'}`}><i className="fa-solid fa-message w-5 text-center opacity-75" /><span className="text-sm font-semibold flex-1 truncate">{c.name}</span><span className="text-[10px] font-bold opacity-70">{c.threads_count}</span></button>
            ))}
          </div>
        </div>

        {/* Encadré illustration */}
        <div className="card text-center py-5 px-4 bg-gradient-to-b from-vert-pale to-white rounded-2xl">
          <img src="/icons/discussion.jpeg" alt="Discussion" className="w-36 h-36 object-contain mx-auto opacity-70" />
          <p className="text-xs text-navy/60 mt-2 font-medium">« Le forum des pros : posez vos questions, échangez vos solutions. »</p>
        </div>
      </aside>

      {/* ===== Colonne centrale : fil ===== */}
      <section className="lg:col-span-6 space-y-3">
        {/* Tabs */}
        <div className="card !p-2 flex flex-wrap gap-1">
          {[{ id: 'popular', label: 'Populaires' }, { id: 'featured', label: 'À la une' }, { id: 'recent', label: 'Récents' }, { id: 'unanswered', label: 'Sans réponse' }, { id: 'saved', label: 'Enregistrés' }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${tab === t.id ? 'bg-navy text-white' : 'text-navy/55 hover:text-navy hover:bg-vert-soft'}`}>{t.label}</button>
          ))}
        </div>

        {filtered === null && <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-vert-soft/40" />)}</div>}
        {filtered?.length === 0 && (
          <div className="card text-center py-10 text-navy/45">
            <img src="/icons/community.jpeg" alt="" className="w-28 h-28 object-contain mx-auto mb-3 opacity-40" />
            <p className="font-semibold">{tab === 'saved' ? 'Aucun sujet enregistré' : 'Aucun sujet'}</p>
            <p className="text-xs mt-1">{tab === 'saved' ? 'Appuyez sur le signet d’un sujet pour le retrouver ici.' : 'Active la discussion (« + Nouveau »).'}</p>
          </div>
        )}
        {filtered?.map((t) => (
          <article key={t.id} className="card group">
            <div className="flex items-start gap-3">
              <img src={t.artisan?.avatar || DEFAULT_AVATAR} alt="" className="h-10 w-10 rounded-xl object-cover shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold truncate">{t.artisan?.first_name} {t.artisan?.last_name?.[0]}.</span>
                  {t.category && <span className="text-[9px] font-extrabold uppercase tracking-wide bg-bordeaux-soft text-bordeaux px-2 py-0.5 rounded-full shrink-0">{t.category.name}</span>}
                  {t.pinned && <i className="fa-solid fa-thumbtack text-sun text-[10px]" title="Épinglé" />}
                  {t.locked && <i className="fa-solid fa-lock text-navy/30 text-[10px]" title="Verrouillé" />}
                </div>
                <button onClick={() => openThread(t.id)} className="mt-0.5 font-heading font-bold text-sm text-left text-navy hover:text-bordeaux transition-colors line-clamp-2">{t.title}</button>
                <p className="text-[11px] text-navy/60 leading-snug line-clamp-1 mt-0.5">{t.body}</p>
                <div className="flex items-center gap-3 mt-1.5 text-[10px] text-navy/45">
                  <button onClick={() => toggleLike('thread', t.id)} className={`font-bold flex items-center gap-1 transition-colors ${t.liked ? 'text-bordeaux' : 'hover:text-bordeaux'}`}><i className={`fa-${t.liked ? 'solid' : 'regular'} fa-heart text-xs`}></i>{t.like_count}</button>
                  <span><i className="fa-regular fa-comment mr-1"></i>{t.reply_count}</span>
                  <span><i className="fa-regular fa-eye mr-1"></i>{t.views}</span>
                  <span>{new Date(t.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
                  <span className="ml-auto flex items-center gap-1">
                    <button onClick={() => shareThread(t)} title="Partager le sujet" className="h-7 w-7 rounded-full flex items-center justify-center text-navy/40 hover:text-bordeaux hover:bg-vert-soft transition-colors" aria-label="Partager le sujet"><i className="fa-solid fa-share-nodes text-xs"></i></button>
                    <button onClick={() => toggleBookmark(t)} title={bookmarks.includes(t.id) ? 'Retirer des enregistrements' : 'Enregistrer ce sujet'} aria-label="Enregistrer le sujet" className={`h-7 w-7 rounded-full flex items-center justify-center transition-colors ${bookmarks.includes(t.id) ? 'text-sun bg-sun-soft ring-1 ring-sun/40' : 'text-navy/40 hover:text-navy hover:bg-vert-soft'}`}><i className={`fa-${bookmarks.includes(t.id) ? 'solid' : 'regular'} fa-bookmark text-xs`}></i></button>
                  </span>
                </div>
              </div>
            </div>
          </article>
        ))}
        {hasMore && <div className="text-center"><button onClick={() => load(page + 1, true)} className="btn-outline !py-2 text-xs">Charger plus</button></div>}
      </section>

      {/* ===== Colonne droite : contributeurs / recommandations ===== */}
      <aside className="lg:col-span-3 space-y-4">
        <div className="card">
          <h3 className="font-heading text-sm font-extrabold flex items-center gap-2 mb-2"><i className="fa-solid fa-medal text-sun"></i> Top contributeurs</h3>
          <div className="divide-y divide-navy/5">
            {contributors.length === 0 && <p className="text-xs text-navy/40 py-3 text-center">Soyez le premier contributeur.</p>}
            {contributors.map((c) => (
              <div key={c.id} className="flex items-center gap-3 py-2">
                <img src={c.avatar || DEFAULT_AVATAR} alt="" className="h-9 w-9 rounded-full object-cover ring-1 ring-navy/5" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate">{c.name}</div>
                  <div className="text-[10px] text-navy/45">{c.count} contribution{c.count > 1 ? 's' : ''}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recommandations (featured threads recommended) */}
        <div className="card">
          <h3 className="font-heading text-sm font-extrabold flex items-center gap-2 mb-2"><i className="fa-solid fa-lightbulb text-sun"></i> À la une</h3>
          <div className="space-y-2">
            {filtered?.filter(t => t.pinned).slice(0, 2).map(t => (
              <button key={t.id} onClick={() => openThread(t.id)} className="w-full text-left p-2 rounded-xl hover:bg-vert-soft transition-colors">
                <div className="text-xs font-bold line-clamp-2 text-navy leading-snug">{t.title}</div>
                <div className="text-[10px] text-navy/45 mt-1 line-clamp-1">{t.body}</div>
              </button>
            ))}
            {(!filtered || filtered.filter(t => t.pinned).length === 0) && <p className="text-xs text-navy/40 py-3 text-center">Épinglez des sujets pour les voir ici.</p>}
          </div>
        </div>

        {/* Illustration discuters */}
        <div className="card text-center py-4 bg-navy text-white rounded-2xl">
          <img src="/icons/community.jpeg" alt="Communauté" className="w-24 h-24 object-contain mx-auto invert opacity-70" style={{ filter: 'hue-rotate(180deg) saturate(0.6)' }} />
          <p className="text-xs font-bold uppercase tracking-widest text-sun mt-1">Communauté Desby</p>
          <p className="text-[11px] text-white/70">Les techniciens s'entraident.</p>
        </div>
      </aside>

      {/* ===== Modale nouveau sujet ===== */}
      {newThreadOpen && (
        <div className="modal-backdrop">
          <form onSubmit={createThread} className="modal-panel max-w-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-xl font-extrabold">Nouveau sujet</h3>
              <button type="button" onClick={() => setNewThreadOpen(false)} className="h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            </div>
            <div>
              <label className="label-field">Catégorie *</label>
              <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input-field">
                {(categories || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-field">Titre *</label>
              <input required autoFocus minLength={4} maxLength={180} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" placeholder="Ex : Refoulement de colonne montante : la stratégie" />
            </div>
            <div>
              <label className="label-field">Message * (min. 10 caractères)</label>
              <textarea required minLength={10} rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="input-field" placeholder="Décrivez votre cas, vos essais, la question." />
            </div>
            <div>
              <label className="label-field">Photo (facultatif)</label>
              <input ref={fileRef} type="file" accept="image/*" onChange={(e) => setForm({ ...form, photo: e.target.files?.[0] || null })} className="text-sm" />
            </div>
            <button disabled={submitting} className="btn-primary w-full !py-3 disabled:opacity-70 disabled:cursor-wait">{submitting ? <i className="fa-solid fa-spinner animate-spin mr-2"></i> : <i className="fa-solid fa-paper-plane mr-2"></i>}Publier</button>
          </form>
        </div>
      )}

      {/* ===== Modale détail thread ===== */}
      {activeThread && (
        <div className="modal-backdrop">
          <div className="modal-panel max-w-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {activeThread.loading ? <Skeleton className="h-7 w-56" /> : (
                  <>
                    <h3 className="font-heading text-lg font-extrabold">{activeThread.title}</h3>
                    <p className="text-[10px] text-navy/45 mt-0.5">{activeThread.artisan?.first_name} {activeThread.artisan?.last_name?.[0]}. · {activeThread.category?.name} · <i className="fa-regular fa-eye mr-1"></i>{activeThread.views} · {activeThread.created_at && new Date(activeThread.created_at).toLocaleDateString('fr-FR')}</p>
                  </>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {(activeThread.can_delete || isAdmin) && <button onClick={() => startEdit(activeThread)} className="h-8 w-8 rounded-full hover:bg-vert-soft" aria-label="Modifier" title="Modifier le sujet"><i className="fa-solid fa-pen text-xs"></i></button>}
                <button onClick={() => shareThread(activeThread)} className="h-8 w-8 rounded-full hover:bg-vert-soft" aria-label="Partager" title="Partager le sujet"><i className="fa-solid fa-share-nodes text-xs"></i></button>
                <button onClick={() => toggleBookmark(activeThread)} className={`h-8 w-8 rounded-full hover:bg-vert-soft ${bookmarks.includes(activeThread.id) ? 'text-sun' : ''}`} aria-label="Enregistrer" title="Enregistrer le sujet"><i className={`fa-${bookmarks.includes(activeThread.id) ? 'solid' : 'regular'} fa-bookmark text-xs`}></i></button>
                <button onClick={() => reportThread(activeThread)} className="h-8 w-8 rounded-full hover:bg-vert-soft" aria-label="Signaler" title="Signaler le sujet"><i className="fa-solid fa-flag text-xs"></i></button>
                {activeThread.can_pin && <button onClick={() => togglePin(activeThread.id)} className="h-8 w-8 rounded-full hover:bg-vert-soft" aria-label="Épingler"><i className="fa-solid fa-thumbtack text-xs"></i></button>}
                {activeThread.can_lock && <button onClick={() => toggleLock(activeThread.id)} className="h-8 w-8 rounded-full hover:bg-vert-soft" aria-label="Verrouiller"><i className={`fa-solid ${activeThread.locked ? 'fa-lock-open' : 'fa-lock'} text-xs`}></i></button>}
                {activeThread.can_delete && <LongPress onConfirm={() => deleteThread(activeThread.id)} className="h-8 w-8 rounded-full bg-red-50 text-red-500 hover:text-red-700 hover:bg-red-100" tone="danger" aria-label="Maintiens pour supprimer le sujet" disabled={false}><i className="fa-solid fa-trash-can text-xs"></i></LongPress>}
                <button onClick={closeThreadModal} className="h-8 w-8 rounded-full hover:bg-vert-soft" aria-label="Fermer" title="Fermer"><i className="fa-solid fa-xmark"></i></button>
              </div>
            </div>
            {activeThread.loading ? <Skeleton className="h-40" /> : (
              <>
                {editMode ? (
                  <form onSubmit={(e) => { e.preventDefault(); saveEdit(); }} className="space-y-3 rounded-2xl border border-sun/40 bg-sun-soft/30 p-4">
                    <div>
                      <label className="label-field" htmlFor="edit-title">Titre *</label>
                      <input id="edit-title" required minLength={4} maxLength={180} value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} className="input-field" />
                    </div>
                    <div>
                      <label className="label-field" htmlFor="edit-body">Message * (min. 10 caractères)</label>
                      <textarea id="edit-body" required minLength={10} maxLength={4000} rows={4} value={editForm.body} onChange={(e) => setEditForm({ ...editForm, body: e.target.value })} className="input-field" />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button type="submit" disabled={submitting} className="btn-primary !py-2 !px-4 text-xs disabled:opacity-70">{submitting ? <i className="fa-solid fa-spinner animate-spin mr-1.5"></i> : <i className="fa-solid fa-check mr-1.5"></i>}Enregistrer</button>
                      <button type="button" onClick={() => setEditMode(false)} className="btn-ghost !py-2 !px-4 text-xs">Annuler</button>
                    </div>
                  </form>
                ) : (
                  <>
                    {activeThread.photo && <img src={activeThread.photo} alt="" className="rounded-2xl border border-navy/10 max-h-64 w-full object-cover" />}
                    <p className="text-navy/80 leading-relaxed whitespace-pre-line">{activeThread.body}</p>
                  </>
                )}
                <div className="flex items-center gap-3 text-[11px] border-t border-navy/5 pt-3">
                  <button onClick={() => toggleLike('thread', activeThread.id)} className={`font-bold flex items-center gap-1.5 ${activeThread.liked ? 'text-bordeaux' : 'text-navy/50 hover:text-bordeaux'}`}><i className={`fa-${activeThread.liked ? 'solid' : 'regular'} fa-heart`}></i>{activeThread.like_count}</button>
                </div>

                <div className="divide-y divide-navy/5 border-t border-navy/10 pt-1">
                  {replies === null && <Skeleton className="h-12" />}
                  {replies?.length === 0 && <p className="text-xs text-navy/45 py-4 text-center">Pas encore de réponse.</p>}
                  {replies?.map((r) => (
                    <div key={r.id} className="py-2.5 flex items-start gap-2.5">
                      <img src={r.artisan?.avatar || DEFAULT_AVATAR} alt="" className="h-8 w-8 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold">{r.artisan?.first_name} {r.artisan?.last_name?.[0]}.</span>
                          <button onClick={() => toggleLike('reply', r.id)} className={`text-[10px] font-semibold ml-auto flex items-center gap-1 ${r.liked ? 'text-bordeaux' : 'text-navy/45 hover:text-bordeaux'}`}><i className={`fa-${r.liked ? 'solid' : 'regular'} fa-heart text-[10px]`}></i>{r.like_count}</button>
                          {(isAdmin || r.can_delete) && <LongPress onConfirm={() => deleteReply(r.id)} className="h-7 w-7 rounded-full bg-red-50/70 text-[10px] text-red-400 hover:text-red-700" tone="danger" aria-label="Maintiens pour supprimer la réponse"><i className="fa-solid fa-trash-can"></i></LongPress>}
                        </div>
                        <p className="text-xs text-navy/80 whitespace-pre-line">{r.body}</p>
                        {r.photo && <img src={r.photo} alt="" className="mt-1 rounded-lg max-h-32 border border-navy/5" />}
                        <div className="text-[9px] text-navy/35 mt-0.5">{new Date(r.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {!activeThread.locked && (
                  <form onSubmit={addReply} className="border-t border-navy/10 pt-2 flex items-center gap-2">
                    <input name="body" required minLength={2} placeholder="Votre réponse…" className="input-field !py-2.5 flex-1 min-w-0 text-xs" />
                    <input name="photo" type="file" accept="image/*" className="hidden" id={`rp-${activeThread.id}`} />
                    <label htmlFor={`rp-${activeThread.id}`} className="h-10 w-10 rounded-full border border-navy/10 flex items-center justify-center cursor-pointer hover:bg-vert-soft" title="Photo"><i className="fa-regular fa-image text-xs"></i></label>
                    <button type="submit" disabled={replySubmitting} className="btn-primary !py-2.5 !px-4 disabled:opacity-60 disabled:cursor-wait" aria-label="Envoyer la réponse">{replySubmitting ? <i className="fa-solid fa-spinner animate-spin"></i> : <i className="fa-solid fa-paper-plane"></i>}</button>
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
