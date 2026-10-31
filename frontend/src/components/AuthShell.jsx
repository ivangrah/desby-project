import React, { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/logo.png';
import { gsap, prefersReducedMotion } from '../lib/motion';

// Mise en page partagée des écrans d'authentification : panneau visuel + formulaire
const AuthShell = ({ title, subtitle, children, aside, wide = false }) => {
  const root = useRef(null);

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.auth-panel', { xPercent: -8, opacity: 0, duration: 0.9 })
        .from('.auth-tile', { scale: 0, rotate: -30, opacity: 0, stagger: 0.06, duration: 0.6, ease: 'back.out(2)' }, '-=0.5')
        .from('.auth-quote > *', { y: 30, opacity: 0, stagger: 0.12, duration: 0.7 }, '-=0.4')
        .from('.auth-form > *', { y: 24, opacity: 0, stagger: 0.07, duration: 0.6 }, 0.2);
      gsap.to('.auth-tile', { y: (i) => (i % 2 ? 10 : -10), duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.2, delay: 1.2 });
    }, root);
    return () => ctx.revert();
  }, []);

  const tiles = ['fa-wrench', 'fa-bolt', 'fa-hammer', 'fa-paint-roller', 'fa-snowflake', 'fa-key', 'fa-seedling', 'fa-trowel-bricks'];

  return (
    <div ref={root} className="min-h-screen lg:h-screen grid lg:grid-cols-2 bg-vert-pale">
      <aside className="auth-panel hidden lg:flex relative bg-bordeaux text-white overflow-hidden flex-col justify-between p-12">

        <Link to="/" className="relative flex items-center gap-3">
          <img src={logo} alt="Desby" className="h-11 w-11 rounded-full object-cover ring-2 ring-white/10" />
          <span className="font-heading text-3xl font-extrabold">Desby<span className="text-sun">.</span></span>
        </Link>

        <div className="relative grid grid-cols-4 gap-4 max-w-sm">
          {tiles.map((t, i) => (
            <span key={t} className={`auth-tile aspect-square rounded-2xl flex items-center justify-center text-2xl ${
              i % 3 === 0 ? 'bg-white text-bordeaux' : i % 3 === 1 ? 'bg-white/10 border border-white/15' : 'bg-vert-soft text-vert'
            }`}>
              <i className={`fa-solid ${t}`}></i>
            </span>
          ))}
        </div>

        <div className="auth-quote relative space-y-4 max-w-md">
          {aside || (
            <>
              <h2 className="font-heading text-4xl font-bold leading-tight">Le savoir-faire ivoirien, à portée de main.</h2>
              <p className="text-white/60">Des artisans vérifiés, des avis réels, une réservation simple.</p>
            </>
          )}
        </div>
      </aside>

      <Link
        to="/"
        className="group fixed top-4 right-4 sm:top-6 sm:right-6 z-50 inline-flex items-center gap-2 pl-3 pr-4 py-2 rounded-full bg-white text-navy text-sm font-semibold shadow-card border border-navy/10 hover:bg-navy hover:text-white hover:-translate-y-0.5 transition-all duration-300"
      >
        <i className="fa-solid fa-arrow-left text-xs transition-transform duration-300 group-hover:-translate-x-1"></i>
        Retour à l'accueil
      </Link>

      <main className="flex items-center justify-center px-4 sm:px-8 py-12 lg:max-h-screen lg:overflow-y-auto">
        <div className={`auth-form w-full ${wide ? 'max-w-xl' : 'max-w-md'} space-y-8`}>
          <Link to="/" className="lg:hidden flex items-center gap-3">
            <img src={logo} alt="Desby" className="h-10 w-10 rounded-full object-cover" />
            <span className="font-heading text-2xl font-extrabold">Desby<span className="text-bordeaux">.</span></span>
          </Link>
          {title && (
            <div>
              <h1 className="font-heading text-4xl font-bold text-navy">{title}</h1>
              {subtitle && <p className="text-navy/55 mt-2">{subtitle}</p>}
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
};

export default AuthShell;
