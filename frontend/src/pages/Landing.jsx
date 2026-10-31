import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import api from '../services/api';
import { getCategoryIcon, getCategoryEmojiFallback } from '../utils/iconHelper';
import { gsap, ScrollTrigger, SplitText, Draggable, prefersReducedMotion, scrollToTarget, burst } from '../lib/motion';
import artisanHero from '../assets/artisan_hero.png';
import artisanPixar from '../assets/artisan_pixar.png';

const TOOLS = [
  { icon: 'fa-wrench', bg: 'bg-white text-bordeaux' },
  { icon: 'fa-paint-roller', bg: 'bg-vert-soft text-vert' },
  { icon: 'fa-bolt', bg: 'bg-sun text-navy' },
  { icon: 'fa-screwdriver-wrench', bg: 'bg-navy text-white' },
  { icon: 'fa-key', bg: 'bg-white text-navy' },
  { icon: 'fa-snowflake', bg: 'bg-vert-soft text-vert' },
  { icon: 'fa-trowel-bricks', bg: 'bg-white text-bordeaux' },
  { icon: 'fa-seedling', bg: 'bg-navy text-vert-bright' },
];

// Positions absolues des outils dans la carte hero — GSAP Draggable + bounce-in
const TOOL_SPOTS = [
  { key: 'wrench',   icon: 'fa-wrench',            bg: 'bg-white text-bordeaux',   sz: 'h-12 w-12 text-xl',   top: '10%', left: '4%'  },
  { key: 'bolt',     icon: 'fa-bolt',              bg: 'bg-sun text-navy',         sz: 'h-10 w-10 text-lg',   top:  '5%', left: '31%' },
  { key: 'paint',    icon: 'fa-paint-roller',      bg: 'bg-vert-soft text-vert',   sz: 'h-11 w-11 text-lg',   top:  '8%', left: '67%' },
  { key: 'screw',    icon: 'fa-screwdriver-wrench',bg: 'bg-navy text-white',       sz: 'h-11 w-11 text-lg',   top: '37%', left: '2%'  },
  { key: 'key',      icon: 'fa-key',               bg: 'bg-white text-navy',       sz: 'h-10 w-10 text-base', top: '57%', left: '75%' },
  { key: 'snow',     icon: 'fa-snowflake',         bg: 'bg-vert-soft text-vert',   sz: 'h-9 w-9 text-sm',    top: '20%', left: '51%' },
  { key: 'trowel',   icon: 'fa-trowel-bricks',    bg: 'bg-white text-bordeaux',   sz: 'h-9 w-9 text-sm',    top: '71%', left: '3%'  },
  { key: 'seedling', icon: 'fa-seedling',          bg: 'bg-navy text-vert-bright', sz: 'h-9 w-9 text-sm',    top: '47%', left: '61%' },
];

const STEPS = [
  { icon: 'fa-magnifying-glass', title: 'Recherchez et comparez', text: 'Choisissez un métier et votre commune, puis comparez profils, avis vérifiés et réalisations.' },
  { icon: 'fa-calendar-check', title: 'Réservez en ligne', text: "Décrivez votre besoin, proposez une date et un tarif. L'artisan accepte ou refuse votre demande." },
  { icon: 'fa-comments', title: 'Échangez en direct', text: "Précisez les détails avec l'artisan grâce à la messagerie intégrée, sans partager votre numéro." },
  { icon: 'fa-star', title: 'Évaluez le travail', text: "Une fois l'intervention terminée, laissez une note et un avis pour guider les autres clients." },
];

// Bouton « aimanté » qui suit légèrement le curseur (Framer Motion)
const MagneticButton = ({ to, children, className }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 200, damping: 15 });
  const sy = useSpring(y, { stiffness: 200, damping: 15 });
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * 0.35);
    y.set((e.clientY - r.top - r.height / 2) * 0.35);
  };
  return (
    <motion.div style={{ x: sx, y: sy }} onMouseMove={onMove} onMouseLeave={() => { x.set(0); y.set(0); }} className="inline-block">
      <Link to={to} className={className}>{children}</Link>
    </motion.div>
  );
};

const Landing = () => {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [plans, setPlans] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [city, setCity] = useState('');
  const [wordIdx, setWordIdx] = useState(0);
  const navigate = useNavigate();
  const root = useRef(null);
  const heroSceneRef = useRef(null);

  // ── Parallaxe souris : 4 couches de profondeur ──────────────────────────
  const heroMouseX = useMotionValue(0.5);
  const heroMouseY = useMotionValue(0.5);
  const sX = useSpring(heroMouseX, { stiffness: 45, damping: 18 });
  const sY = useSpring(heroMouseY, { stiffness: 45, damping: 18 });
  // Couche 1 – clé géante (fond atmosphérique, mouvement minimal)
  const wrenchX = useTransform(sX, [0, 1], [-10, 10]);
  const wrenchY = useTransform(sY, [0, 1], [-6,  6]);
  // Couche 2 – artisan Pixar (personnage principal)
  const pixarX  = useTransform(sX, [0, 1], [-20, 20]);
  const pixarY  = useTransform(sY, [0, 1], [-12, 12]);
  // Couche 3 – figurine 3D (second plan, plus mobile)
  const figureX = useTransform(sX, [0, 1], [-32, 32]);
  const figureY = useTransform(sY, [0, 1], [-19, 19]);

  const onHeroMove = (e) => {
    const r = heroSceneRef.current?.getBoundingClientRect();
    if (!r) return;
    heroMouseX.set((e.clientX - r.left) / r.width);
    heroMouseY.set((e.clientY - r.top) / r.height);
  };
  const onHeroLeave = () => { heroMouseX.set(0.5); heroMouseY.set(0.5); };

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.categories)).catch((e) => console.error('Catégories', e));
    api.get('/plans', { params: { audience: 'artisan' } }).then((res) => setPlans(res.data.plans)).catch(() => {});
    api.get('/artisans', { params: { sort: 'rating' } })
      .then((res) => setFeatured(res.data.artisans.data.slice(0, 3)))
      .catch((e) => console.error('Artisans', e));
  }, []);

  const words = categories.length ? categories.map((c) => c.name.toLowerCase()) : ['plomberie', 'électricité', 'menuiserie', 'peinture'];
  useEffect(() => {
    const t = setInterval(() => setWordIdx((i) => i + 1), 2400);
    return () => clearInterval(t);
  }, []);

  const totalArtisans = categories.reduce((sum, c) => sum + (c.artisans_count || 0), 0);

  // --- Animations GSAP de structure
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context((self) => {
      // Titre découpé en lettres
      const splits = gsap.utils.toArray('.hero-split').map((el) => SplitText.create(el, { type: 'words,chars', mask: 'words' }));
      const chars = splits.flatMap((s) => s.chars);

      const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
      intro
        .from('.hero-eyebrow', { y: 20, opacity: 0, duration: 0.6 })
        .from(chars, { yPercent: 120, rotate: 12, duration: 0.8, stagger: 0.022 }, '-=0.3')
        .from('.hero-word', { opacity: 0, y: 30, duration: 0.8 }, '<0.3')
        .from('.hero-sub', { y: 20, opacity: 0, duration: 0.7 }, '-=0.5')
        .from('.hero-search', { y: 30, opacity: 0, scale: 0.97, duration: 0.8 }, '-=0.5')
        .from('.hero-chip', { y: 12, opacity: 0, stagger: 0.08, duration: 0.5 }, '-=0.5')
        .from('.hero-board', { y: 60, opacity: 0, rotate: 4, duration: 1, ease: 'expo.out' }, 0.3)
        // Les outils tombent dans la boîte et rebondissent
        .from('.tool', { y: -420, rotate: () => gsap.utils.random(-180, 180), duration: 1.1, stagger: { each: 0.08, from: 'random' }, ease: 'bounce.out' }, 0.7)
        .from('.hero-float', { scale: 0, opacity: 0, stagger: 0.15, duration: 0.7, ease: 'back.out(2)' }, 1.4);

      // Outils déplaçables : on les lance, ils reviennent en place avec un effet élastique
      intro.call(() => self.add(() => Draggable.create('.tool', {
        bounds: '.hero-board',
        onDragStart() { /* tools are absolutely positioned — no clip-path reset needed */ },
        onPress() { gsap.to(this.target, { scale: 1.15, rotate: gsap.utils.random(-15, 15), duration: 0.2 }); },
        onRelease() { gsap.to(this.target, { x: 0, y: 0, scale: 1, rotate: 0, duration: 1.1, ease: 'elastic.out(1, 0.4)' }); },
      })));

      // Survol des lettres : petit saut élastique
      chars.forEach((c) => {
        c.addEventListener('mouseenter', () => {
          gsap.timeline()
            .to(c, { y: -14, scaleY: 1.1, color: '#6B1D2F', duration: 0.18, ease: 'power2.out' })
            .to(c, { y: 0, scaleY: 1, color: '#0B1A33', duration: 0.7, ease: 'elastic.out(1.2, 0.35)' });
        });
      });

      gsap.utils.toArray('.hero-float').forEach((el, i) => {
        gsap.to(el, { y: i % 2 ? 12 : -12, duration: 2.4 + i * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2 });
      });

      // Le marteau tape le clou, le clou s'enfonce, des étincelles jaillissent
      gsap.timeline({ repeat: -1, repeatDelay: 1.6, delay: 2.4 })
        .to('.hammer', { rotate: -40, duration: 0.35, ease: 'power2.out' })
        .to('.hammer', { rotate: 18, duration: 0.12, ease: 'power4.in' })
        .to('.nail', { scaleY: 0.82, y: 3, duration: 0.08, transformOrigin: 'bottom' }, '<0.1')
        .fromTo('.spark', { scale: 0, opacity: 1, x: 0, y: 0 }, {
          scale: 1, opacity: 0, x: (i) => [-34, -14, 14, 34][i], y: (i) => [-18, -34, -34, -18][i], duration: 0.5, ease: 'power2.out',
        }, '<')
        .to('.hero-board', { x: 3, duration: 0.05, yoyo: true, repeat: 3 }, '<')
        .to('.hammer', { rotate: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)' })
        .to('.nail', { scaleY: 1, y: 0, duration: 0.4, ease: 'back.out(3)' }, '<');

      // Parallaxe du visuel au défilement
      gsap.to('.hero-board', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });


      gsap.utils.toArray('.stat-card').forEach((card, i) => {
        gsap.from(card, { y: 50, opacity: 0, rotate: i % 2 ? 3 : -3, duration: 0.8, ease: 'back.out(1.6)', scrollTrigger: { trigger: card, start: 'top 90%' } });
      });

      gsap.utils.toArray('.split-title').forEach((el) => {
        const s = SplitText.create(el, { type: 'words', mask: 'words' });
        gsap.from(s.words, { yPercent: 100, duration: 0.8, stagger: 0.05, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
      });

      // Étapes : ligne qui se dessine + étapes qui s'allument
      gsap.fromTo('.steps-line', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 65%', end: 'bottom 65%', scrub: 0.6 } });
      gsap.utils.toArray('.step').forEach((step) => {
        ScrollTrigger.create({ trigger: step, start: 'top 65%', end: 'bottom 65%', toggleClass: { targets: step, className: 'is-on' } });
        gsap.from(step, { x: 60, opacity: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: step, start: 'top 85%' } });
      });

      // CTA : grand texte qui glisse, outils qui flottent à des vitesses différentes
      gsap.fromTo('.cta-text', { xPercent: 10 }, { xPercent: -10, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.utils.toArray('.cta-icon').forEach((el) => {
        const sp = Number(el.dataset.speed);
        gsap.fromTo(el, { y: 120 * sp }, { y: -120 * sp, rotate: 40 * sp, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  // --- Animations dépendant des données
  useLayoutEffect(() => {
    if (prefersReducedMotion() || !categories.length) return;
    const ctx = gsap.context(() => {
      // Rangée de métiers : apparition en cascade puis léger flottement, chacune à son rythme
      gsap.set('.trade-chip', { opacity: 0, y: 28, scale: 0.92 });
      gsap.to('.trade-chip', {
        opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.07, ease: 'power3.out',
        scrollTrigger: { trigger: '.trade-row', start: 'top 92%', once: true },
        onComplete: () => {
          gsap.utils.toArray('.trade-chip').forEach((el, i) => {
            gsap.to(el, { y: i % 2 ? -7 : 7, duration: 2.4 + (i % 4) * 0.35, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.12 });
          });
        },
      });
      ScrollTrigger.batch('.cat-card', {
        start: 'top 90%',
        onEnter: (batch) => gsap.fromTo(batch, { y: 60, opacity: 0, scale: 0.8, rotate: () => gsap.utils.random(-8, 8) }, { y: 0, opacity: 1, scale: 1, rotate: 0, stagger: 0.07, duration: 0.8, ease: 'back.out(1.8)', overwrite: true }),
      });
      gsap.utils.toArray('.stat-num').forEach((el) => {
        const end = parseFloat(el.dataset.value || '0');
        const obj = { v: 0 };
        gsap.to(obj, {
          v: end, duration: 1.6, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 90%' },
          onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString('fr-FR'); },
        });
      });
      ScrollTrigger.refresh();
    }, root);
    return () => ctx.revert();
  }, [categories.length]);

  useLayoutEffect(() => {
    if (prefersReducedMotion() || !featured.length) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('.artisan-card', { clipPath: 'inset(100% 0% 0% 0% round 28px)', y: 30 }, {
        clipPath: 'inset(0% 0% 0% 0% round 28px)', y: 0, duration: 1.1, stagger: 0.15, ease: 'power4.out',
        scrollTrigger: { trigger: '.artisans-grid', start: 'top 80%' },
      });
    }, root);
    return () => ctx.revert();
  }, [featured.length]);

  useLayoutEffect(() => {
    if (prefersReducedMotion() || !plans.length) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.plan-card', {
        y: -120, opacity: 0, rotate: (i) => (i - 1) * 14, duration: 1, stagger: 0.14, ease: 'bounce.out',
        scrollTrigger: { trigger: '.plans', start: 'top 70%' },
      });
      ScrollTrigger.refresh();
    }, root);
    return () => ctx.revert();
  }, [plans.length]);

  const handleSearch = (e) => {
    e.preventDefault();
    const btn = e.currentTarget.querySelector('button[type=submit]').getBoundingClientRect();
    burst(btn.left + btn.width / 2, btn.top + btn.height / 2);
    const params = new URLSearchParams();
    if (selectedCategory) params.set('category_id', selectedCategory);
    if (city) params.set('city', city);
    setTimeout(() => navigate(`/search?${params.toString()}`), prefersReducedMotion() ? 0 : 450);
  };

  return (
    <div ref={root} className="overflow-x-clip">
      {/* ================= HERO (fond vert clair) ================= */}
      <section className="hero relative min-h-screen pt-28 pb-16 lg:pt-32 flex items-center bg-vert-soft">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center w-full">
          <div className="lg:col-span-7 space-y-7">
            <span className="hero-eyebrow eyebrow">Plateforme d'artisans · Côte d'Ivoire</span>
            <h1 className="font-heading font-extrabold text-navy text-5xl sm:text-6xl xl:text-7xl leading-[0.98] cursor-default">
              <span className="hero-split block">Votre artisan en</span>
              <span className="hero-word block overflow-hidden h-[1.06em] relative">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={wordIdx}
                    initial={{ y: '100%', rotate: 4 }}
                    animate={{ y: '0%', rotate: 0 }}
                    exit={{ y: '-100%', rotate: -4 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-x-0 top-0 leading-[1] text-bordeaux italic pr-2 origin-left"
                  >
                    {words[wordIdx % words.length]}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span className="hero-split block">près de chez vous.</span>
            </h1>
            <p className="hero-sub text-lg text-navy/65 max-w-xl leading-relaxed">
              Des artisans vérifiés, des avis réels et une réservation en quelques clics, d'Abidjan à Bouaké.
            </p>

            <form onSubmit={handleSearch} className="hero-search bg-white rounded-2xl sm:rounded-full p-2 shadow-elevated flex flex-col sm:flex-row gap-2 max-w-2xl">
              <div className="flex items-center gap-3 px-4 flex-[1.3] min-w-0">
                <i className="fa-solid fa-screwdriver-wrench text-bordeaux"></i>
                <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="w-full py-3 bg-transparent focus:outline-none text-navy font-medium">
                  <option value="">Quel métier ?</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{getCategoryEmojiFallback(cat.icon)} {cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="hidden sm:block w-px bg-navy/10 my-2"></div>
              <div className="flex items-center gap-3 px-4 flex-1 min-w-0">
                <i className="fa-solid fa-location-dot text-vert"></i>
                <input type="text" placeholder="Commune (ex : Cocody)" value={city} onChange={(e) => setCity(e.target.value)} className="w-full py-3 bg-transparent focus:outline-none placeholder:text-navy/40 font-medium" />
              </div>
              <button type="submit" className="btn-primary !py-3.5 !px-7 shrink-0">
                <i className="fa-solid fa-magnifying-glass"></i> Rechercher
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {categories.slice(0, 5).map((cat) => (
                <Link key={cat.id} to={`/search?category_id=${cat.id}`} className="hero-chip group text-sm font-semibold px-4 py-2 rounded-full bg-white border border-navy/10 hover:border-navy hover:bg-navy hover:text-white transition-all duration-300 hover:-translate-y-0.5">
                  {getCategoryIcon(cat.icon, 'mr-1.5 text-xs icon-wiggle')} {cat.name}
                </Link>
              ))}
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════
               SCÈNE 3D PREMIUM — parallaxe souris multi-couches
          ══════════════════════════════════════════════════════════ */}
          <div
            className="lg:col-span-5 relative select-none"
            ref={heroSceneRef}
            onMouseMove={onHeroMove}
            onMouseLeave={onHeroLeave}
          >
            {/* ── Carte bordeaux principale (hero-board pour GSAP) ── */}
            <div
              className="hero-board relative bg-bordeaux rounded-[2.5rem] shadow-elevated overflow-hidden max-w-md mx-auto lg:max-w-none"
              style={{ minHeight: '520px' }}
            >
              {/* Cercles décoratifs d'ambiance */}
              <div aria-hidden className="absolute -top-24 -right-24 w-96 h-96 bg-white/[0.03] rounded-full pointer-events-none" />
              <div aria-hidden className="absolute -bottom-20 -left-20 w-72 h-72 bg-black/[0.07] rounded-full pointer-events-none" />
              <div aria-hidden className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full blur-3xl bg-bordeaux-light/20 pointer-events-none" />

              {/* ── En-tête carte ── */}
              <div className="relative z-10 flex items-center justify-between text-white px-6 pt-6 pb-0 sm:px-8 sm:pt-8">
                <span className="font-heading text-xl font-bold tracking-tight">La boîte à outils</span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                  <i className="fa-solid fa-hand-pointer mr-1" />Interactif
                </span>
              </div>

              {/* ══ COUCHE 1 — Clé à molette géante (atmosphérique) ══ */}
              <motion.div
                aria-hidden
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
                style={{ x: wrenchX, y: wrenchY }}
              >
                <i
                  className="fa-solid fa-wrench text-white/[0.06]"
                  style={{
                    fontSize: 'clamp(200px, 42vw, 340px)',
                    transform: 'rotate(-28deg)',
                    lineHeight: 1,
                    filter: 'blur(1px)',
                  }}
                />
              </motion.div>

              {/* ══ COUCHE 2 — Artisan Pixar (personnage principal) ══ */}
              <motion.div
                className="absolute bottom-0 inset-x-0 flex justify-center items-end pointer-events-none"
                style={{ x: pixarX, y: pixarY, zIndex: 20 }}
              >
                <img
                  src={artisanPixar}
                  alt="Artisan Desby"
                  className="h-[310px] sm:h-[360px] object-contain object-bottom"
                  style={{ filter: 'drop-shadow(0 28px 44px rgba(0,0,0,0.60))' }}
                />
              </motion.div>

              {/* ══ COUCHE 3 — Figurine 3D casque orange (second plan) ══ */}
              <motion.div
                className="absolute bottom-0 right-0 pointer-events-none"
                style={{ x: figureX, y: figureY, zIndex: 30 }}
              >
                <img
                  src={artisanHero}
                  alt=""
                  className="h-[190px] sm:h-[220px] object-contain object-bottom"
                  style={{ filter: 'drop-shadow(0 14px 28px rgba(0,0,0,0.50))' }}
                />
              </motion.div>

              {/* ══ COUCHE 4 — Outils flottants (GSAP : bounce-in + Draggable) ══ */}
              {TOOL_SPOTS.map((t) => (
                <span
                  key={t.key}
                  data-cursor
                  className={`tool absolute rounded-2xl flex items-center justify-center shadow-elevated cursor-grab active:cursor-grabbing select-none z-40 ${t.bg} ${t.sz}`}
                  style={{ top: t.top, left: t.left }}
                >
                  <i className={`fa-solid ${t.icon} pointer-events-none`} />
                </span>
              ))}

              {/* ══ Clou + Marteau (animation GSAP répétitive) ══ */}
              <div className="absolute bottom-5 right-16 z-40 flex flex-col items-center gap-0.5" style={{ zIndex: 45 }}>
                <div className="nail relative w-1.5 h-7 bg-white/75 rounded-b-sm">
                  <span className="absolute -top-1 -left-[6px] h-[5px] w-[18px] rounded-full bg-white/85" />
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} className="spark absolute -top-2 left-0 h-2 w-2 rounded-full bg-sun opacity-0" />
                  ))}
                </div>
                <i className="hammer fa-solid fa-hammer text-white text-4xl origin-[85%_85%]" />
              </div>
            </div>

            {/* ── Badge flottant : Artisans vérifiés ── */}
            <div className="hero-float absolute -top-6 -left-4 sm:-left-8 bg-white rounded-2xl shadow-elevated p-3.5 flex items-center gap-3 z-50">
              <span className="h-10 w-10 rounded-full bg-vert-soft text-vert flex items-center justify-center shrink-0">
                <i className="fa-solid fa-shield-halved" />
              </span>
              <div>
                <div className="text-sm font-bold">Artisans vérifiés</div>
                <div className="text-xs text-navy/50">Dossiers validés par Desby</div>
              </div>
            </div>

            {/* ── Badge flottant : Réservation confirmée ── */}
            <div className="hero-float absolute -bottom-8 -right-3 sm:-right-8 bg-white rounded-2xl shadow-elevated p-4 w-56 z-50">
              <span className="text-xs font-bold text-vert flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-vert-bright dot-pulse" /> Confirmée
              </span>
              <div className="mt-1.5 text-sm font-bold">Réservation acceptée</div>
              <div className="text-xs text-navy/50">L'artisan a confirmé votre créneau</div>
            </div>
          </div>
        </div>

        <a href="#metiers" onClick={(e) => { e.preventDefault(); scrollToTarget('#metiers'); }} className="hidden md:flex absolute bottom-6 left-1/2 -translate-x-1/2 flex-col items-center gap-2 text-xs font-semibold text-navy/40 hover:text-bordeaux transition-colors">
          Défiler
          <span className="h-10 w-6 rounded-full border-2 border-current flex justify-center pt-1.5"><span className="h-2 w-1 rounded-full bg-current animate-bounce"></span></span>
        </a>
      </section>

      {/* ================= MÉTIERS EN DOUCEUR ================= */}
      <section className="bg-vert-pale pt-14 pb-4">
        <div className="trade-row max-w-5xl mx-auto px-4 sm:px-6 min-h-[96px] flex flex-wrap justify-center gap-3 sm:gap-4">
          {categories.map((c) => (
            <Link
              key={c.id}
              to={`/search?category_id=${c.id}`}
              className="trade-chip group inline-flex items-center gap-3 pl-3 pr-5 py-2.5 rounded-full bg-white shadow-soft hover:shadow-card hover:bg-bordeaux hover:text-white transition-colors duration-300"
            >
              <span className="h-9 w-9 rounded-full bg-vert-soft text-vert flex items-center justify-center text-sm group-hover:bg-white/15 group-hover:text-white transition-colors duration-300">{getCategoryIcon(c.icon)}</span>
              <span className="font-heading font-bold">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ================= CHIFFRES ================= */}
      <section className="bg-vert-pale">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { value: categories.length, suffix: '', label: 'métiers couverts', icon: 'fa-toolbox', color: 'text-white bg-bordeaux' },
            { value: totalArtisans, suffix: '', label: 'artisans actifs', icon: 'fa-user-check', color: 'text-vert bg-vert-soft' },
            { value: 0, suffix: ' FCFA', label: 'de frais pour les clients', icon: 'fa-hand-holding-heart', color: 'text-white bg-navy' },
            { value: 4, suffix: ' étapes', label: "de la recherche à l'avis", icon: 'fa-route', color: 'text-bordeaux bg-bordeaux-soft' },
          ].map((s) => (
            <motion.div key={s.label} whileHover={{ y: -6, rotate: -1 }} className="stat-card card group">
              <span className={`h-11 w-11 rounded-xl flex items-center justify-center ${s.color}`}><i className={`fa-solid ${s.icon} icon-wiggle`}></i></span>
              <div className="mt-5 font-heading text-4xl sm:text-5xl font-extrabold text-navy">
                <span className="stat-num" data-value={s.value}>{s.value}</span>
                <span className="text-xl sm:text-2xl text-navy/40">{s.suffix}</span>
              </div>
              <div className="text-sm text-navy/55 font-medium mt-1">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ================= MÉTIERS ================= */}
      <section id="metiers" className="bg-vert-pale">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-4">
              <span className="eyebrow">Nos corps de métier</span>
              <h2 className="split-title section-title max-w-xl">Un spécialiste pour chaque besoin de la maison</h2>
            </div>
            <Link to="/search" className="btn-outline self-start md:self-auto">
              Tous les artisans <i className="fa-solid fa-arrow-right text-sm"></i>
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {categories.length > 0 ? categories.map((cat, idx) => {
              const dark = idx % 4 === 0 || idx % 4 === 3;
              return (
                <motion.div
                  key={cat.id}
                  whileHover={{ y: -8, scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                  className="cat-card"
                  style={{ transformPerspective: 900 }}
                >
                  <Link
                    to={`/search?category_id=${cat.id}`}
                    className={`group relative flex flex-col justify-between h-44 sm:h-52 p-5 sm:p-6 rounded-2xl overflow-hidden shadow-soft hover:shadow-elevated transition-shadow duration-300 ${
                      dark ? 'bg-bordeaux text-white' : 'bg-white'
                    }`}
                  >
                    {/* Orbe de profondeur au survol */}
                    <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl ${
                      dark ? 'bg-gradient-to-br from-bordeaux-light/30 to-transparent' : 'bg-gradient-to-br from-vert-soft/60 to-transparent'
                    }`} />

                    <motion.span
                      variants={{ rest: { rotateY: 0, y: 0, scale: 1 }, hover: { rotateY: 360, y: -6, scale: 1.1 } }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      className={`relative z-10 h-12 w-12 rounded-xl flex items-center justify-center text-xl ${
                        dark ? 'bg-white/15' : 'bg-vert-soft text-vert'
                      }`}
                    >
                      {getCategoryIcon(cat.icon)}
                    </motion.span>

                    <div className="relative z-10">
                      <h3 className="font-heading text-xl font-bold">{cat.name}</h3>
                      <p className={`text-xs mt-1 font-semibold ${dark ? 'text-white/70' : 'text-navy/45'}`}>
                        {cat.artisans_count} artisan{cat.artisans_count > 1 ? 's' : ''} actif{cat.artisans_count > 1 ? 's' : ''}
                      </p>
                    </div>

                    <motion.span
                      variants={{ rest: { scale: 0, rotate: -90, opacity: 0 }, hover: { scale: 1, rotate: 0, opacity: 1 } }}
                      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                      className={`absolute top-5 right-5 h-9 w-9 rounded-full flex items-center justify-center ${
                        dark ? 'bg-white text-bordeaux' : 'bg-navy text-white'
                      }`}
                    >
                      <i className="fa-solid fa-arrow-right -rotate-45 text-sm" />
                    </motion.span>
                  </Link>
                </motion.div>
              );
            }) : (
              [...Array(8)].map((_, i) => <div key={i} className="h-44 sm:h-52 rounded-2xl bg-white/70 animate-pulse" />)
            )}
          </div>
        </div>
      </section>

      {/* ================= COMMENT ÇA MARCHE ================= */}
      <section id="how-it-works" className="bg-vert-soft">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 grid lg:grid-cols-2 gap-16">
          <div className="lg:sticky lg:top-32 self-start space-y-6">
            <span className="eyebrow">Comment ça marche</span>
            <h2 className="split-title section-title">De la recherche à l'avis, en quatre étapes</h2>
            <p className="text-navy/60 max-w-md leading-relaxed">
              Desby vous accompagne du premier clic jusqu'à la fin du chantier, avec un suivi clair de chaque demande.
            </p>
            <Link to="/search" className="btn-primary">Commencer maintenant <i className="fa-solid fa-arrow-right"></i></Link>
          </div>

          <div className="steps relative pl-10 sm:pl-14 space-y-6">
            <div className="absolute left-4 sm:left-6 top-2 bottom-2 w-1 rounded-full bg-white"></div>
            <div className="steps-line absolute left-4 sm:left-6 top-2 bottom-2 w-1 rounded-full bg-bordeaux origin-top"></div>
            {STEPS.map((s, i) => (
              <div key={s.title} className="step group relative card !p-7 !border-transparent [&.is-on]:shadow-elevated [&.is-on]:-translate-y-1 transition-all duration-500 overflow-hidden">
                {/* Numéro de l'étape en décoratif 3D */}
                <span aria-hidden className="absolute top-4 right-5 font-heading font-extrabold text-7xl text-navy/[0.05] leading-none select-none pointer-events-none">
                  0{i + 1}
                </span>
                <span className="absolute -left-[2.3rem] sm:-left-[2.8rem] top-8 h-5 w-5 rounded-full bg-white border-4 border-white transition-all duration-500 group-[.is-on]:border-bordeaux group-[.is-on]:scale-125"></span>
                <div className="flex items-start gap-5">
                  <span className="h-12 w-12 shrink-0 rounded-xl bg-vert-soft text-vert flex items-center justify-center text-lg transition-all duration-500 group-[.is-on]:bg-bordeaux group-[.is-on]:text-white group-[.is-on]:rotate-[-8deg] group-[.is-on]:scale-110">
                    <i className={`fa-solid ${s.icon}`}></i>
                  </span>
                  <div>
                    <div className="text-xs font-bold text-navy/35 tracking-widest">ÉTAPE 0{i + 1}</div>
                    <h3 className="font-heading text-xl font-bold mt-1">{s.title}</h3>
                    <p className="text-sm text-navy/60 mt-2 leading-relaxed">{s.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= ARTISANS À LA UNE ================= */}
      {featured.length > 0 && (
        <section className="bg-vert-pale">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
            <div className="text-center space-y-4 mb-14">
              <span className="eyebrow justify-center">Les mieux notés</span>
              <h2 className="split-title section-title">Ils ont la confiance des clients</h2>
            </div>
            <div className="artisans-grid grid md:grid-cols-3 gap-6">
              {featured.map((a) => (
                <motion.div
                  key={a.id}
                  whileHover={{ y: -10, scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                >
                  <Link to={`/artisans/${a.user_id}`} className="artisan-card group block rounded-[28px] bg-white shadow-soft hover:shadow-elevated transition-shadow duration-500 overflow-hidden">
                    <div className="h-36 bg-bordeaux relative overflow-hidden">
                      {/* Motif décoratif */}
                      <div className="absolute inset-0 opacity-20" style={{
                        backgroundImage: 'radial-gradient(circle at 80% 50%, #8B263E 0%, transparent 60%)',
                      }} />
                      <i className="fa-solid fa-quote-right absolute -bottom-4 right-6 text-8xl text-white/10 transition-transform duration-700 group-hover:-rotate-12 group-hover:scale-110" />
                      {a.user?.subscription?.plan && a.user.subscription.plan !== 'free' && (
                        <span className="absolute top-4 right-4 bg-white text-bordeaux text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
                          <i className="fa-solid fa-crown text-sun mr-1" />{a.user.subscription.plan}
                        </span>
                      )}
                  </div>
                  <div className="px-6 pb-6 -mt-10 relative">
                    {a.user?.avatar ? (
                      <img src={a.user.avatar} alt="" className="h-20 w-20 rounded-2xl object-cover ring-4 ring-white shadow-card transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105" />
                    ) : (
                      <div className="h-20 w-20 rounded-2xl bg-navy text-white ring-4 ring-white shadow-card flex items-center justify-center font-heading text-2xl font-bold transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105">
                        {a.user?.first_name?.[0]}{a.user?.last_name?.[0]}
                      </div>
                    )}
                    <h3 className="font-heading text-xl font-bold mt-4 flex items-center gap-2">
                      {a.user?.first_name} {a.user?.last_name}
                      {a.verification_status === 'verified' && <i className="fa-solid fa-circle-check text-vert text-base"></i>}
                    </h3>
                    <div className="text-sm text-navy/55 font-medium">{a.categories?.map((c) => c.name).join(' · ') || 'Artisan'}</div>
                    <div className="flex items-center justify-between mt-5 pt-5 border-t border-navy/5 text-sm">
                      <span className="font-bold"><i className="fa-solid fa-star text-sun mr-1"></i>{Number(a.average_rating || 0).toFixed(1)} <span className="text-navy/40 font-medium">({a.total_reviews})</span></span>
                      <span className="text-navy/55"><i className="fa-solid fa-location-dot text-bordeaux mr-1"></i>{a.user?.city || "Côte d'Ivoire"}</span>
                    </div>
                  </div>
                </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================= OFFRES ARTISANS (fond bordeaux) ================= */}
      <section className="plans relative bg-bordeaux text-white py-24 overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <span className="eyebrow !text-white/70 justify-center">Espace artisans</span>
            <h2 className="split-title section-title !text-white">Développez votre activité</h2>
            <p className="text-white/65 max-w-xl mx-auto">Commencez gratuitement, passez à une formule supérieure quand vous voulez plus de visibilité. Paiement Mobile Money via Genius Pay.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto items-center">
            {plans.map((p) => (
              <div key={p.id} className={`plan-card relative rounded-[28px] p-8 transition-transform duration-500 hover:-translate-y-2 hover:rotate-1 ${p.is_popular ? 'bg-white text-navy md:py-12 shadow-elevated' : 'bg-bordeaux-dark border border-white/10'}`}>
                {p.is_popular && <span className="absolute -top-3 left-8 bg-sun text-navy text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full animate-bounce">Populaire</span>}
                <h3 className="font-heading text-2xl font-bold">{p.name}</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-heading text-5xl font-extrabold">{Number(p.price).toLocaleString('fr-FR')}</span>
                  <span className={p.is_popular ? 'text-navy/50' : 'text-white/55'}>FCFA{p.price > 0 ? '/mois' : ''}</span>
                </div>
                <ul className="mt-8 space-y-3 text-sm">
                  {(p.perks || []).filter((f) => f.included).slice(0, 5).map((f) => (
                    <li key={f.text} className="flex items-center gap-3">
                      <span className={`h-5 w-5 shrink-0 rounded-full flex items-center justify-center text-[10px] ${p.is_popular ? 'bg-vert-soft text-vert' : 'bg-white/10 text-white'}`}><i className="fa-solid fa-check"></i></span>
                      {f.text}
                    </li>
                  ))}
                </ul>
                <Link to="/pricing" className={`mt-10 w-full ${p.is_popular ? 'btn-primary' : 'btn-outline !bg-transparent !text-white !border-white/30 hover:!bg-white hover:!text-navy'}`}>
                  {p.price === 0 ? 'Commencer' : `Choisir ${p.name}`}
                </Link>
              </div>
            ))}
          </div>
          <p className="text-center mt-12 text-white/65 text-sm">
            Vous cherchez des artisans ? <Link to="/pricing?audience=client" className="text-white font-bold underline underline-offset-4 hover:text-sun">Découvrez aussi nos offres clients</Link>
          </p>
        </div>
      </section>

      {/* ================= CTA (fond vert clair) ================= */}
      <section className="cta relative py-28 overflow-hidden bg-vert-soft">
        {[
          ['fa-wrench', 'left-[6%] top-[18%]', 1.2, 'text-bordeaux'],
          ['fa-paint-roller', 'right-[8%] top-[12%]', 0.7, 'text-vert'],
          ['fa-bolt', 'left-[14%] bottom-[12%]', 0.9, 'text-navy'],
          ['fa-hammer', 'right-[16%] bottom-[16%]', 1.4, 'text-bordeaux'],
          ['fa-key', 'left-[45%] top-[6%]', 0.5, 'text-vert'],
        ].map(([icon, pos, speed, color]) => (
          <span key={icon} data-speed={speed} className={`cta-icon hidden sm:flex absolute ${pos} h-16 w-16 rounded-2xl bg-white shadow-card items-center justify-center text-2xl ${color}`}>
            <i className={`fa-solid ${icon}`}></i>
          </span>
        ))}
        <div aria-hidden className="cta-text whitespace-nowrap font-heading font-extrabold text-[13vw] leading-none text-white text-center select-none">
          savoir-faire ivoirien
        </div>
        <div className="max-w-3xl mx-auto px-4 text-center -mt-[6vw] relative space-y-6">
          <h2 className="split-title section-title">Vous êtes artisan&nbsp;?</h2>
          <p className="text-navy/60 text-lg">Créez votre profil gratuitement, recevez des demandes près de chez vous et faites connaître votre travail.</p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <MagneticButton to="/register" className="btn-primary !px-8 !py-4 text-base">
              Créer mon profil artisan <i className="fa-solid fa-arrow-right"></i>
            </MagneticButton>
            <MagneticButton to="/search" className="btn-outline !px-8 !py-4 text-base">
              Je cherche un artisan
            </MagneticButton>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;
