import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { errorMessage } from '../services/api';
import { Skeleton } from '../components/ui/Skeleton';

// Fil d'actu des techniciens : réalisations, chantiers récents, likes
const timeAgo = (iso) => {
  const d = new Date(iso);
  const min = Math.floor((Date.now() - d.getTime()) / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const days = Math.floor(h / 24);
  if (days < 30) return `il y a ${days} j`;
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
};

export default function Fil() {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [posts, setPosts] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [content, setContent] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [liked, setLiked] = useState({});
  const fileRef = useRef(null);

  const load = useCallback(async (p = 1, append = false) => {
    try {
      const r = await api.get('/feed', { params: { page: p } });
      const list = r.data.posts || [];
      setPosts((prev) => (append && prev ? [...prev, ...list] : list));
      setHasMore(r.data.has_more);
      setPage(p);
    } catch {
      setPosts((prev) => prev || []);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const pickPhoto = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 3 * 1024 * 1024) { toast('Image trop lourde (max 3 Mo).', 'error'); e.target.value = ''; return; }
    setPhoto(f);
    setPhotoPreview(URL.createObjectURL(f));
  };

  const publish = async (e) => {
    e.preventDefault();
    if (content.trim().length < 3) return toast('Votre message doit faire au moins 3 caractères.', 'error');
    setPublishing(true);
    try {
      const fd = new FormData();
      fd.append('content', content.trim());
      if (photo) fd.append('photo', photo);
      await api.post('/posts', fd);
      setContent(''); setPhoto(null); setPhotoPreview(null);
      toast('Publié sur le fil.', 'success');
      load();
    } catch (err) {
      toast(errorMessage(err, 'Publication impossible.'), 'error');
    } finally { setPublishing(false); }
  };

  const toggleLike = async (post) => {
    if (!isAuthenticated) { navigate('/login', { state: { from: '/fil' } }); return; }
    try {
      const r = await api.post(`/posts/${post.id}/like`);
      setLiked((m) => ({ ...m, [post.id]: r.data.liked }));
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, likes: r.data.likes, liked: r.data.liked } : p)));
    } catch (err) {
      toast(errorMessage(err, 'Action impossible.'), 'error');
    }
  };

  const remove = async (post) => {
    try {
      await api.delete(`/posts/${post.id}`);
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      toast('Publication supprimée.', 'success');
    } catch (err) {
      toast(errorMessage(err, 'Suppression impossible.'), 'error');
    }
  };

  const loadMore = async () => { setLoadingMore(true); await load(page + 1, true); setLoadingMore(false); };

  const canPost = user?.role === 'artisan';

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-0 py-10 space-y-6">
      {/* En-tête */}
      <div className="card !bg-bordeaux brand-surface-bordeaux text-white !p-7">
        <span className="eyebrow !text-white/70"><i className="fa-solid fa-newspaper mr-2"></i>Fil des pros</span>
        <h1 className="font-heading text-3xl font-extrabold mt-1.5">Les réalisations de nos techniciens</h1>
        <p className="text-white/75 text-sm mt-2">Inspiration, chantiers du moment et retours terrain — de l'équipe Desby près de chez vous.</p>
      </div>

      {/* Composer (techniciens uniquement) */}
      {canPost ? (
        <form onSubmit={publish} className="card space-y-3">
          <textarea
            rows={2}
            maxLength={2000}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Partagez une réalisation, un conseil chantier, une astuce…"
            className="input-field w-full !py-3"
          />
          {photoPreview && (
            <div className="relative rounded-2xl overflow-hidden border border-navy/10">
              <img src={photoPreview} alt="Aperçu" className="w-full max-h-56 object-cover" />
              <button type="button" onClick={() => { setPhoto(null); setPhotoPreview(null); }} className="absolute top-2 right-2 h-8 w-8 rounded-full bg-navy/60 text-white flex items-center justify-center" aria-label="Retirer la photo"><i className="fa-solid fa-xmark"></i></button>
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 text-sm font-semibold text-navy/55 hover:text-bordeaux transition-colors"><i className="fa-regular fa-image text-lg"></i>Photo</button>
            <input ref={fileRef} type="file" accept="image/*" onChange={pickPhoto} className="hidden" />
            <button disabled={publishing || content.trim().length < 3} className="btn-primary !py-2.5 !px-6 text-sm"><i className="fa-solid fa-paper-plane mr-2"></i>{publishing ? 'Publication…' : 'Publier'}</button>
          </div>
        </form>
      ) : (
        <p className="text-center text-sm text-navy/45">{isAuthenticated ? 'Seuls les techniciens peuvent publier sur le fil.' : <>Vous êtes technicien ? <Link to="/register" className="text-bordeaux font-semibold hover:underline">Rejoignez Desby</Link> et publiez vos réalisations.</>}</p>
      )}

      {/* Fil */}
      {posts === null ? (
        <div className="space-y-4"><Skeleton className="h-36" /><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
      ) : posts.length === 0 ? (
        <div className="card text-center py-14 text-navy/50"><i className="fa-regular fa-newspaper text-4xl mb-3 block"></i>Le fil est encore vide. La première publication pourrait être la vôtre — <Link to="/register" className="text-bordeaux font-semibold hover:underline">devenez Desby pro</Link>.</div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {posts.map((p) => {
              const isLiked = liked[p.id] ?? p.liked;
              return (
                <motion.article layout key={p.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: .96 }} transition={{ duration: .35 }} className="card">
                  <div className="flex items-start gap-3">
                    {p.artisan.avatar
                      ? <img src={p.artisan.avatar} alt="" className="h-11 w-11 rounded-2xl object-cover" />
                      : <div className="h-11 w-11 rounded-2xl bg-bordeaux-soft text-bordeaux flex items-center justify-center font-heading font-extrabold text-sm">{p.artisan.first_name?.[0]}{p.artisan.last_name?.[0]}</div>}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/artisans/${p.artisan.id}`} className="font-heading font-bold hover:text-bordeaux transition-colors">{p.artisan.first_name} {p.artisan.last_name}</Link>
                        {p.artisan.category && <span className="text-[10px] font-bold uppercase tracking-wide text-bordeaux bg-bordeaux-soft px-2 py-0.5 rounded-full">{p.artisan.category}</span>}
                        {p.artisan.city && <span className="text-[11px] text-navy/40"><i className="fa-solid fa-location-dot mr-1"></i>{p.artisan.city}</span>}
                      </div>
                      <p className="text-[11px] text-navy/40 mt-0.5">{timeAgo(p.created_at)}</p>
                    </div>
                    {p.can_delete && (
                      <button onClick={() => remove(p)} className="h-8 w-8 rounded-full text-navy/30 hover:text-red-500 hover:bg-red-50 transition-colors" aria-label="Supprimer"><i className="fa-solid fa-trash-can text-xs"></i></button>
                    )}
                  </div>
                  <p className="mt-3 text-navy/85 whitespace-pre-line break-words leading-relaxed">{p.content}</p>
                  {p.photo && <img src={p.photo} alt="Réalisation partagée" loading="lazy" className="mt-3 rounded-2xl border border-navy/10 max-h-80 w-full object-cover" />}
                  <div className="mt-3 pt-3 border-t border-navy/5">
                    <button onClick={() => toggleLike(p)} aria-pressed={isLiked} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-all ${isLiked ? 'bg-bordeaux text-white' : 'text-bordeaux border border-bordeaux/30 hover:bg-bordeaux-soft'}`}>
                      <motion.i key={`${p.id}-${isLiked}`} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }} className={`fa-${isLiked ? 'solid' : 'regular'} fa-heart`}></motion.i>
                      {p.likes}
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>

          {hasMore && (
            <div className="text-center">
              <button onClick={loadMore} disabled={loadingMore} className="btn-outline !py-2.5 text-sm">{loadingMore ? 'Chargement…' : 'Voir plus de publications'}</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
