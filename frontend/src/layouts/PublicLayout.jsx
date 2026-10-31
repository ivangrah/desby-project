import React, { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import CursorFollower from '../components/CursorFollower';
import logo from '../assets/logo.png';
import { startSmoothScroll, stopSmoothScroll, scrollToTarget, scrollToTop, ScrollTrigger } from '../lib/motion';

const dashboardPath = (role) => (role === 'admin' ? '/admin/dashboard' : role === 'artisan' ? '/artisan/dashboard' : '/dashboard');

const PublicLayout = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    startSmoothScroll();
    return () => stopSmoothScroll();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Changement de page : fermer le menu, remonter (ou aller à l'ancre), recalculer les ScrollTriggers
  useEffect(() => {
    setOpen(false);
    if (location.hash) setTimeout(() => scrollToTarget(location.hash), 150);
    else scrollToTop();
    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => clearTimeout(t);
  }, [location.pathname, location.hash]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLink = ({ isActive }) =>
    `nav-link text-sm font-semibold transition-colors duration-300 ${isActive ? 'text-bordeaux is-active' : 'text-navy/75 hover:text-navy'}`;

  return (
    <div className="flex flex-col min-h-screen bg-vert-pale">
      <CursorFollower />
      {/* En-tête flottant */}
      <header className="no-print fixed top-0 inset-x-0 z-50 px-3 sm:px-6 pt-3">
        <div
          className={`max-w-7xl mx-auto flex items-center justify-between h-16 px-4 sm:px-6 rounded-full transition-all duration-500 ${
            scrolled || open ? 'bg-white/85 backdrop-blur-xl shadow-card border border-navy/5' : 'bg-transparent'
          }`}
        >
          <Link to="/" className="flex items-center gap-2.5 group">
            <img src={logo} alt="Desby" className="h-9 w-9 rounded-full object-cover ring-2 ring-bordeaux/20 transition-transform duration-700 group-hover:rotate-[360deg]" />
            <span className="font-heading text-2xl font-extrabold tracking-tight text-navy">
              Desby<span className="text-bordeaux">.</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-8 whitespace-nowrap">
            <NavLink to="/search" className={navLink}>Trouver un artisan</NavLink>
            <NavLink to="/pricing" className={navLink}>Offres artisans</NavLink>
            <Link to="/#how-it-works" className="nav-link text-sm font-semibold text-navy/75 hover:text-navy transition-colors">Comment ça marche</Link>
            <NavLink to="/guide" className={navLink}>Aide</NavLink>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {isAuthenticated ? (
              <>
                <Link to={dashboardPath(user.role)} className="btn-dark !py-2 !px-4 text-sm">
                  <i className="fa-solid fa-table-columns text-xs"></i>
                  <span className="hidden sm:inline">Mon espace</span>
                </Link>
                <button onClick={handleLogout} className="hidden sm:inline-flex btn-ghost !py-2 !px-3 text-sm" title="Déconnexion">
                  <i className="fa-solid fa-right-from-bracket"></i>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="hidden sm:inline-flex btn-ghost !py-2 !px-4 text-sm">Connexion</Link>
                <Link to="/register" className="btn-primary !py-2 !px-5 text-sm">S'inscrire</Link>
              </>
            )}
            <button className="lg:hidden h-10 w-10 rounded-full hover:bg-vert-soft flex items-center justify-center" onClick={() => setOpen(!open)} aria-label="Menu">
              <i className={`fa-solid ${open ? 'fa-xmark' : 'fa-bars'}`}></i>
            </button>
          </div>
        </div>

        <AnimatePresence>
          {open && (
            <motion.nav
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              className="lg:hidden max-w-7xl mx-auto mt-2 bg-white rounded-2xl shadow-elevated p-3 flex flex-col"
            >
              {[
                ['/search', 'Trouver un artisan', 'fa-magnifying-glass'],
                ['/pricing', 'Offres artisans', 'fa-crown'],
                ['/#how-it-works', 'Comment ça marche', 'fa-circle-question'],
                ['/guide', "Guide d'utilisation", 'fa-book-open'],
                ...(isAuthenticated ? [] : [['/login', 'Connexion', 'fa-right-to-bracket']]),
              ].map(([to, label, icon]) => (
                <Link key={to} to={to} className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-vert-soft font-semibold">
                  <i className={`fa-solid ${icon} w-5 text-bordeaux`}></i> {label}
                </Link>
              ))}
              {isAuthenticated && (
                <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-red-50 text-red-600 font-semibold">
                  <i className="fa-solid fa-right-from-bracket w-5"></i> Déconnexion
                </button>
              )}
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main className={`flex-grow ${location.pathname === '/' ? '' : 'pt-24'}`} key={location.pathname}>
        <Outlet />
      </main>

      {/* Pied de page */}
      <footer className="no-print bg-bordeaux text-white relative overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-5">
              <div className="flex items-center gap-3">
                <img src={logo} alt="Desby" className="h-11 w-11 rounded-full object-cover ring-2 ring-white/10" />
                <span className="font-heading text-3xl font-extrabold">Desby<span className="text-sun">.</span></span>
              </div>
              <p className="text-sm text-white/65 max-w-sm leading-relaxed">
                La plateforme ivoirienne pour trouver, réserver et évaluer des artisans qualifiés, en toute confiance.
              </p>
              <div className="flex gap-2">
                {['fa-facebook-f', 'fa-instagram', 'fa-whatsapp', 'fa-tiktok'].map((i) => (
                  <span key={i} className="h-10 w-10 rounded-full bg-white/5 hover:bg-navy flex items-center justify-center transition-all duration-300 hover:-translate-y-1 cursor-pointer">
                    <i className={`fa-brands ${i} text-sm`}></i>
                  </span>
                ))}
              </div>
            </div>
            <div className="md:col-span-3">
              <h3 className="font-heading text-sm font-bold uppercase tracking-widest text-sun mb-4">Explorer</h3>
              <ul className="space-y-2.5 text-sm text-white/70">
                <li><Link to="/search" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Trouver un artisan</Link></li>
                <li><Link to="/pricing" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Offres artisans</Link></li>
                <li><Link to="/register" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Devenir partenaire</Link></li>
                <li><Link to="/guide" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Guide d'utilisation</Link></li>
              </ul>
            </div>
            <div className="md:col-span-4">
              <h3 className="font-heading text-sm font-bold uppercase tracking-widest text-sun mb-4">Contact</h3>
              <ul className="space-y-2.5 text-sm text-white/70">
                <li><i className="fa-solid fa-location-dot w-5 text-white/50"></i> Abidjan, Côte d'Ivoire</li>
              </ul>
            </div>
          </div>
          {/* Crédit du développeur */}
          <div className="mt-12 rounded-3xl bg-white/[.07] border border-white/10 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center gap-6">
            <div className="flex items-center gap-4 lg:flex-1 min-w-0">
              <span className="h-14 w-14 shrink-0 rounded-2xl bg-white text-bordeaux flex items-center justify-center text-2xl"><i className="fa-solid fa-code"></i></span>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-widest text-sun">Conçu et développé par</div>
                <div className="font-heading text-xl sm:text-2xl font-extrabold leading-tight">GRAH DESIRE JEAN IVAN</div>
                <div className="text-sm text-white/70">Développeur Fullstack Web &amp; Mobile</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a href="mailto:desirejeanivangrah@gmail.com" className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white hover:text-bordeaux text-sm font-semibold transition-colors break-all">
                <i className="fa-solid fa-envelope"></i>desirejeanivangrah@gmail.com
              </a>
              <a href="tel:+2250566289394" className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white hover:text-bordeaux text-sm font-semibold transition-colors">
                <i className="fa-solid fa-phone"></i>05 66 28 93 94
              </a>
              <a href="tel:+2250799925931" className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white hover:text-bordeaux text-sm font-semibold transition-colors">
                <i className="fa-solid fa-phone"></i>07 99 92 59 31
              </a>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-2 text-xs text-white/50">
            <span>&copy; {new Date().getFullYear()} Desby. Tous droits réservés.</span>
            <span>Développé par GRAH DESIRE JEAN IVAN · Abidjan</span>
          </div>
        </div>
        <div aria-hidden className="relative select-none flex justify-center font-heading font-extrabold text-[22vw] leading-[.75] text-white/10 -mb-[3vw]">
          {'desby'.split('').map((l, i) => (
            <span key={i} className="inline-block transition-all duration-500 ease-[cubic-bezier(.34,1.56,.64,1)] hover:-translate-y-[4vw] hover:text-white/30 hover:-rotate-6">{l}</span>
          ))}
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
