import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function PortfolioManager() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [limit, setLimit] = useState(3);
  const [categories, setCategories] = useState([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', category_id: '' });
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);

  const load = async () => {
    const res = await api.get('/artisan/portfolio');
    setItems(res.data.portfolios);
    setLimit(res.data.limit);
  };

  useEffect(() => {
    load().catch(() => toast('Impossible de charger le portfolio.', 'error'));
    api.get('/categories').then((r) => setCategories(r.data.categories)).catch(() => {});
  }, []);

  const pick = (e) => {
    const list = [...e.target.files].slice(0, 6);
    if (list.some((f) => f.size > 4 * 1024 * 1024)) return toast('Chaque photo doit faire moins de 4 Mo.', 'error');
    setFiles(list);
    setPreviews(list.map((f) => URL.createObjectURL(f)));
  };

  const reset = () => { setOpen(false); setForm({ title: '', description: '', category_id: '' }); setFiles([]); setPreviews([]); };

  const submit = async (e) => {
    e.preventDefault();
    if (!files.length) return toast('Ajoutez au moins une photo.', 'error');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      if (form.description) fd.append('description', form.description);
      if (form.category_id) fd.append('category_id', form.category_id);
      files.forEach((f) => fd.append('images[]', f));
      await api.post('/artisan/portfolio', fd);
      toast('Réalisation ajoutée à votre portfolio.');
      reset();
      load();
    } catch (err) {
      const errors = err.response?.data?.errors;
      toast((errors && Object.values(errors)[0][0]) || err.response?.data?.message || "Erreur lors de l'envoi.", 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Supprimer cette réalisation ?')) return;
    try {
      await api.delete(`/artisan/portfolio/${id}`);
      setItems((l) => l.filter((i) => i.id !== id));
      toast('Réalisation supprimée.');
    } catch { toast('Suppression impossible.', 'error'); }
  };

  const full = items.length >= limit;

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
            <button onClick={() => setOpen(true)} className="btn-primary !py-2.5"><i className="fa-solid fa-plus"></i> Ajouter</button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="card text-center py-16 text-navy/45">
          <i className="fa-regular fa-images text-5xl mb-4 block"></i>
          <p className="font-semibold">Votre portfolio est vide.</p>
          <p className="text-sm mt-1">Ajoutez votre première réalisation pour compléter votre profil.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 stagger">
          {items.map((it) => (
            <div key={it.id} className="card !p-0 overflow-hidden group">
              <div className="relative h-48 bg-vert-soft overflow-hidden">
                <img src={it.images?.[0]} alt={it.title} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                {it.images?.length > 1 && <span className="absolute bottom-3 left-3 bg-navy/80 text-white text-xs font-bold px-2.5 py-1 rounded-full"><i className="fa-regular fa-images mr-1"></i>{it.images.length}</span>}
                <button onClick={() => remove(it.id)} className="absolute top-3 right-3 h-9 w-9 rounded-full bg-white text-red-500 shadow-card opacity-0 group-hover:opacity-100 hover:bg-red-500 hover:text-white transition-all" aria-label="Supprimer"><i className="fa-solid fa-trash text-sm"></i></button>
              </div>
              <div className="p-5">
                <h4 className="font-heading font-bold text-lg">{it.title}</h4>
                {it.category && <span className="text-xs font-semibold text-bordeaux">{it.category.name}</span>}
                {it.description && <p className="text-sm text-navy/55 mt-2 line-clamp-2">{it.description}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {open && (
          <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <form onSubmit={submit} className="modal-panel max-w-lg space-y-5">
              <button type="button" onClick={reset} className="absolute top-5 right-5 h-9 w-9 rounded-full hover:bg-vert-soft" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
              <h3 className="font-heading text-2xl font-bold">Nouvelle réalisation</h3>

              <label className="block border-2 border-dashed border-vert-line rounded-2xl p-6 text-center cursor-pointer hover:border-bordeaux hover:bg-bordeaux-soft/30 transition-colors">
                <input type="file" multiple accept="image/*" className="hidden" onChange={pick} />
                {previews.length ? (
                  <div className="grid grid-cols-3 gap-2">{previews.map((p) => <img key={p} src={p} alt="" className="h-24 w-full object-cover rounded-xl" />)}</div>
                ) : (
                  <>
                    <i className="fa-solid fa-cloud-arrow-up text-3xl text-bordeaux mb-2 block"></i>
                    <span className="font-semibold text-sm">Cliquez pour choisir jusqu'à 6 photos</span>
                    <span className="block text-xs text-navy/40 mt-1">JPG, PNG ou WEBP · 4 Mo max chacune</span>
                  </>
                )}
              </label>

              <div>
                <label className="label-field">Titre *</label>
                <input required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ex : Rénovation salle de bain" className="input-field" />
              </div>
              <div>
                <label className="label-field">Métier concerné</label>
                <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input-field">
                  <option value="">—</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label-field">Description</label>
                <textarea rows={3} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" placeholder="Durée, matériaux, particularités…" />
              </div>
              <button disabled={saving} className="btn-primary w-full !py-3.5">{saving ? 'Envoi en cours…' : 'Publier la réalisation'}</button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
