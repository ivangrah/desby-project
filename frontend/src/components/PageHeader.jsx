import { useLayoutEffect, useRef } from 'react';
import { gsap, SplitText, prefersReducedMotion } from '../lib/motion';

// En-tête de page bordeaux : titre qui monte mot par mot, icônes qui rebondissent
export default function PageHeader({ eyebrow, title, subtitle, icons = ['fa-wrench', 'fa-hammer', 'fa-bolt'] }) {
  const root = useRef(null);
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const s = SplitText.create('.ph-title', { type: 'words', mask: 'words' });
      gsap.timeline({ defaults: { ease: 'power4.out' } })
        .from('.ph-eyebrow', { y: 16, opacity: 0, duration: 0.5 })
        .from(s.words, { yPercent: 110, stagger: 0.06, duration: 0.8 }, '-=0.2')
        .from('.ph-sub', { y: 16, opacity: 0, duration: 0.6 }, '-=0.5')
        .from('.ph-icon', { y: -120, rotate: () => gsap.utils.random(-90, 90), opacity: 0, stagger: 0.12, duration: 1, ease: 'bounce.out' }, 0.2);
      gsap.to('.ph-icon', { rotate: (i) => (i % 2 ? 10 : -10), y: (i) => (i % 2 ? 8 : -8), duration: 2, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1.4, stagger: 0.3 });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
      <div className="relative bg-bordeaux text-white rounded-[2rem] px-6 sm:px-12 py-12 sm:py-14 overflow-hidden">
        <div className="relative max-w-2xl space-y-3">
          {eyebrow && <span className="ph-eyebrow eyebrow !text-white/70">{eyebrow}</span>}
          <h1 className="ph-title font-heading text-4xl sm:text-5xl font-extrabold leading-tight">{title}</h1>
          {subtitle && <p className="ph-sub text-white/70 max-w-xl">{subtitle}</p>}
        </div>
        <div className="hidden md:flex absolute right-10 top-1/2 -translate-y-1/2 gap-4">
          {icons.map((ic, i) => (
            <span key={ic} className={`ph-icon h-16 w-16 rounded-2xl flex items-center justify-center text-2xl shadow-card ${
              i === 0 ? 'bg-white text-bordeaux' : i === 1 ? 'bg-vert-soft text-vert' : 'bg-navy text-white'
            }`}>
              <i className={`fa-solid ${ic}`}></i>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
