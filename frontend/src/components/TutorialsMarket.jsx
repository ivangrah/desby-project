import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

// Section « Marché des tutoriels » : vidéos DIY faites par des techniciens vérifiés
// Achat, paiement Mobile Money, 80 % versé à l'auteur. 20 % fixe à Desby.
export default function TutorialsMarket() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState(null);

  useEffect(() => {
    api.get('/tutorials', { params: { per_page: 8 } })
      .then((r) => setItems(r.data.tutorials || []))
      .catch(() => setItems([]));
  }, []);

  return (
    <section className="relative overflow-hidden brand-surface-bordeaux text-white">
      <div className="max-w-6xl mx-auto px-6 py-20 lg:py-24 relative z-10">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-sun text-navy text-[11px] font-extrabold uppercase tracking-widest px-4 py-2 shadow-soft"><i className="fa-solid fa-graduation-cap"></i> Nouveau · Tutos</span>
            <h2 className="font-heading text-4xl sm:text-5xl font-extrabold text-white leading-[1.05] tracking-tight">
              Les meilleurs tutos<br />
              <span className="text-sun">de nos artisans.</span>
            </h2>
            <p className="text-lg text-white/80 leading-relaxed max-w-md">
              Apprenez à réparer, entretenir, comprendre — directement auprès des techniciens qui font le métier au quotidien. Les auteurs sont payés à chaque visionnage.
            </p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
              <li className="flex items-center gap-2"><i className="fa-solid fa-circle-check text-sun"></i>Artisans vérifiés uniquement</li>
              <li className="flex items-center gap-2"><i className="fa-solid fa-shield-halved text-sun"></i>Achat sécurisé</li>
              <li className="flex items-center gap-2"><i className="fa-solid fa-lock text-sun"></i>Vidéos à vie</li>
            </ul>
            <div className="flex flex-wrap gap-3">
              <Link to="/tutorials" className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-sun text-navy font-extrabold hover:bg-white hover:text-navy transition-colors"><i className="fa-solid fa-graduation-cap"></i>Voir le catalogue</Link>
              {user?.role === 'artisan' && <Link to="/artisan/dashboard/tutorials" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border-2 border-white/40 text-white font-semibold hover:bg-white/10 transition-colors"><i className="fa-solid fa-circle-plus"></i>Je publie un tuto</Link>}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative rounded-3xl border border-navy/10 brand-surface shadow-elevated overflow-hidden">
              {/* Illustration grande image en fond */}
              <img src="/illustrations/tuto-bigsale.jpeg" alt="Marché des tutoriels vidéo" className="absolute inset-0 w-full h-full object-contain object-right-bottom opacity-95 pointer-events-none" />
              <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3 p-5">
                {items === null ? [...Array(4)].map((_, i) => (
                  <div key={i} className="rounded-2xl h-32 bg-vert-soft animate-pulse" />
                )) : items.slice(0, 4).map((t) => (
                  <article key={t.id} className="group rounded-2xl bg-white/95 backdrop-blur border border-navy/10 p-4 flex flex-col hover:-translate-y-0.5 hover:shadow-elevated transition-all">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-8 w-8 rounded-lg bg-bordeaux-soft text-bordeaux flex items-center justify-center shrink-0"><i className="fa-solid fa-screwdriver-wrench text-[11px]"></i></span>
                      <span className="text-[11px] font-extrabold uppercase text-navy/45 truncate">{t.category?.name || 'Général'}</span>
                    </div>
                    <h3 className="font-heading text-sm font-bold text-navy line-clamp-2 mt-2 leading-snug">{t.title}</h3>
                    <p className="text-[11px] text-navy/55 line-clamp-2 mt-1">{t.description}</p>
                    <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                      <div><span className="font-heading text-lg font-extrabold text-bordeaux">{t.price === 0 ? 'Gratuit' : Number(t.price).toLocaleString('fr-FR') + ' FCFA'}</span></div>
                      <button onClick={() => navigate(`/tutorials/${t.id}`)} className="h-8 px-3 rounded-full bg-navy text-white text-[11px] font-bold hover:bg-bordeaux transition-colors">Voir</button>
                    </div>
                  </article>
                ))}
                {items?.length === 0 && (
                  <div className="sm:col-span-2 flex flex-col items-center py-10 text-center">
                    <img src="/illustrations/tuto-mobilecheckout.jpeg" alt="" className="h-28 object-contain opacity-90" />
                    <p className="font-semibold text-navy/70 mt-2">Premières vidéos disponibles très bientôt</p>
                  </div>
                )}
              </div>
            </div>
            <p className="text-[11px] text-white/60 mt-3 text-right"><i className="fa-solid fa-circle-check text-sun mr-1"></i>Auteurs vérifiés · 80 % versés à l’auteur</p>
          </div>
        </div>
      </div>
    </section>
  );
}
