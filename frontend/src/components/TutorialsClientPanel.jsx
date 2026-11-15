import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import ClientIllustrationImage from './client/illustrations/ClientIllustrationImage';

// Espace client « Tutos » : catalogue + achats
export default function TutorialsClientPanel() {
  const toast = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState('shop');
  const [items, setItems] = useState(null);
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(null);

  const [categories, setCategories] = useState([]);
  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data.categories || [])).catch(() => setCategories([])); }, []);
  useEffect(() => {
    setItems(null);
    const params = {};
    if (cat) params.category_id = cat;
    if (q.trim()) params.q = q.trim();
    api.get('/tutorials', { params }).then((r) => setItems(r.data.tutorials || [])).catch(() => setItems([]));
  }, [cat, q]);

  const buy = async (t) => {
    setBusy(t.id);
    try {
      const r = await api.post(`/tutorials/${t.id}/purchase`);
      if (r.data.checkout_url) { window.location.href = r.data.checkout_url; return; }
      toast(r.data.message || 'Accès débloqué.', 'success');
      // Rafraîchir l’état (le tutoriel deviendra « owned »)
      const p = {}; if (cat) p.category_id = cat; api.get('/tutorials', { params: p }).then((res) => setItems(res.data.tutorials || []));
    } catch (e) {
      toast(errorMessage(e, 'Achat impossible.'), 'error');
    } finally { setBusy(null); }
  };

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="relative card overflow-hidden !p-5 bg-gradient-to-br from-sun via-sun to-[#F7C64E] border-0 text-navy flex flex-col md:flex-row items-center gap-5">
        <img src="/illustrations/tuto-bigsale.jpeg" alt="" className="h-32 md:h-40 object-contain shrink-0 drop-shadow-lg" />
        <div className="space-y-2 min-w-0">
          <h2 className="font-heading text-2xl sm:text-4xl font-extrabold leading-tight">La boutique des artisans.</h2>
          <p className="text-sm text-navy/80 max-w-md"><strong>80 %</strong> du prix va à l’auteur. Débloquez la vidéo à vie, apprenez à votre rythme.</p>
          <div className="flex flex-wrap gap-2"><span className="inline-flex items-center gap-1.5 rounded-full bg-navy text-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest"><i className="fa-video"></i> Vidéos</span><span className="inline-flex items-center gap-1.5 rounded-full bg-navy text-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest"><i className="fa-shield-halved"></i> Paiement sécurisé</span></div>
        </div>
      </div>

      {/* Onglets */}
      <div className="flex gap-1 p-1 bg-white rounded-2xl border border-navy/5">
        {[['shop', 'Boutique'], ['mine', 'Mes tutos']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`flex-1 py-3 rounded-xl text-sm font-bold transition-colors ${tab === k ? 'bg-bordeaux text-white' : 'text-navy/55'}`}>{l}</button>)}
      </div>

      {tab === 'shop' ? (
        <div className="space-y-3">
          {/* Filtres métier */}
          <div className="flex gap-2 overflow-x-auto pb-1 snap-x">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un tuto…" className="input-field !py-2 !text-xs shrink-0 w-52 snap-start" />
            <button onClick={() => setCat('')} className={`snap-start shrink-0 h-8 px-3 rounded-full text-[11px] font-bold ${!cat ? 'bg-bordeaux text-white' : 'bg-vert-pale text-navy/55'}`}>Tous</button>
            {categories.map((c) => <button key={c.id} onClick={() => setCat(String(c.id))} className={`snap-start shrink-0 h-8 px-3 rounded-full text-[11px] font-bold ${String(cat) === String(c.id) ? 'bg-bordeaux text-white' : 'bg-vert-pale text-navy/55'}`}>{c.name}</button>)}
          </div>

          {items === null ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_, i) => <div key={i} className="card h-56 animate-pulse" />)}</div>
            : items.length === 0 ? (
              <div className="card text-center py-10 px-6">
                <div className="max-w-xs mx-auto space-y-4">
                  <ClientIllustrationImage src={null} alt="Aucun tutoriel ne correspond à votre recherche" icon="fa-magnifying-glass" ratio="aspect-[16/10]" loading="lazy" className="max-w-[240px] mx-auto" />
                  <p className="font-semibold">Aucun tuto trouvé</p>
                  <p className="text-xs text-navy/50">Modifiez votre recherche ou changez de catégorie.</p>
                </div>
              </div>
            )
            : <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{items.map((t) => (
                <article key={t.id} className="card !p-0 overflow-hidden group flex flex-col hover:-translate-y-0.5 transition-all">
                  <div className="relative aspect-video bg-navy/5 flex items-center justify-center overflow-hidden">
                    {t.thumbnail ? <img src={t.thumbnail} alt={t.title} className="absolute inset-0 w-full h-full object-cover" /> : <i className="fa-solid fa-video text-4xl text-navy/15" />}
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-navy text-white text-[10px] font-bold">{Number(t.price || 0) === 0 ? 'Gratuit' : `${Number(t.price).toLocaleString('fr-FR')} FCFA`}</span>
                  </div>
                  <div className="p-3 flex flex-col gap-1 flex-1">
                    <span className="text-[10px] font-extrabold uppercase text-bordeaux/80">{t.category?.name || 'Général'}</span>
                    <h4 className="font-bold text-sm line-clamp-2 leading-snug">{t.title}</h4>
                    <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                      <span className="text-xs text-navy/45"><i className="fa-solid fa-cart-shopping mr-1"></i>{t.purchase_count ?? 0} acheteurs</span>
                      <button onClick={() => (t.price === 0 ? navigate(`/tutorials/${t.id}`) : buy(t))} disabled={busy === t.id} className="btn-primary !py-1.5 !px-3 !text-[11px]"><i className="fa-solid fa-bag-shopping"></i>{busy === t.id ? '…' : t.price === 0 ? 'Voir' : 'Acheter'}</button>
                    </div>
                  </div>
                </article>
              ))}</div>}
        </div>
      ) : (
        <OwnedList />
      )}
    </div>
  );
}

// Mes achats (API déjà livrée : TutorialsPurchase is incomplete — on affiche son nom à son arrivée en présence d'une pièce)
function OwnedList() {
  const [rows, setRows] = useState(null);
  useEffect(() => { api.get('/tutorials/purchases').then((r) => setRows(r.data.purchases || [])).catch(() => setRows([])); }, []);
  if (rows === null) return <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(3)].map((_, i) => <div key={i} className="card h-48 animate-pulse" />)}</div>;
  if (rows.length === 0) {
    return (
      <div className="card text-center py-10 px-6 text-navy/55">
        <div className="max-w-xs mx-auto space-y-4">
          <ClientIllustrationImage src={null} alt="Bibliothèque de tutoriels achetés vide" icon="fa-photo-film" ratio="aspect-[16/10]" loading="lazy" className="max-w-[240px] mx-auto" />
          <p className="font-semibold">Aucun tuto acheté pour le moment.</p>
          <p className="text-xs">Allez dans la boutique et débloquez votre premier tuto.</p>
        </div>
      </div>
    );
  }
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {rows.map((t) => (
        <a key={t.id} href={`/tutorials/${t.id}`} className="card !p-0 overflow-hidden group">
          {t.thumbnail ? <img src={t.thumbnail} alt={t.title} className="w-full aspect-video object-cover" /> : <div className="aspect-video bg-vert-soft flex items-center justify-center"><i className="fa-solid fa-photo-film text-4xl text-navy/15" /></div>}
          <div className="p-3">
            <h4 className="font-bold text-sm line-clamp-2">{t.title}</h4>
            <p className="text-[11px] text-navy/45 mt-1">Par {t.author?.first_name} {t.author?.last_name} · payé le {new Date(t.paid_at).toLocaleDateString('fr-FR')}</p>
          </div>
        </a>
      ))}
    </div>
  );
}
