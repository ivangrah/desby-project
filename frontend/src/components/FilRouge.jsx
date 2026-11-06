import React, { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '../lib/motion';

// ─────────────────────────────────────────────────────────────────────────────
// Fil rouge : un petit badge d'artisan qui suit un chemin subtil le long de la
// page, strictement synchronisé au scroll (scrub). La ligne est en pointillés
// très discrets et passe derrière le contenu (z-index bas, pointer-events none).
// ─────────────────────────────────────────────────────────────────────────────
export default function FilRouge() {
  const containerRef = useRef(null);
  const pathRef = useRef(null);
  const vehicleRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const container = containerRef.current;
    const path = pathRef.current;
    const vehicle = vehicleRef.current;
    if (!container || !path || !vehicle) return;

    const ctx = gsap.context(() => {
      gsap.set(vehicle, { xPercent: -50, yPercent: -50 });

      gsap.to(vehicle, {
        motionPath: {
          path,
          align: path,
          alignOrigin: [0.5, 0.5],
          autoRotate: true,
        },
        ease: 'none',
        scrollTrigger: {
          trigger: container,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
    }, container);

    // Le chemin dépend de la hauteur réelle de la page (contenu chargé en async).
    // On rafraîchit donc ScrollTrigger à chaque changement de taille.
    const ro = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => ScrollTrigger.refresh())
      : null;
    ro?.observe(container);

    let resizeTimer = null;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 200);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(resizeTimer);
      ro?.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fil-rouge absolute inset-0 pointer-events-none z-[5] overflow-hidden hidden xl:block"
      aria-hidden="true"
    >
      {/* Chemin subtil en pointillés (SVG responsive, étiré sur toute la page) */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 100 1000"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          ref={pathRef}
          d="M 4 20 C 4.8 140, 3.2 220, 4 340 S 4.8 560, 4 680 S 3.2 860, 4 980"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeDasharray="3 8"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="text-[#F2A33A]/50"
        />
      </svg>

      {/* Badge d'artisan — remplacez le SVG ci-dessous par votre icône de van,
          de personnage ou votre animation Lottie. Le badge suit les courbes du
          chemin et s'oriente automatiquement (autoRotate). */}
      <div
        ref={vehicleRef}
        className="fil-rouge-vehicle absolute top-0 left-0 flex h-9 w-9 items-center justify-center rounded-full border border-navy/10 bg-white text-bordeaux shadow-[0_2px_10px_rgba(15,23,42,0.08)]"
      >
        {/* PLACEHOLDER : collez ici votre SVG de van / personnage stylisé */}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.7-.7-.7-2.7 2.7-2.9Z" />
        </svg>
      </div>
    </div>
  );
}
