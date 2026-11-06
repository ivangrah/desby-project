import React, { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, prefersReducedMotion } from '../lib/motion';
import logo from '../assets/logo.png';

// Gabarit commun des pages d'erreur : grand code animé, message clair, actions utiles
export default function ErrorScreen({ code, icon, title, message, actions, children, tone = 'bordeaux' }) {
  const root = useRef(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      const digits = gsap.utils.toArray('.err-digit');
      gsap.timeline({ defaults: { ease: 'back.out(1.8)' } })
        .from(digits, { y: -240, rotate: () => gsap.utils.random(-40, 40), opacity: 0, duration: 0.9, stagger: 0.12, ease: 'bounce.out' })
        .from('.err-icon', { scale: 0, rotate: -120, duration: 0.7 }, '-=0.3')
        .from('.err-copy > *', { y: 24, opacity: 0, stagger: 0.1, duration: 0.6, ease: 'power3.out' }, '-=0.4');
      gsap.to('.err-icon', { rotate: 12, y: -6, duration: 1.4, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1.2 });
      // Les chiffres réagissent au survol
      digits.forEach((d) => d.addEventListener('mouseenter', () => gsap.fromTo(d, { y: 0 }, { y: -18, duration: 0.2, yoyo: true, repeat: 1, ease: 'power2.out' })));
    }, root);
    return () => ctx.revert();
  }, []);

  const text = tone === 'navy' ? 'text-navy' : 'text-bordeaux';

  return (
    <div ref={root} className="min-h-screen flex flex-col items-center justify-center px-4 py-16 bg-transparent text-center relative overflow-hidden">
      <Link to="/" className="absolute top-6 left-6 flex items-center gap-2.5">
        <img src={logo} alt="Desby" className="h-9 w-9 rounded-full object-cover ring-2 ring-white" />
        <span className="font-heading text-xl font-extrabold">Desby<span className="text-bordeaux">.</span></span>
      </Link>

      <div className="flex items-center gap-2 sm:gap-4 select-none" aria-hidden>
        {String(code).split('').map((d, i) => (
          <span key={i} className={`err-digit font-heading font-extrabold text-[28vw] sm:text-[11rem] leading-none ${text} cursor-default`}>{d}</span>
        ))}
        {icon && (
          <span className="err-icon h-20 w-20 sm:h-28 sm:w-28 rounded-3xl bg-navy text-white flex items-center justify-center text-3xl sm:text-5xl shadow-elevated -ml-2">
            <i className={`fa-solid ${icon}`}></i>
          </span>
        )}
      </div>

      <div className="err-copy max-w-lg space-y-4 mt-4">
        <h1 className="font-heading text-3xl sm:text-4xl font-bold">{title}</h1>
        <p className="text-navy/65 leading-relaxed">{message}</p>
        {children}
        <div className="flex flex-wrap justify-center gap-3 pt-3">{actions}</div>
      </div>
    </div>
  );
}
