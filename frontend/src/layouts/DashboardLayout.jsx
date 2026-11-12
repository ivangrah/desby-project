import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo.png';
import NotificationBell from '../components/NotificationBell';
import { DEFAULT_AVATAR } from '../constants/avatar';

// Structure inspirée des maquettes « app fintech » : rail vertical d'icônes + barre haute avec recherche « ⌘K ».
// Palette Desby inchangée (bordeaux / vert / soleil / crème).

const LINKS = {
  client: [
    { name: 'Accueil', path: '/dashboard', icon: 'fa-house', short: 'Accueil' },
    { name: 'Réservations', path: '/dashboard/bookings', icon: 'fa-calendar-days', short: 'Rés.' },
    { name: 'Devis', path: '/dashboard/demandes', icon: 'fa-file-signature', short: 'Devis' },
    { name: 'Messagerie', path: '/dashboard/messages', icon: 'fa-comments', short: 'Messages', badge: 'messages' },
    { name: 'Contacts', path: '/dashboard/contacts', icon: 'fa-address-book', short: 'Contacts' },
    { name: 'Favoris', path: '/dashboard/favorites', icon: 'fa-heart', short: 'Favoris' },
    { name: 'Tutoriels', path: '/dashboard/tutorials', icon: 'fa-graduation-cap', short: 'Tutos' },
    { name: 'Abonnement', path: '/dashboard/subscription', icon: 'fa-crown', short: 'Abo', accent: true },
    { name: 'Profil', path: '/dashboard/profile', icon: 'fa-user', short: 'Profil' },
    { name: 'Guide', path: '/dashboard/guide', icon: 'fa-book-open', short: 'Guide' },
  ],
  artisan: [
    { name: 'Accueil', path: '/artisan/dashboard', icon: 'fa-house', short: 'Accueil' },
    { name: 'Demandes', path: '/artisan/dashboard/bookings', icon: 'fa-envelope-open-text', short: 'Demandes' },
    { name: 'Devis', path: '/artisan/dashboard/demandes', icon: 'fa-file-signature', short: 'Devis' },
    { name: 'Messagerie', path: '/artisan/dashboard/messages', icon: 'fa-comments', short: 'Messages', badge: 'messages' },
    { name: 'Contacts', path: '/artisan/dashboard/contacts', icon: 'fa-address-book', short: 'Contacts' },
    { name: 'Portfolio', path: '/artisan/dashboard/portfolio', icon: 'fa-images', short: 'Portfolio' },
    { name: 'Tutoriels', path: '/artisan/dashboard/tutorials', icon: 'fa-graduation-cap', short: 'Tutos' },
    { name: 'Disponibilités', path: '/artisan/dashboard/availability', icon: 'fa-clock', short: 'Dispos' },
    { name: 'Statistiques', path: '/artisan/dashboard/stats', icon: 'fa-chart-line', short: 'Stats' },
    { name: 'Avis', path: '/artisan/dashboard/reviews', icon: 'fa-star', short: 'Avis' },
    { name: 'Forum', path: '/artisan/dashboard/forum', icon: 'fa-comments', short: 'Forum' },
    { name: 'Abonnement', path: '/artisan/dashboard/subscription', icon: 'fa-crown', short: 'Abo', accent: true },
    { name: 'Profil', path: '/artisan/dashboard/profile', icon: 'fa-user', short: 'Profil' },
    { name: 'Guide', path: '/artisan/dashboard/guide', icon: 'fa-book-open', short: 'Guide' },
  ],
  admin: [
    { group: 'Pilotage' },
    { name: 'Vue d\'ensemble', path: '/admin/dashboard', icon: 'fa-gauge', short: 'Aperçu' },
    { name: 'En attente', path: '/admin/dashboard/pending', icon: 'fa-user-check', short: 'Attente' },
    { name: 'Utilisateurs', path: '/admin/dashboard/users', icon: 'fa-users', short: 'Comptes' },
    { name: 'Réservations', path: '/admin/dashboard/bookings', icon: 'fa-calendar-check', short: 'Rés.' },
    { name: 'Litiges', path: '/admin/dashboard/litiges', icon: 'fa-shield-halved', short: 'Litiges' },
    { group: 'Contenu' },
    { name: 'Métiers', path: '/admin/dashboard/categories', icon: 'fa-toolbox', short: 'Métiers' },
    { name: 'Avis', path: '/admin/dashboard/reviews', icon: 'fa-star', short: 'Avis' },
    { name: 'Forum', path: '/admin/dashboard/forum', icon: 'fa-comments', short: 'Forum' },
    { group: 'Commerce' },
    { name: 'Offres', path: '/admin/dashboard/plans', icon: 'fa-crown', short: 'Offres' },
    { name: 'Facturation', path: '/admin/dashboard/billing', icon: 'fa-file-invoice-dollar', short: 'Fact.' },
    { group: 'Plateforme' },
    { name: 'Messages', path: '/admin/dashboard/announcements', icon: 'fa-bullhorn', short: 'Annonces' },
    { name: 'Système', path: '/admin/dashboard/system', icon: 'fa-power-off', short: 'Système' },
    { name: 'Guide', path: '/admin/dashboard/guide', icon: 'fa-book-open', short: 'Guide' },
  ],
};

const pageTitle = (pathname) => {
  const last = pathname.split('/').filter(Boolean).pop();
  return {
    bookings: 'Réservations',
    litiges: 'Litiges & garantie',
    demandes: 'Demandes de devis',
    messages: 'Messagerie',
    favorites: 'Mes Favoris',
    contacts: 'Mes Contacts',
    portfolio: 'Mon Portfolio',
    tutorials: 'Tutoriels',
    availability: 'Mes Disponibilités',
    stats: 'Statistiques',
    reviews: 'Avis',
    forum: 'Forum & modération',
    categories: 'Métiers',
    plans: "Offres d'abonnement",
    billing: 'Facturation',
    announcements: 'Messages & annonces',
    system: 'Système & audit',
    guide: "Guide d'utilisation",
    profile: 'Mon Profil',
    pending: 'Techniciens en attente',
    users: 'Gestion des Utilisateurs',
    subscription: 'Mon Abonnement',
  }[last] || 'Tableau de bord';
};

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [counts, setCounts] = useState({ messages: 0 });
  const [query, setQuery] = useState('');
  const searchRef = useRef(null);

  useEffect(() => setMenuOpen(false), [location.pathname]);

  // ⌘K / Ctrl+K : focus sur la recherche
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const submitSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const links = LINKS[user.role] || LINKS.client;
  const roleLabel = user.role === 'admin' ? 'Admin' : user.role === 'artisan' ? 'Technicien' : 'Client';
  const profilePath = user.role === 'admin' ? '/admin/dashboard' : user.role === 'artisan' ? '/artisan/dashboard/profile' : '/dashboard/profile';

  return (
    <div className="flex h-screen brand-surface-strong dashboard-soft overflow-hidden">
      {menuOpen && <div className="fixed inset-0 bg-navy/50 backdrop-blur-sm z-30 lg:hidden animate-fade-in" onClick={() => setMenuOpen(false)} />}

      {/* ===== Rail latéral (desktop) — icônes + micro-libellés, palette Desby ===== */}
      <aside className="no-print rail-bordeaux fixed lg:static inset-y-0 left-0 z-40 hidden lg:flex w-[88px] xl:w-[96px] border-r border-black/20 flex-col items-center py-5 gap-1.5 shadow-[8px_0_34px_-18px_rgba(78,21,34,.55)]">
        <Link to="/" title="Desby — accueil" aria-label="Desby — accueil" className="mb-3">
          <img src={logo} alt="Desby" className="h-12 w-12 rounded-2xl object-cover ring-2 ring-sun/50 shadow-glow transition-transform duration-700 hover:rotate-[8deg]" />
        </Link>

        <nav className="flex-grow w-full px-2.5 space-y-1.5 overflow-y-auto overflow-x-hidden">
          {links.map((link) => {
            if (link.group) return <div key={link.group} aria-hidden="true" className="mx-3 my-2 border-t border-white/15" />;
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                aria-label={link.name}
                title={link.name}
                className={`group relative flex flex-col items-center justify-center gap-1 py-2 rounded-2xl transition-all duration-300 ${
                  isActive ? 'bg-white text-bordeaux shadow-glow' : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
              >
                <i className={`fa-solid ${link.icon} text-[17px] ${isActive ? 'icon-bob' : ''} ${link.accent && !isActive ? 'text-sun' : ''}`}></i>
                <span className={`text-[9px] font-bold leading-none tracking-wide ${isActive ? 'text-bordeaux' : ''}`}>{link.short || link.name}</span>
                {link.badge && counts[link.badge] > 0 && (
                  <span className="absolute top-1 right-2 h-4 min-w-[16px] px-1 rounded-full bg-sun text-navy text-[9px] font-extrabold flex items-center justify-center dot-pulse">{counts[link.badge]}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <button onClick={handleLogout} title="Déconnexion" aria-label="Déconnexion"
          className="h-12 w-12 rounded-2xl text-white/50 hover:text-white hover:bg-[#c0392b] flex items-center justify-center transition-colors">
          <i className="fa-solid fa-right-from-bracket text-lg"></i>
        </button>
      </aside>

      {/* ===== Menu coulissant (mobile) ===== */}
      <aside className={`no-print brand-surface-bordeaux fixed lg:hidden inset-y-0 left-0 w-64 max-w-[80vw] bg-bordeaux text-white flex flex-col z-40 overflow-hidden transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="relative h-20 flex items-center px-6">
          <Link to="/" className="flex items-center gap-3">
            <img src={logo} alt="Desby" className="h-10 w-10 rounded-full object-cover ring-2 ring-white/10" />
            <span className="font-heading text-2xl font-extrabold">Desby<span className="text-sun">.</span></span>
          </Link>
        </div>
        <div className="relative mx-4 mb-4 p-4 rounded-2xl bg-white/[.06] border border-white/10 flex items-center gap-3">
          <img src={user.avatar || DEFAULT_AVATAR} alt="" className="h-11 w-11 rounded-xl object-cover" />
          <div className="min-w-0">
            <div className="font-semibold text-sm truncate">{user.first_name} {user.last_name}</div>
            <div className="text-[11px] uppercase tracking-widest text-sun font-bold">Espace {roleLabel}</div>
          </div>
        </div>
        <nav className="relative flex-grow px-4 space-y-1 overflow-y-auto stagger">
          {links.map((link) => {
            if (link.group) return <div key={link.group} className="text-[11px] font-bold uppercase tracking-[.18em] text-white/40 px-4 pt-4 pb-1">{link.group}</div>;
            const isActive = location.pathname === link.path;
            return (
              <Link key={link.path} to={link.path}
                className={`group relative flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm transition-all duration-300 ${isActive ? 'bg-white text-navy shadow-card' : 'text-white/75 hover:text-white hover:bg-white/10'}`}>
                <span className={`h-8 w-8 rounded-lg flex items-center justify-center ${isActive ? 'bg-bordeaux text-white' : 'bg-white/10'}`}>
                  <i className={`fa-solid ${link.icon} text-xs ${link.accent && !isActive ? 'text-sun' : ''}`}></i>
                </span>
                <span>{link.name}</span>
                {link.badge && counts[link.badge] > 0 && <span className="ml-auto min-w-[22px] h-[22px] px-1.5 rounded-full bg-sun text-navy text-[11px] font-extrabold flex items-center justify-center dot-pulse">{counts[link.badge]}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="relative p-4">
          <button onClick={handleLogout} className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-semibold text-white/60 hover:text-white hover:bg-red-500/20 transition-all">
            <i className="fa-solid fa-right-from-bracket w-8 text-center"></i><span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* ===== Colonne principale ===== */}
      <div className="flex-grow flex flex-col overflow-hidden min-w-0">
        {/* Barre haute : recherche façon « command bar » + actions + chip utilisateur */}
        <header className="no-print relative z-30 h-12 sm:h-14 lg:h-[72px] flex items-center gap-2 sm:gap-3 lg:gap-4 px-2 sm:px-4 lg:px-5 bg-white/85 backdrop-blur border-b border-bordeaux/10">
          <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-[3px] w-full bg-gradient-to-r from-bordeaux via-sun to-bordeaux"></span>
          <button className="lg:hidden h-9 w-9 sm:h-11 sm:w-11 rounded-xl sm:rounded-2xl bg-bordeaux-soft text-bordeaux flex items-center justify-center shrink-0" onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu">
            <i className="fa-solid fa-bars"></i>
          </button>

          <form onSubmit={submitSearch} role="search" className="relative flex-1 max-w-xl">
            <i className="fa-solid fa-magnifying-glass absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-[11px] sm:text-[13px] text-navy/35 pointer-events-none"></i>
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="text"
              aria-label="Rechercher un métier, une prestation, un technicien…"
              placeholder="Rechercher…"
              className="w-full h-8 sm:h-10 pl-9 sm:pl-10 pr-9 sm:pr-11 rounded-lg sm:rounded-xl border border-navy/10 bg-white text-[13px] sm:text-sm font-medium text-navy placeholder:text-navy/35 shadow-soft focus:outline-none focus:border-bordeaux/40 focus:ring-2 focus:ring-bordeaux/15 transition-all"
            />
            <kbd aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 h-7 px-2 rounded-lg border border-navy/10 bg-bordeaux-soft/50 text-[10px] font-extrabold text-navy/60 items-center gap-1 hidden sm:flex select-none">⌘K</kbd>
          </form>

          <div className="ml-auto flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden xl:block text-right leading-tight">
              <h1 key={location.pathname} className="font-heading text-base font-bold text-navy animate-fade-up">{pageTitle(location.pathname)}</h1>
            </div>
            <NotificationBell onCounts={setCounts} />
            <Link to="/" title="Voir le site public" aria-label="Voir le site public" className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl sm:rounded-2xl bg-white border border-navy/10 text-navy/60 hover:text-bordeaux hover:border-bordeaux/30 flex items-center justify-center transition-all">
              <i className="fa-solid fa-house"></i>
            </Link>
            <Link to={profilePath} title="Mon profil" className="flex items-center gap-1 sm:gap-2 h-9 sm:h-10 pl-1 sm:pl-1.5 pr-1 sm:pr-3 rounded-xl sm:rounded-2xl bg-gradient-to-br from-bordeaux to-[#4E1522] text-white shadow-glow hover:-translate-y-0.5 transition-all">
              <img src={user.avatar || DEFAULT_AVATAR} alt="" className="h-8 w-8 rounded-xl object-cover ring-1 ring-white/40" />
              <span className="hidden md:flex flex-col items-start leading-tight">
                <span className="text-[11px] font-extrabold max-w-[70px] lg:max-w-[90px] xl:max-w-[110px] truncate">{user.first_name} {user.last_name?.[0]}.</span>
                <span className="text-[9px] font-bold uppercase tracking-widest text-sun">{roleLabel}</span>
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-grow p-2 sm:p-4 lg:p-6 overflow-y-auto">
          <div key={location.pathname} className="max-w-6xl mx-auto animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
