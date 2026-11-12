// Page catalogue publique des tutoriels vidéo Desby
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import EmptyFigure from '../components/ui/EmptyFigure';
import PageHeader from '../components/PageHeader';

export default function TutorialsPublic() {
  const [items, setItems] = useState(null);
  const [categories, setCategories] = useState([]);
  const [params, setParams] = useSearchParams();
  const activeCat = params.get('category_id') || '';
  const search = params.get('q') || '';

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.categories || r.data || [])).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    setItems(null);
    const p = {};
    if (activeCat) p.category_id = activeCat;
    if (search.trim()) p.q = search.trim();
    api.get('/tutorials', { params: p }).then((r) => setItems(r.data.tutorials || [])).catch(() => setItems([]));
  }, [activeCat, search]);

  return (
    <div className="space-y-6 pb-20">
      <PageHeader
        eyebrow="Marché des tutos"
        title="Apprenez par ceux qui le font"
        subtitle="Des tutoriels vidéo par des artisans vérifiés, sur votre téléphone, à votre rythme. Paiement Mobile Money — la boutique qui paie ses auteurs."
        icons={['fa-graduation-cap', 'fa-video', 'fa-lock']}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Filtres */}
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
          <div className="relative flex-1 max-w-md">
            <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-navy/30 text-sm"></i>
            <input value={search} onChange={(e) => setParams({ ...(activeCat && { category_id: activeCat }), ...(e.target.value && { q: e.target.value }) })} placeholder="Rechercher un tutoriel…" className="input-field !pl-11 !py-2.5 text-sm" />
          </div>
          <div className="flex flex-wrap gap-2 overflow-x-auto">
            <button onClick={() => setParams({ ...(search && { q: search }) })} className={`shrink-0 h-9 px-4 rounded-full text-xs font-bold border-2 transition-colors ${!activeCat ? 'bg-bordeaux border-bordeaux text-white' : 'border-navy/10 text-navy/60 hover:border-bordeaux/50'}`}>Tous</button>
            {categories.map((c) => <button key={c.id} onClick={() => setParams({ category_id: c.id, ...(search && { q: search }) })} className={`shrink-0 h-9 px-4 rounded-full text-xs font-bold border-2 transition-colors ${String(activeCat) === String(c.id) ? 'bg-bordeaux border-bordeaux text-white' : 'border-navy/10 text-navy/60 hover:border-bordeaux/50'}`}>{c.name}</button>)}
          </div>
        </div>

        {/* Grille */}
        {items === null ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{[...Array(6)].map((_, i) => <div key={i} className="h-72 rounded-2xl bg-vert-soft animate-pulse" />)}</div>
        ) : items.length === 0 ? (
          <div className="card text-center py-16 text-navy/45"><EmptyFigure className="mx-auto mb-3 h-28 w-28" /><p className="font-semibold">Aucun tutoriel trouvé</p><p className="text-sm mt-1">Essayez une autre recherche ou une autre catégorie.</p></div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((t) => (
              <Link key={t.id} to={`/tutorials/${t.id}`} className="card card-accent group overflow-hidden !p-0 flex flex-col hover:-translate-y-1 transition-all">
                <div className="relative aspect-video bg-navy/5 flex items-center justify-center overflow-hidden">
                  {t.thumbnail ? <img src={t.thumbnail} alt={t.title} className="absolute inset-0 w-full h-full object-cover" /> : <i className="fa-solid fa-video text-5xl text-navy/15" />}
                  <span className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-navy/80 backdrop-blur text-white text-[10px] font-extrabold uppercase tracking-widest">{Number(t.sold || 0).toLocaleString('fr-FR')} acheteurs</span>
                </div>
                <div className="p-4 flex flex-col gap-2 flex-1">
                  <span className="text-[11px] font-extrabold uppercase text-bordeaux/80">{t.category?.name || 'Général'} · {t.author?.first_name} {t.author?.last_name}</span>
                  <h3 className="font-heading text-base font-bold text-navy line-clamp-2 leading-snug">{t.title}</h3>
                  <p className="text-xs text-navy/55 line-clamp-2">{t.description}</p>
                  <div className="mt-auto pt-3 flex items-center justify-between">
                    <span className="font-heading text-xl font-extrabold text-bordeaux">{t.price === 0 ? 'Gratuit' : Number(t.price).toLocaleString('fr-FR') + ' FCFA'}</span>
                    <span className="btn-outline !py-2 !px-3 text-xs">{t.price === 0 ? 'Voir' : 'Acheter'}<i className="fa-solid fa-arrow-right ml-2"></i></span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
