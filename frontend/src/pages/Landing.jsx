import React, { useState, useEffect, useRef, useLayoutEffect, lazy, Suspense } from 'react';
import SeasonalBanner from '../components/SeasonalBanner';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, MapPin, ShieldCheck, Star, Wallet, ArrowRight,
} from 'lucide-react';
import { useCategories } from '../hooks/useApi';
import { getCategoryEmojiFallback } from '../utils/iconHelper';
// Visuel du hero : ouvrière détourée au casque jaune, bras croisés
// Portrait du hero : femme technicienne de chantier (casque jaune), détourée
import heroWorker from '../assets/worker-portrait-female.png';
import { FadeUp } from '../components/ui/Reveal';
import { Sticker } from '../components/ui/Sticker';

// Stickers 3D (GLB → Three.js) : lazy, chunk séparé
const GLBSticker = lazy(() => import('../components/GLBSticker'));
// CTA final : petit bâtisseur 3D
import builder3d from '../assets/builder-3d.png';
// Autocollants éparpillés sur la landing
import architecturalEngineering from '../assets/architectural-engineering.png';
import { gsap, ScrollTrigger, SplitText, prefersReducedMotion } from '../lib/motion';
import FilRouge from '../components/FilRouge';
import TradesSection from '../components/TradesSection';
import HowItWorks from '../components/HowItWorks';
import Testimonials from '../components/Testimonials';
import Estimator from '../components/Estimator';
// Panorama parallaxe bordeaux adapté de la démo isladjan (collines, soleil, nuages, oiseau)
import LandscapeScene from '../components/LandscapeScene';

const HERO_WORDS = ['de confiance', 'vérifié', 'qualifié', 'certifié'];

const Landing = () => {
  const { categories, isLoading: categoriesLoading, skeletonKey: categoriesSkeleton } = useCategories();
  const [selectedCategory, setSelectedCategory] = useState('');
  const [city, setCity] = useState('');
  const navigate = useNavigate();
  const root = useRef(null);

  // Capture le code de parrainage (?ref=CODE) pour l'inscription
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref');
      if (ref && /^[A-Za-z0-9]{6}$/.test(ref)) localStorage.setItem('desby_ref', ref.toUpperCase());
    } catch { /* ignore */ }
  }, []);

  // totalArtisans calculé depuis le hook
  const totalArtisans = categories.reduce((sum, c) => sum + (c.artisans_count || 0), 0);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedCategory) params.set('category_id', selectedCategory);
    if (city) params.set('city', city);
    navigate(`/search?${params.toString()}`);
  };

  // ── Animations immersives GSAP ────────────────────────────────────────────
  // 1. « Exploded » : lettres éparpillées qui se rassemblent (SplitText)
  // 2. Kit « smoke text » : blur fade in/out du hero, mot alterné,
  //    fadeInBack (photo) et fadeInRotate (boutons CTA).
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const rand = (min, max) => () => gsap.utils.random(min, max);
      const scatter = {
        x: rand(-460, 460), y: rand(-460, 460), rotation: rand(-640, 640), scale: 0, opacity: 0,
      };
      const assemble = (chars, { stagger = 0.02, duration = 0.95, delay = 0, trigger = null, onDone = null } = {}) => {
        gsap.set(chars, scatter);
        gsap.to(chars, {
          x: 0, y: 0, opacity: 1, scale: 1, rotation: 0,
          duration, stagger, delay, ease: 'power4.inOut',
          ...(trigger ? { scrollTrigger: { trigger, start: 'top 85%', once: true } } : {}),
          ...(onDone ? { onComplete: onDone } : {}),
        });
      };


      /* ── Titre du hero : nuage de lettres qui s'assemble (démo EXPLODED) ── */
      const h1Splits = gsap.utils.toArray('.h1-split').map((el) => new SplitText(el, { type: 'chars' }));
      const h1Chars = h1Splits.flatMap((s) => s.chars);
      if (h1Chars.length) {
        assemble(h1Chars, { delay: 0.35, onDone: () => h1Splits.forEach((s) => s.revert()) });
      }


      /* ── Titres de section : même éclatement, déclenché au défilement ── */
      gsap.utils.toArray(root.current.querySelectorAll('section h2')).forEach((h2) => {
        const split = new SplitText(h2, { type: 'chars' });
        assemble(split.chars, {
          trigger: h2,
          stagger: 0.02,
          onDone: () => { split.revert(); ScrollTrigger.refresh(); },
        });
      });


      /* ── Autres blocs du hero : arrivent en déflouttant, en cascade ── */
      gsap.fromTo('.hero-reveal:not(h1)',
        { y: 34, opacity: 0, filter: 'blur(14px)' },
        { y: 0, opacity: 1, filter: 'blur(0px)', duration: 1, stagger: 0.14, ease: 'power3.out', delay: 0.15,
          clearProps: 'filter' });


      /* ── Photo du hero : fadeInBack — arrive de loin, douce et volumineuse ── */
      gsap.fromTo('.hero-photo',
        { opacity: 0, filter: 'blur(18px)' },
        { opacity: 1, filter: 'blur(0px)', duration: 1.5, ease: 'power2.out', delay: 0.45,
          clearProps: 'filter' });


      /* ── Mot alterné dans le h1 : boucle blurFadeInOut façon demo ── */
      const words = gsap.utils.toArray('.word-cycle');
      if (words.length) {
        const hold = 2.4;
        const tlW = gsap.timeline({ repeat: -1 });
        words.forEach((w, i) => {
          tlW.fromTo(w,
            { opacity: 0, scale: 1.3, filter: 'blur(16px)', textShadow: '0 0 40px rgba(107,29,47,.55)' },
            { opacity: 1, scale: 1, filter: 'blur(0px)', textShadow: '0 0 1px rgba(107,29,47,.25)', duration: .9, ease: 'power2.out' },
            i * (hold + 1.4));
          tlW.to(w,
            { opacity: 0, scale: .88, filter: 'blur(22px)', textShadow: '0 0 50px rgba(107,29,47,.55)', duration: .7, ease: 'power2.in' },
            i * (hold + 1.4) + hold);
        });
      }


      /* ── Scène 3D : parallaxe doux au scroll (scrub lissé) ── */
      gsap.to('.hero-3d-scene', {
        yPercent: -18, scale: 1.06, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.5 },
      });
      // Couches à vitesses différentes pour donner de la profondeur
      gsap.to('.hero-3d-layer-1', { yPercent: -30, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.5 } });
      gsap.to('.hero-3d-layer-2', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.5 } });
      gsap.to('.hero-3d-layer-3', { yPercent: -45, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.5 } });

      // Recul de la caméra : la photo du Hero s'éloigne légèrement au scroll
      // (désactivé : zoom désactivé par demande utilisateur)
      // gsap.to('.hero-photo', {
      //   scale: 0.92, yPercent: 8, ease: 'none',
      //   scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1.5 },
      // });

      /* ── Timeline épinglée « pin / scrub / snap » façon démo GSAP ──
         Le hero reste épinglé pendant ~600 px de scroll :
         la photo se redresse et zoome, le badge d'évaluation entre en
         cascade, les halos 3D glissent en accentuant leur profondeur.
         Le snap s'accroche aux labels (start → badge → halos → end).
         Sur mobile : scrub seul, sans pin (moins surprenant au tactile). */
      const heroEl = root.current.querySelector('.hero');
      if (heroEl) {
        const tlPin = gsap.timeline({
          scrollTrigger: {
            trigger: heroEl,
            pin: window.matchMedia('(min-width: 1024px)').matches,
            start: 'top top',
            end: '+=600',
            scrub: 1,
            anticipatePin: 1,
            snap: {
              snapTo: 'labels',
              duration: { min: 0.2, max: 3 },
              delay: 0.2,
              ease: 'power1.inOut',
            },
          },
        });
        tlPin.addLabel('start')
          .from('.hero-photo', { scale: 0.82, rotation: 5, transformOrigin: '50% 100%' })
          .addLabel('badge')
          .from('.hero-badge', { x: -56, autoAlpha: 0, scale: 0.6 })
          .addLabel('halos')
          .to('.hero-3d-layer-1', { yPercent: -6, scale: 1.3 }, 'halos')
          .to('.hero-3d-layer-2', { scale: 1.15 }, 'halos')
          .to('.hero-3d-layer-3', { yPercent: 10 }, 'halos')
          .addLabel('end');
      }


      /* ── Boutons du CTA final : fadeInRotate façon démo ── */
      const ctaSection = root.current.querySelector('section:last-of-type');
      const ctaButtons = ctaSection ? ctaSection.querySelectorAll('a') : [];
      if (ctaButtons.length) {
        gsap.fromTo(ctaButtons,
          { opacity: 0, scale: .6, rotate: -12 },
          { opacity: 1, scale: 1, rotate: 0, duration: .9, stagger: 0.18, ease: 'back.out(1.6)',
            scrollTrigger: { trigger: ctaButtons[0].closest('section'), start: 'top 75%', once: true } });
      }

      // Au défilement : chaque titre de section se « dé-fond » en arrivant

      ScrollTrigger.refresh();
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="relative">
      <FilRouge />
      {/* ══════════════════════════════ HERO ══════════════════════════════ */}
      <section className="hero relative bg-transparent border-b border-navy/5 overflow-hidden">
        {/* ── Halos doux en arrière-plan (parallaxe GSAP) ── */}
        <div className="hero-3d-scene absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
          <div className="hero-3d-layer-1 absolute -top-24 -right-24 h-[420px] w-[420px] rounded-full bg-bordeaux/[0.07] blur-[80px]" />
          <div className="hero-3d-layer-2 absolute top-1/3 -left-32 h-[360px] w-[360px] rounded-full bg-[#F2A33A]/[0.08] blur-[90px]" />
          <div className="hero-3d-layer-3 absolute bottom-0 right-1/4 h-[280px] w-[280px] rounded-full bg-navy/[0.05] blur-[70px]" />
        </div>
        <div className="max-w-6xl mx-auto px-6 pt-20 pb-24 lg:pt-28 lg:pb-32 grid lg:grid-cols-2 gap-16 items-center relative z-10">
          {/* ── Colonne texte ── */}
          <div className="space-y-8">
            <p className="hero-reveal text-xs font-bold uppercase tracking-[0.18em] text-bordeaux">
              Techniciens vérifiés · Côte d'Ivoire
            </p>

            <h1 className="hero-reveal font-heading font-extrabold text-navy text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.05] tracking-tight">
              <span className="h1-split">Un technicien</span>{' '}
              <span className="word-slot" aria-label="de confiance">
                {HERO_WORDS.map((w, i) => (
                  <span key={w} className="word-cycle whitespace-nowrap" style={prefersReducedMotion() && i === 0 ? { opacity: 1 } : undefined}>{w}</span>
                ))}
                {/* Réserve la largeur du plus long mot pour éviter le décalage */}
                <span className="whitespace-nowrap invisible" aria-hidden>de confiance</span>
              </span>{' '}
              <span className="block text-bordeaux h1-split">près de chez vous.</span>
            </h1>

            <p className="hero-reveal text-lg text-navy/70 leading-relaxed max-w-lg">
              Comparez des profils vérifiés, discutez directement et réservez
              en ligne — d'Abidjan à Bouaké. Inscription gratuite pour les clients.
            </p>

            {/* Recherche : le CTA principal */}
            <form
              onSubmit={handleSearch}
              className="hero-reveal brand-search flex flex-col sm:flex-row gap-2 rounded-xl p-2 max-w-xl focus-within:border-bordeaux transition-colors duration-200"
            >
              <label className="flex items-center gap-2.5 px-3 py-2 flex-[1.1] min-w-0 border-b sm:border-b-0 sm:border-r border-navy/10">
                <Search className="h-4 w-4 text-bordeaux shrink-0" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full min-w-0 bg-transparent text-navy font-medium focus:outline-none text-sm truncate"
                >
                  <option value="">Quel métier ?</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {getCategoryEmojiFallback(cat.icon)} {cat.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2.5 px-3 py-2 flex-1 min-w-0 border-b sm:border-b-0 sm:border-r border-navy/10">
                <MapPin className="h-4 w-4 text-bordeaux shrink-0" />
                <input
                  type="text"
                  placeholder="Commune"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full min-w-0 bg-transparent font-medium text-sm text-navy placeholder:text-navy/45 focus:outline-none"
                />
              </label>
              <button type="submit" className="btn-primary !px-5 !py-3 shrink-0 text-sm whitespace-nowrap">
                Rechercher
              </button>
            </form>

            {/* Conseil saisonnier (mois courant) */}
            <div className="hero-reveal"><SeasonalBanner /></div>

            {/* Réassurance courte */}
            <ul className="hero-reveal flex flex-wrap gap-x-6 gap-y-2 text-sm text-navy/70">
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-vert" /> Profils vérifiés (KYC)</li>
              <li className="flex items-center gap-2"><Wallet className="h-4 w-4 text-vert" /> Paiement Mobile Money</li>
              <li className="flex items-center gap-2"><Star className="h-4 w-4 text-vert" /> Avis réels</li>
            </ul>

            <div className="hero-reveal pt-2">
              <Estimator />
            </div>
          </div>

          {/* ── Visuel : ouvrière détourée, posée sur un dégradé de marque ── */}
          <div className="hero-photo relative">
            {/* Photo de la technicienne (casque jaune, détourée) */}
            <div className="relative aspect-[4/5]">
              <img
                src={heroWorker}
                alt="Technicienne du bâtiment Desby"
                className="w-full h-full object-contain"
                loading="eager"
              />
            </div>
            {/* Sticker 3D flottant posé en haut à gauche de la photo */}
            <Suspense fallback={null}>
              <GLBSticker
                src="/worker_peao.glb"
                className="hidden lg:block absolute -left-12 top-6 w-24 h-28 xl:w-28 xl:h-32"
                rotate={-6}
              />
            </Suspense>
            {/* Badge statique d'évaluation */}
            <div className="hero-badge absolute bottom-4 left-4 bg-white border border-navy/10 rounded-lg px-4 py-3 flex items-center gap-3">
              <span className="font-heading font-extrabold text-navy text-lg leading-none">4,8</span>
              <span>
                <span className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => <Star key={i} className={`h-3 w-3 ${i < 4 ? 'fill-current' : ''} text-[#F2A33A]`} />)}
                </span>
                <span className="text-[11px] text-navy/60 mt-0.5 block">Évaluation moyenne</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════ METIERS · EXPLORATEUR ═══════════════════════ */}
      <TradesSection categories={categories} totalArtisans={totalArtisans} />

      {/* ═══════════════════════ COMMENT ÇA MARCHE ═══════════════════════ */}
      <HowItWorks />

      {/* ═══════════════════════ TÉMOIGNAGES · RÉASSURANCE ═══════════════════════ */}
      <Testimonials />

      {/* ═════════════════ PANORAMA PARALLAXE (adapté isladjan) ═════════════════ */}
      <LandscapeScene />

      {/* ═══════════════════════ CTA FINAL ═══════════════════════ */}
      <section className="relative overflow-hidden brand-surface-bordeaux bg-bordeaux text-white">
        {/* Petit bâtisseur 3D à droite, ingénieur aux plans en face à gauche */}
        <Sticker src={architecturalEngineering} className="hidden lg:block -left-6 bottom-0 w-40 reveal" rotate={3} />
        <Sticker src={builder3d} className="-right-3 bottom-0 hidden lg:block w-36 reveal" rotate={-4} />
        <FadeUp className="max-w-3xl mx-auto px-6 py-24 lg:py-28 text-center space-y-6 relative z-10">
          <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            Vous êtes technicien&nbsp;?
          </h2>
          <p className="text-white/80 text-lg leading-relaxed max-w-xl mx-auto">
            Créez votre profil gratuitement, recevez des demandes de votre
            quartier et développez votre clientèle.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white text-bordeaux font-semibold hover:bg-bordeaux-soft transition-colors duration-200"
            >
              Créer mon profil <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/search"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full border-2 border-white/40 text-white font-semibold hover:bg-white/10 transition-colors duration-200"
            >
              Je cherche un technicien
            </Link>
          </div>
        </FadeUp>
      </section>
    </div>
  );
};

export default Landing;
