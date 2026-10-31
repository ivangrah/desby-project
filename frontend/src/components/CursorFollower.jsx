import { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '../lib/motion';

// Curseur personnalisé : un point bleu nuit + un anneau qui le suit avec du retard et grossit sur les liens
export default function CursorFollower() {
  const dot = useRef(null);
  const ring = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion() || !window.matchMedia('(pointer: fine)').matches) return;
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.08 });
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.45, ease: 'power3.out' });
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.45, ease: 'power3.out' });
    let shown = false;
    const move = (e) => {
      if (!shown) {
        gsap.set([dot.current, ring.current], { x: e.clientX, y: e.clientY, opacity: 1 });
        shown = true;
      }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    };
    const over = (e) => {
      const hot = e.target.closest('a, button, select, input, [data-cursor]');
      gsap.to(ring.current, { scale: hot ? 1.9 : 1, backgroundColor: hot ? 'rgba(107,29,47,.12)' : 'rgba(107,29,47,0)', duration: 0.3 });
    };
    const down = () => gsap.to(ring.current, { scale: 0.7, duration: 0.15, yoyo: true, repeat: 1 });
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseover', over);
    window.addEventListener('mousedown', down);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseover', over);
      window.removeEventListener('mousedown', down);
    };
  }, []);

  return (
    <>
      <div ref={ring} className="fixed top-0 left-0 z-[100] h-9 w-9 -ml-[18px] -mt-[18px] rounded-full border-2 border-bordeaux pointer-events-none opacity-0" />
      <div ref={dot} className="fixed top-0 left-0 z-[100] h-2 w-2 -ml-1 -mt-1 rounded-full bg-navy pointer-events-none opacity-0" />
    </>
  );
}
