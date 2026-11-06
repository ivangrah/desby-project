import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Draggable } from 'gsap/Draggable';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, MotionPathPlugin);

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lenis = null;

// Défilement fluide Lenis, piloté par le ticker GSAP pour rester synchro avec ScrollTrigger
export function startSmoothScroll() {
  if (lenis || prefersReducedMotion()) return lenis;
  lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 3) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

function tick(time) {
  lenis?.raf(time * 1000);
}

export function stopSmoothScroll() {
  if (!lenis) return;
  gsap.ticker.remove(tick);
  lenis.destroy();
  lenis = null;
}

export function scrollToTarget(target) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: -80 });
  else el.scrollIntoView({ behavior: 'smooth' });
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true });
  else window.scrollTo({ top: 0 });
}

// Petite explosion d'icônes depuis un point de l'écran (clic sur un bouton…)
export function burst(x, y, icons = ['fa-wrench', 'fa-hammer', 'fa-bolt', 'fa-star', 'fa-paint-roller', 'fa-key']) {
  if (prefersReducedMotion()) return;
  const colors = ['#6B1D2F', '#1F7A4D', '#0B1A33', '#F2A33A'];
  for (let i = 0; i < 14; i++) {
    const el = document.createElement('i');
    el.className = `fa-solid ${icons[i % icons.length]}`;
    Object.assign(el.style, { position: 'fixed', left: `${x}px`, top: `${y}px`, zIndex: 9999, pointerEvents: 'none', color: colors[i % colors.length], fontSize: `${12 + Math.random() * 12}px` });
    document.body.appendChild(el);
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 90;
    gsap.timeline({ onComplete: () => el.remove() })
      .to(el, { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist - 30, rotate: gsap.utils.random(-360, 360), duration: 0.7, ease: 'power3.out' })
      .to(el, { y: '+=80', opacity: 0, duration: 0.5, ease: 'power1.in' }, '-=0.15');
  }
}

/* ── Révélation « butter-smooth » au scroll (.reveal) ──────────────────
   Objets d'enseignement repris à l'identique de la démo GSAP :
   l'élément glisse légèrement (opacity / y / scale) pendant qu'il monte
   de 85 % à 40 % de la hauteur de l'écran ; le scrub 1 suit le scroll
   dans les deux sens — inutile d'ajouter toggleActions (ignoré avec
   scrub). Idempotent : un élément déja attaché n'est pas retraité.
   Usage : className="reveal ..." sur tout élément des pages publiques. */
export function attachScrubReveal(scope = document) {
  if (prefersReducedMotion()) return 0;
  const items = gsap.utils.toArray('.reveal:not([data-scrub-reveal])', scope)
    .filter((el) => !el.closest('[data-scrub-reveal]'));
  items.forEach((el) => {
    el.dataset.scrubReveal = '1';
    gsap.fromTo(el,
      { opacity: 0, y: 80, scale: 0.95 },
      {
        opacity: 1, y: 0, scale: 1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 95%',
          end: 'top 20%',
          scrub: 1,
        },
      });
  });
  return items.length;
}

export { gsap, ScrollTrigger, SplitText, Draggable, MotionPathPlugin };
