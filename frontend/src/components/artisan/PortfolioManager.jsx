import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import EmptyFigure from '../ui/EmptyFigure';

const EMPTY_FORM = { title: '', description: '', client_name: '', location: '', year: '', category_id: '', is_featured: false };

export default function PortfolioManager() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [limit, setLimit] = useState(3);
  const [stats, setStats] = useState({ total: 0, views: 0, photos: 0 });
  const [categories, setCategories] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null); // réalisation en cours d'édition
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [files, setFiles] = useState([]);        // nouvelles photos (File[])
  const [previews, setPreviews] = useState([]);  // aperçus des nouvelles photos
  const [kept, setKept] = useState([]);          // photos existantes conservées (URL[])
  const [removed, setRemoved] = useState([]);    // photos existantes retirées (URL[])
  const [cover, setCover] = useState(0);         // index de la couverture dans l'aperçu combiné

  const load = async () => {
    const res = await api.get('/artisan/portfolio');
    setItems(res.data.portfolios);
    setLimit(res.data.limit);
    if (res.data.stats) setStats(res.data.stats);
  };

  useEffect(() => {
    load().catch(() => toast('Impossible de charger le portfolio.', 'error'));
    api.get('/categories').then((r) => setCategories(r.data.categories)).catch(() => {});
  }, []);

  const pick = (e) => {
    const maxNew = 6 - kept.length;
    const list = [...e.target.files].slice(0, Math.max(0, maxNew));
    if (!list.length) return toast('Maximum 6 photos par réalisation.', 'error');
    if (list.some((f) => f.size > 4 * 1024 * 1024)) return toast('Chaque photo doit faire moins de 4 Mo.', 'error');
    setFiles(list);
    setPreviews(list.map((f) => URL.createObjectURL(f)));
    if (cover >= kept.length + list.length) setCover(0);
    e.target.value = '';
  };

  const close = () => {
    setOpen(false); setEditing(null);
    setForm(EMPTY_FORM); setFiles([]); setPreviews([]); setKept([]); setRemoved([]); setCover(0);
  };

  const startEdit = (it) => {
    setEditing(it);
    setForm({
      title: it.title, description: it.description || '', client_name: it.client_name || '',
      location: it.location || '', year: it.year || '', category_id: it.category_id || '',
      is_featured: !!it.is_featured,
    });
    setKept(it.images || []); setRemoved([]); setFiles([]); setPreviews([]); setCover(0);
    setOpen(true);
  };

  const dropKept = (url) => {
    setKept((l) => l.filter((u) => u !== url));
    setRemoved((l) => [...l, url]);
    setCover((c) => Math.max(0, Math.min(c, kept.length - 2)));
  };

  const submit = async (e) => {
    e.preventDefault();
    const totalPhotos = kept.length + files.length;
    if (!editing && !files.length) return toast('Ajoutez au moins une photo.', 'error');
    if (editing && totalPhotos === 0) return toast('La réalisation doit garder au moins une photo.', 'error');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description || '');
      fd.append('client_name', form.client_name || '');
      fd.append('location', form.location || '');
      if (form.year) fd.append('year', form.year);
      fd.append('category_id', form.category_id || '');
      fd.append('is_featured', form.is_featured ? '1' : '0');
      files.forEach((f) => fd.append('images[]', f));
      if (editing) {
        removed.forEach((u) => fd.append('remove_images[]', u));
        fd.append('cover_index', String(cover));
        await api.post(`/artisan/portfolio/${editing.id}`, fd, { params: { _method: 'put' } });
        toast('Réalisation mise à jour.');
      } else {
        await api.post('/artisan/portfolio', fd);
        toast('Réalisation ajoutée à votre portfolio.');
      }
      close();
      load();
    } catch (err) {
      const errors = err.response?.data?.errors;
      toast((errors && Object.values(errors)[0][0]) || errorMessage(err, "Erreur lors de l'envoi."), 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Supprimer cette réalisation et toutes ses photos ?')) return;
    try {
      await api.delete(`/artisan/portfolio/${id}`);
      setItems((l) => l.filter((i) => i.id !== id));
      toast('Réalisation supprimée.');
    } catch { toast('Suppression impossible.', 'error'); }
  };

  const toggleFeatured = async (it) => {
    try {
      const r = await api.post(`/artisan/portfolio/${it.id}/feature`);
      setItems((l) => l.map((i) => ({
        ...i,
        is_featured: i.id === it.id ? r.data.is_featured : (r.data.is_featured ? false : i.is_featured),
      })));
      toast(r.data.is_featured ? '« Coup de cœur » activé : cette réalisation apparaît en premier.' : 'Retiré des coups de cœur.');
    } catch { toast('Action impossible.', 'error'); }
  };

  const full = items.length >= limit;
  // Aperçu combiné : photos conservées puis nouvelles
  const previewList = [...kept.map((u) => ({ url: u, existing: true })), ...previews.map((u) => ({ url: u, existing: false }))];

  return (
    <div className="space-y-6">
      <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-heading text-xl font-bold">Mon portfolio</h3>
          <p className="text-sm text-navy/55 mt-1">Les photos de vos chantiers rassurent les clients et déclenchent plus de demandes.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs font-bold uppercase tracking-widest text-navy/40">Utilisation</div>
            <div className="font-heading text-2xl font-extrabold">{items.length}<span className="text-navy/30">/{limit}</span></div>
          </div>
          {full ? (
            <Link to="/pricing" className="btn-outline !py-2.5 text-sm"><i className="fa-solid fa-crown text-sun"></i> Plus de place</Link>
          ) : (
            <button onClick={() => { setEditing(null); setForm(EMPTY_FORM); setFiles([]); setPreviews([]); setKept([]); setRemoved([]); setCover(0); setOpen(true); }} className="btn-primary !py-2.5"><i className="fa-solid fa-plus"></i> Ajouter</button>
          )}
        </div>
      </div>

      {/* Statistiques du portfolio */}
      <div className="grid grid-cols-3 gap-4">
        {[
          ['fa-images', stats.total, 'Réalisation' + (stats.total > 1 ? 's' : ''), 'bg-vert-soft'],
          ['fa-camera', stats.photos, 'Photo' + (stats.photos > 1 ? 's' : ''), 'bg-sun-soft'],
          ['fa-eye', stats.views, 'Vue' + (stats.views > 1 ? 's' : '') + ' cumulées', 'bg-bordeaux-soft'],
        ].map(([icon, value, label, bg]) => (
          <div key={label} className="card !py-4 flex items-center gap-3">
            <span className={`h-11 w-11 rounded-xl ${bg} flex items-center justify-center text-bordeaux shrink-0`}><i className={`fa-solid ${icon}`}></i></span>
            <div className="min-w-0">
              <div className="font-heading text-xl font-extrabold leading-none">{Number(value || 0).toLocaleString('fr-FR')}</div>
              <div className="text-xs text-navy/50 mt-1 truncate">{label}</div>
            </div>
          </div>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="card text-center py-16 text-navy/45">
          <EmptyFigure className="mx-auto mb-3 h-28 w-28" />
          <p className="font-semibold">Votre portfolio est vide.</p>
          <p className="text-sm mt-1">Ajoutez votre première réalisation pour compléter votre profil.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 stagger">
          {items.map((it) => (
            <div key={it.id} className={`card !p-0 overflow-hidden group relative ${it.is_featured ? '!border-sun ring-2 ring-sun/30' : ''}`}>
              {it.is_featured && (
                <span className="absolute top-3 left-3 z-10 bg-sun text-navy text-[11px] font-extrabold px-3 py-1.5 rounded-full shadow-card">
                  <i className="fa-solid fa-star mr-1"></i>Coup de cœur
                </span>
              )}
              <div className="relative h-48 bg-vert-soft overflow-hidden">
                <img src={it.images?.[0]} alt={it.title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                {/* Barre d'actions au survol */}
                <div className="absolute inset-x-0 bottom-0 p-3 flex justify-end gap-2 bg-gradient-to-t from-navy/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => toggleFeatured(it)} title={it.is_featured ? 'Retirer des coups de cœur' : 'Mettre en avant'} className={`h-9 w-9 rounded-full shadow-card transition-all ${it.is_featured ? 'bg-sun text-navy' : 'bg-white text-navy/60 hover:text-sun'}`}>
                    <i className={`fa-${it.is_featured ? 'solid' : 'regular'} fa-star text-sm`}></i>
                  </button>
                  <button onClick={() => startEdit(it)} title="Modifier" className="h-9 w-9 rounded-full bg-white text-navy shadow-card hover:bg-vert-soft transition-all"><i className="fa-solid fa-pen text-sm"></i></button>
                  <button onClick={() => remove(it.id)} title="Supprimer" className="h-9 w-9 rounded-full bg-white text-red-500 shadow-card hover:bg-red-500 hover:text-white transition-all"><i className="fa-solid fa-trash text-sm"></i></button>
                </div>
                <div className="absolute top-3 right-3 flex gap-2">
                  {it.images?.length > 1 && <span className="bg-navy/80 text-white text-xs font-bold px-2.5 py-1 rounded-full"><i className="fa-regular fa-images mr-1"></i>{it.images.length}</span>}
                  {it.views_count > 0 && <span className="bg-white/90 text-navy text-xs font-bold px-2.5 py-1 rounded-full"><i className="fa-solid fa-eye mr-1 text-navy/50"></i>{it.views_count}</span>}
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-heading font-bold text-lg leading-snug">{it.title}</h4>
                  {it.category && <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-vert-pale text-bordeaux">{it.category.name}</span>}
                </div>
                {(it.client_name || it.location || it.year) && (
                  <p className="text-xs text-navy/50 mt-1.5">
                    {[it.client_name && `Pour ${it.client_name}`, it.location, it.year].filter(Boolean).join(' · ')}
                  </p>
                )}
                {it.description && <p className="text-sm text-navy/55 mt-2 line-clamp-2">{it.description}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {open && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && close()}>
            <form onSubmit={submit} className="modal-panel max-w-lg space-y-5">
              <button type="button" onClick={close} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
              <h3 className="font-heading text-2xl font-bold">{editing ? 'Modifier la réalisation' : 'Nouvelle réalisation'}</h3>

              {/* Photos : combiné existant + nouvelles, couverture cliquable */}
              <div>
                <label className="label-field">Photos {editing ? `(${previewList.length}/6)` : ''}</label>
                <div className="border-2 border-dashed border-vert-line rounded-2xl p-4">
                  {previewList.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      {previewList.map((p, idx) => (
                        <div key={p.url + idx} className="relative group/img">
                          <img
                            src={p.url} alt=""
                            className={`h-24 w-full object-cover rounded-xl cursor-pointer transition-all ${cover === idx ? 'ring-2 ring-sun ring-offset-2' : 'opacity-90 hover:opacity-100'}`}
                            onClick={() => setCover(idx)}
                            title="Définir comme photo de couverture"
                          />
                          {cover === idx && (
                            <span className="absolute top-1 left-1 bg-sun text-navy text-[10px] font-extrabold px-1.5 py-0.5 rounded-full"><i className="fa-solid fa-star mr-0.5"></i>Couv.</span>
                          )}
                          <button
                            type="button"
                            onClick={() => (p.existing ? dropKept(p.url) : (() => { setFiles((l) => l.filter((_, i) => i !== idx - kept.length)); setPreviews((l) => l.filter((_, i) => i !== idx - kept.length)); if (cover >= previewList.length - 1) setCover(0); })())}
                            className="absolute -top-1.5 -right-1.5 h-6 w-6 rounded-full bg-white text-red-500 shadow-card opacity-0 group-hover/img:opacity-100 hover:bg-red-500 hover:text-white transition-all"
                            aria-label="Retirer la photo"
                          ><i className="fa-solid fa-xmark text-xs"></i></button>
                        </div>
                      ))}
                    </div>
                  )}
                  {previewList.length < 6 && (
                    <label className="block text-center cursor-pointer py-2 hover:bg-vert-soft/50 rounded-xl transition-colors">
                      <input type="file" multiple accept="image/*" className="hidden" onChange={pick} />
                      <i className="fa-solid fa-cloud-arrow-up text-2xl text-bordeaux mb-1 block"></i>
                      <span className="font-semibold text-sm">{previewList.length ? 'Ajouter d\'autres photos' : 'Cliquez pour choisir des photos'}</span>
                      <span className="block text-xs text-navy/40 mt-0.5">{6 - previewList.length} place{6 - previewList.length > 1 ? 's' : ''} restante{6 - previewList.length > 1 ? 's' : ''} · JPG, PNG ou WEBP · 4 Mo max</span>
                    </label>
                  )}
                  <p className="text-[11px] text-navy/40 mt-2 text-center"><i className="fa-solid fa-hand-pointer mr-1"></i>Cliquez sur une photo pour en faire la couverture</p>
                </div>
              </div>

              <div>
                <label className="label-field">Titre *</label>
                <input required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex : Rénovation salle de bain" className="input-field" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-field">Client</label>
                  <input maxLength={120} value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} placeholder="Ex : M. Koné" className="input-field" />
                </div>
                <div>
                  <label className="label-field">Lieu</label>
                  <input maxLength={120} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Ex : Cocody" className="input-field" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-field">Métier concerné</label>
                  <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input-field">
                    <option value="">—</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label-field">Année</label>
                  <input type="number" min="1950" max={new Date().getFullYear() + 1} value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} placeholder="Ex : 2025" className="input-field" />
                </div>
              </div>

              <div>
                <label className="label-field">Description</label>
                <textarea rows={3} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" placeholder="Durée, matériaux, particularités…" />
              </div>

              <label className="flex items-start gap-3 p-4 rounded-xl bg-sun-soft cursor-pointer">
                <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} className="mt-1 h-4 w-4 accent-bordeaux" />
                <span>
                  <span className="font-bold text-sm block"><i className="fa-solid fa-star text-sun mr-1.5"></i>Mettre en avant</span>
                  <span className="text-xs text-navy/55">Cette réalisation sera la première visible sur votre profil public (une seule à la fois).</span>
                </span>
              </label>

              <button disabled={saving} className="btn-primary w-full !py-3.5">
                {saving ? 'Envoi en cours…' : editing ? 'Enregistrer les modifications' : 'Publier la réalisation'}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
