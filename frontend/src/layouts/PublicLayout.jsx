import React, { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo.png';
import { startSmoothScroll, stopSmoothScroll, scrollToTarget, scrollToTop, ScrollTrigger, attachScrubReveal, prefersReducedMotion } from '../lib/motion';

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
    // Purge des triggers .reveal orphelins : éléments de l'ancienne page démontés
    ScrollTrigger.getAll()
      .filter((st) => st.trigger?.classList?.contains('reveal') && !document.body.contains(st.trigger))
      .forEach((st) => st.kill());
    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => clearTimeout(t);
  }, [location.pathname, location.hash]);

  // Révélations `.reveal` au scroll : scan initial + rescan différé
  // (pages chargées en différé) + scan sur mutation (contenu dynamique)
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    attachScrubReveal();
    const t = setTimeout(() => attachScrubReveal(), 600);
    let throttle = null;
    const mo = new MutationObserver(() => {
      if (throttle) clearTimeout(throttle);
      throttle = setTimeout(() => attachScrubReveal(), 250);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      clearTimeout(t);
      if (throttle) clearTimeout(throttle);
      mo.disconnect();
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLink = ({ isActive }) =>
    `nav-link text-sm font-semibold transition-colors duration-300 ${isActive ? 'text-bordeaux is-active' : 'text-navy/75 hover:text-navy'}`;

  return (
    <div className="flex flex-col min-h-screen bg-transparent">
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
            <NavLink to="/search" className={navLink}>Trouver un technicien</NavLink>
            <NavLink to="/pricing" className={navLink}>Offres techniciens</NavLink>
            <NavLink to="/fil" className={navLink}>Fil des pros</NavLink>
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
            <button className="lg:hidden h-10 w-10 rounded-full hover:bg-bordeaux-soft flex items-center justify-center" onClick={() => setOpen(!open)} aria-label="Menu">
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
                ['/search', 'Trouver un technicien', 'fa-magnifying-glass'],
                ['/pricing', 'Offres techniciens', 'fa-crown'],
                ['/#how-it-works', 'Comment ça marche', 'fa-circle-question'],
                ['/guide', "Guide d'utilisation", 'fa-book-open'],
                ...(isAuthenticated ? [] : [['/login', 'Connexion', 'fa-right-to-bracket']]),
              ].map(([to, label, icon]) => (
                <Link key={to} to={to} className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-bordeaux-soft font-semibold">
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
      <footer className="no-print brand-surface-bordeaux bg-bordeaux text-white relative overflow-hidden">
        {/* Halo décoratif */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-[360px] w-[360px] rounded-full bg-sun/[0.06] blur-[100px]" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-[420px] w-[420px] rounded-full bg-white/[0.04] blur-[120px]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Bandeau supérieur : marque + newsletter */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 py-14 border-b border-white/10">
            <div className="lg:col-span-5 space-y-5">
              <div className="flex items-center gap-3">
                <img src={logo} alt="Desby" className="h-11 w-11 rounded-full object-cover ring-2 ring-white/15" />
                <span className="font-heading text-3xl font-extrabold leading-none">Desby<span className="text-sun">.</span></span>
              </div>
              <p className="text-sm text-white/70 max-w-md leading-relaxed">
                La plateforme ivoirienne pour trouver, réserver et évaluer des techniciens qualifiés — en toute confiance, avec paiement sécurisé par escrow.
              </p>
              <div className="flex gap-2">
                {[
                  ['fa-facebook-f', 'Facebook'],
                  ['fa-instagram', 'Instagram'],
                  ['fa-whatsapp', 'WhatsApp'],
                  ['fa-tiktok', 'TikTok'],
                  ['fa-linkedin-in', 'LinkedIn'],
                ].map(([icon, label]) => (
                  <a key={icon} href="#" aria-label={label} className="h-10 w-10 rounded-full bg-white/5 hover:bg-sun hover:text-bordeaux flex items-center justify-center transition-all duration-300 hover:-translate-y-1">
                    <i className={`fa-brands ${icon} text-sm`}></i>
                  </a>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="reveal rounded-3xl bg-white/[0.06] border border-white/10 p-6 sm:p-7">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-widest text-sun mb-1">Newsletter</div>
                    <div className="font-heading text-lg font-bold leading-tight">Restez informé des nouveautés Desby</div>
                    <p className="text-sm text-white/60 mt-1">Conseils, offres et lancements de fonctionnalités — sans spam.</p>
                  </div>
                  <form className="flex flex-col sm:flex-row gap-2 sm:w-[360px] shrink-0" onSubmit={(e) => e.preventDefault()}>
                    <input
                      type="email"
                      placeholder="votre@email.ci"
                      className="flex-1 min-w-0 px-4 py-3 rounded-full bg-white/10 border border-white/15 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-sun/60"
                    />
                    <button type="submit" className="px-5 py-3 rounded-full bg-sun text-bordeaux font-semibold text-sm hover:bg-white transition-colors duration-200 shrink-0">
                      S'abonner
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>

          {/* Grille de liens */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-12">
            <div>
              <h3 className="font-heading text-xs font-bold uppercase tracking-widest text-sun mb-4">Explorer</h3>
              <ul className="space-y-2.5 text-sm text-white/70">
                <li><Link to="/search" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Trouver un technicien</Link></li>
                <li><Link to="/pricing" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Offres techniciens</Link></li>
                <li><Link to="/register" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Devenir partenaire</Link></li>
                <li><Link to="/guide" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Guide d'utilisation</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-heading text-xs font-bold uppercase tracking-widest text-sun mb-4">Techniciens</h3>
              <ul className="space-y-2.5 text-sm text-white/70">
                <li><Link to="/register" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Créer mon profil</Link></li>
                <li><Link to="/pricing" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Abonnements</Link></li>
                <li><Link to="/#how-it-works" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Comment ça marche</Link></li>
                <li><Link to="/guide" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Aide & support</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-heading text-xs font-bold uppercase tracking-widest text-sun mb-4">Contact</h3>
              <ul className="space-y-2.5 text-sm text-white/70">
                <li className="flex items-start gap-2"><i className="fa-solid fa-location-dot w-4 mt-0.5 text-white/50"></i> Abidjan, Côte d'Ivoire</li>
                <li className="flex items-start gap-2"><i className="fa-solid fa-envelope w-4 mt-0.5 text-white/50"></i> contact@desby.ci</li>
                <li className="flex items-start gap-2"><i className="fa-solid fa-phone w-4 mt-0.5 text-white/50"></i> +225 07 00 00 00 00</li>
                <li className="flex items-start gap-2"><i className="fa-solid fa-clock w-4 mt-0.5 text-white/50"></i> Lun–Sam, 8h–18h</li>
              </ul>
            </div>
            <div>
              <h3 className="font-heading text-xs font-bold uppercase tracking-widest text-sun mb-4">Légal</h3>
              <ul className="space-y-2.5 text-sm text-white/70">
                <li><Link to="/terms" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Conditions d'utilisation</Link></li>
                <li><Link to="/privacy" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Politique de confidentialité</Link></li>
                <li><Link to="/legal" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Mentions légales</Link></li>
                <li><Link to="/cookies" className="hover:text-white hover:translate-x-1 inline-block transition-all duration-300">Cookies</Link></li>
              </ul>
            </div>
          </div>

          {/* Crédit du développeur */}
          <div className="py-8 border-t border-white/10">
            <div className="reveal rounded-3xl bg-white/[.07] border border-white/10 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center gap-6">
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
          </div>

          {/* Barre inférieure */}
          <div className="py-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-white/50">
            <span>&copy; {new Date().getFullYear()} Desby. Tous droits réservés.</span>
            <span className="flex items-center gap-4">
              <a href="#" className="hover:text-white transition-colors">Confidentialité</a>
              <a href="#" className="hover:text-white transition-colors">CGU</a>
              <Link to="/cookies" className="hover:text-white transition-colors">Cookies</Link>
            </span>
            <span>Développé par GRAH DESIRE JEAN IVAN · Abidjan</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
