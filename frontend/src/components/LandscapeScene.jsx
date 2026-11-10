import { useLayoutEffect, useRef } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/motion';
import OffersPromo from './OffersPromo';

// ─────────────────────────────────────────────────────────────────────────────
// Panorama parallaxe « isladjan » adapté à la marque Desby :
// collines bordeaux par couches, soleil qui traverse le dégradé au scroll,
// nuages qui dérivent et un oiseau qui traverse le tableau.
// Déclenché en scrub : le paysage suit le défilement.
// ─────────────────────────────────────────────────────────────────────────────

// Monts du fond → devant : du crème rosé au bordeaux le plus sombre
const HILLS = [
  { id: 'h1', fill: 'url(#ls-grad1)', d: 'M0,320 C160,296 300,332 470,312 C640,294 780,336 950,318 C1120,300 1300,326 1440,304 L1440,500 L0,500 Z' },
  { id: 'h2', fill: 'url(#ls-grad2)', d: 'M0,352 C140,338 260,368 420,352 C600,334 760,376 940,356 C1120,338 1320,372 1440,350 L1440,500 L0,500 Z' },
  { id: 'h3', fill: 'url(#ls-grad3)', d: 'M0,386 C180,368 320,398 500,382 C680,366 820,410 1000,392 C1180,374 1330,404 1440,388 L1440,500 L0,500 Z' },
  { id: 'h4', fill: 'url(#ls-grad4)', d: 'M0,418 C160,404 300,436 470,420 C640,404 800,442 980,424 C1160,406 1330,436 1440,420 L1440,500 L0,500 Z' },
  { id: 'h5', fill: 'url(#ls-grad5)', d: 'M0,446 C180,436 340,462 520,448 C700,434 860,468 1040,452 C1220,438 1360,462 1440,450 L1440,500 L0,500 Z' },
  { id: 'h6', fill: 'url(#ls-grad6)', d: 'M0,476 C240,466 420,486 640,476 C860,466 1080,488 1290,478 C1380,474 1420,478 1440,476 L1440,500 L0,500 Z' },
];

const CLOUDS = [
  { id: 'c1', d: 'M80,100 a25,25 0 0 1 40,-20 a30,30 0 0 1 55,-5 a25,25 0 0 1 35,25 z', tx: 130, ty: 120, s: 1 },
  { id: 'c2', d: 'M80,100 a25,25 0 0 1 40,-20 a30,30 0 0 1 55,-5 a25,25 0 0 1 35,25 z', tx: 560, ty: 80, s: 0.72 },
  { id: 'c3', d: 'M80,100 a25,25 0 0 1 40,-20 a30,30 0 0 1 55,-5 a25,25 0 0 1 35,25 z', tx: 980, ty: 150, s: 0.95 },
];

export default function LandscapeScene() {
  const root = useRef(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    // Erreur piège context : un élément ne se trouve pas lui-même via querySelector,
    // donc on passe la racine DIRECTEMENT comme trigger (sinon start/end faux).
    const el = root.current;
    const ctx = gsap.context(() => {
      const speed = 22; // px de déplacement par « vitesse » de couche

      /* ── Collines : chaque couche translate plus vite que celle derrière ── */
      const scene = gsap.timeline();
      ScrollTrigger.create({
        animation: scene,
        trigger: el,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 2,
      });
      scene.to('#ls-h6', { y: 6.2 * speed, ease: 'power1.in' }, 0);
      scene.to('#ls-h5', { y: 4.6 * speed, x: 1.2 * speed, ease: 'power1.in' }, 0);
      scene.to('#ls-h4', { y: 3.6 * speed, x: -1.6 * speed, ease: 'power1.in' }, 0);
      scene.to('#ls-h3', { y: 2.6 * speed, x: 1.4 * speed, ease: 'power1.in' }, 0);
      scene.to('#ls-h2', { y: 1.7 * speed, x: -1 * speed, ease: 'power1.in' }, 0);
      scene.to('#ls-h1', { y: 1.1 * speed, x: 0.5 * speed, ease: 'power1.in' }, 0);

      /* ── Soleil : le centre du dégradé descend comme dans la démo ── */
      const sun = gsap.timeline();
      ScrollTrigger.create({
        animation: sun,
        trigger: el,
        start: 'top bottom',
        end: 'center bottom',
        scrub: 2,
      });
      // Les cercles portent les attributs (cy/r), pas le groupe
      sun.fromTo('#ls-sun-core', { attr: { cy: 40, r: 30, opacity: 0.45 } }, { attr: { cy: 308, r: 52, opacity: 1 }, ease: 'none' }, 0);
      sun.fromTo('#ls-sun-halo', { attr: { cy: 40, opacity: 0.12 } }, { attr: { cy: 308, opacity: 0.22 }, ease: 'none' }, 0);

      /* ── Nuages : dérive latérale pendant le passage ── */
      const clouds = gsap.timeline();
      ScrollTrigger.create({
        animation: clouds,
        trigger: el,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1,
      });
      clouds.to('#ls-c1', { x: 220 }, 0);
      clouds.to('#ls-c2', { x: -160, y: 24 }, 0);
      clouds.to('#ls-c3', { x: -260 }, 0);

      /* ── Oiseau : survole le tableau, clappe des ailes en arrivant ── */
      gsap.fromTo('#ls-bird',
        { x: -160, y: 210, opacity: 1 },
        {
          x: 1500, y: 60, ease: 'power1.inOut',
          scrollTrigger: { trigger: el, start: 'top 70%', end: 'bottom 40%', scrub: 3 },
        });
      gsap.to('#ls-bird', {
        scaleY: 0.55, yoyo: true, repeat: 5, duration: 0.35, ease: 'sine.inOut',
        transformOrigin: '50% 50%',
        scrollTrigger: { trigger: el, start: 'top 60%', end: 'bottom 30%', scrub: 1 },
      });

      ScrollTrigger.refresh();
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="landscape-scene relative overflow-hidden" aria-label="Paysage Desby — panorama parallaxe">
      <svg viewBox="0 0 1440 500" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          {/* Fond : coucher de soleil crème → bordeaux dont le centre suit le scroll */}
          <radialGradient id="ls-bg" cx="720" cy="40" r="620" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#FFDDA6" />
            <stop offset="0.28" stopColor="#F9BD93" />
            <stop offset="0.55" stopColor="#D9797C" />
            <stop offset="0.8" stopColor="#8E3150" />
            <stop offset="1" stopColor="#521327" />
          </radialGradient>
          {/* Couleurs des collines, de loin (clair) vers près (sombre) */}
          <linearGradient id="ls-grad1" x1="0" y1="304" x2="1440" y2="304" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#F6CDBB" /><stop offset="1" stopColor="#EFAE9B" />
          </linearGradient>
          <linearGradient id="ls-grad2" x1="0" y1="352" x2="1440" y2="352" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#EEA195" /><stop offset="1" stopColor="#D4777B" />
          </linearGradient>
          <linearGradient id="ls-grad3" x1="0" y1="388" x2="0" y2="500" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#E68884" /><stop offset="1" stopColor="#AB4E64" />
          </linearGradient>
          <linearGradient id="ls-grad4" x1="0" y1="420" x2="0" y2="500" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#B24A60" /><stop offset="1" stopColor="#7E2339" />
          </linearGradient>
          <linearGradient id="ls-grad5" x1="0" y1="448" x2="0" y2="500" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#7C2139" /><stop offset="1" stopColor="#59172C" />
          </linearGradient>
          <linearGradient id="ls-grad6" x1="0" y1="476" x2="0" y2="500" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#5E1529" /><stop offset="1" stopColor="#3F101F" />
          </linearGradient>
        </defs>

        <rect id="ls-bgr" width="1440" height="500" fill="url(#ls-bg)" />

        {/* Soleil crème qui glisse vers la ligne de collines */}
        <circle id="ls-sun-halo" cx="720" cy="40" r="74" fill="#F7C64E" opacity="0.18" />
        <circle id="ls-sun-core" cx="720" cy="40" r="34" fill="#F7C64E" opacity="0.95" />

        <g id="ls-clouds" fill="rgba(255, 246, 238, 0.85)">
          {CLOUDS.map((c) => (
            <path key={c.id} id={`ls-${c.id}`} transform={`translate(${c.tx} ${c.ty}) scale(${c.s})`} d={c.d} />
          ))}
        </g>

        <g id="ls-bird" opacity="0.75">
          <path d="M-30,0 C-18,-14 -6,-14 0,-2 C6,-14 18,-14 30,0" fill="none" stroke="#3F101F" strokeWidth="6" strokeLinecap="round" />
        </g>

        {/* Collines, de la plus lointaine à la plus proche */}
        {HILLS.map((h) => <path key={h.id} id={`ls-${h.id}`} d={h.d} fill={h.fill} />)}
      </svg>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 z-10 bg-[linear-gradient(180deg,#6b1d2f,transparent)]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 z-10 bg-[linear-gradient(180deg,transparent,#3F101F)]" aria-hidden="true" />

      <OffersPromo />
    </section>
  );
}
