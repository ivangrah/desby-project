import React, { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo.png';
import NotificationBell from '../components/NotificationBell';

const LINKS = {
  client: [
    { name: 'Tableau de bord', path: '/dashboard', icon: 'fa-chart-pie' },
    { name: 'Mes Réservations', path: '/dashboard/bookings', icon: 'fa-calendar-days' },
    { name: 'Demandes de devis', path: '/dashboard/demandes', icon: 'fa-file-signature' },
    { name: 'Messagerie', path: '/dashboard/messages', icon: 'fa-comments', badge: 'messages' },
    { name: 'Mes Contacts', path: '/dashboard/contacts', icon: 'fa-address-book' },
    { name: 'Mes Favoris', path: '/dashboard/favorites', icon: 'fa-heart' },
    { name: 'Mon Abonnement', path: '/dashboard/subscription', icon: 'fa-crown', accent: true },
    { name: 'Mon Profil', path: '/dashboard/profile', icon: 'fa-user' },
    { name: "Guide d'utilisation", path: '/dashboard/guide', icon: 'fa-book-open' },
  ],
  artisan: [
    { name: 'Tableau de bord', path: '/artisan/dashboard', icon: 'fa-chart-pie' },
    { name: 'Mes Demandes', path: '/artisan/dashboard/bookings', icon: 'fa-envelope-open-text' },
    { name: 'Demandes de devis', path: '/artisan/dashboard/demandes', icon: 'fa-file-signature' },
    { name: 'Messagerie', path: '/artisan/dashboard/messages', icon: 'fa-comments', badge: 'messages' },
    { name: 'Mes Contacts', path: '/artisan/dashboard/contacts', icon: 'fa-address-book' },
    { name: 'Mon Portfolio', path: '/artisan/dashboard/portfolio', icon: 'fa-images' },
    { name: 'Disponibilités', path: '/artisan/dashboard/availability', icon: 'fa-clock' },
    { name: 'Statistiques', path: '/artisan/dashboard/stats', icon: 'fa-chart-line' },
    { name: 'Mes Avis', path: '/artisan/dashboard/reviews', icon: 'fa-star' },
    { name: 'Mon Profil', path: '/artisan/dashboard/profile', icon: 'fa-user' },
    { name: 'Mon Abonnement', path: '/artisan/dashboard/subscription', icon: 'fa-crown', accent: true },
    { name: "Guide d'utilisation", path: '/artisan/dashboard/guide', icon: 'fa-book-open' },
  ],
  admin: [
    { group: 'Pilotage' },
    { name: 'Vue d\'ensemble', path: '/admin/dashboard', icon: 'fa-gauge' },
    { name: 'Techniciens en attente', path: '/admin/dashboard/pending', icon: 'fa-user-check' },
    { name: 'Utilisateurs', path: '/admin/dashboard/users', icon: 'fa-users' },
    { name: 'Réservations', path: '/admin/dashboard/bookings', icon: 'fa-calendar-check' },
    { name: 'Litiges & garantie', path: '/admin/dashboard/litiges', icon: 'fa-shield-halved' },
    { group: 'Contenu' },
    { name: 'Métiers', path: '/admin/dashboard/categories', icon: 'fa-toolbox' },
    { name: 'Avis & modération', path: '/admin/dashboard/reviews', icon: 'fa-star' },
    { group: 'Commerce' },
    { name: 'Offres d\'abonnement', path: '/admin/dashboard/plans', icon: 'fa-crown' },
    { name: 'Facturation', path: '/admin/dashboard/billing', icon: 'fa-file-invoice-dollar' },
    { group: 'Plateforme' },
    { name: 'Messages & annonces', path: '/admin/dashboard/announcements', icon: 'fa-bullhorn' },
    { name: 'Système & audit', path: '/admin/dashboard/system', icon: 'fa-power-off' },
    { name: "Guide d'utilisation", path: '/admin/dashboard/guide', icon: 'fa-book-open' },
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
    availability: 'Mes Disponibilités',
    stats: 'Statistiques',
    reviews: 'Avis',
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

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const links = LINKS[user.role] || LINKS.client;
  const roleLabel = user.role === 'admin' ? 'Admin' : user.role === 'artisan' ? 'Technicien' : 'Client';
  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`;

  return (
    <div className="flex h-screen bg-transparent overflow-hidden">
      {menuOpen && <div className="fixed inset-0 bg-navy/50 backdrop-blur-sm z-30 lg:hidden animate-fade-in" onClick={() => setMenuOpen(false)} />}

      {/* Sidebar sombre */}
      <aside
        className={`no-print brand-surface-bordeaux fixed lg:static inset-y-0 left-0 w-72 bg-bordeaux text-white flex flex-col z-40 overflow-hidden
        transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${menuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        
        <div className="relative h-20 flex items-center px-6">
          <Link to="/" className="flex items-center gap-3 group">
            <img src={logo} alt="Desby" className="h-10 w-10 rounded-full object-cover ring-2 ring-white/10 transition-transform duration-700 group-hover:rotate-[360deg]" />
            <span className="font-heading text-2xl font-extrabold">Desby<span className="text-sun">.</span></span>
          </Link>
        </div>

        <div className="relative mx-4 mb-4 p-4 rounded-2xl bg-white/[.06] border border-white/10 flex items-center gap-3">
          {user.avatar ? (
            <img src={user.avatar} alt="" className="h-11 w-11 rounded-xl object-cover" />
          ) : (
            <div className="h-11 w-11 rounded-xl bg-bordeaux-light flex items-center justify-center font-heading font-bold">{initials}</div>
          )}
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
              <Link
                key={link.path}
                to={link.path}
                className={`group relative flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm transition-all duration-300 ${
                  isActive ? 'bg-white text-navy shadow-card' : 'text-white/75 hover:text-white hover:bg-white/10 hover:translate-x-1'
                }`}
              >
                <span className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${isActive ? 'bg-bordeaux text-white' : 'bg-white/10 group-hover:bg-white/15'}`}>
                  <i className={`fa-solid ${link.icon} text-xs icon-wiggle ${link.accent && !isActive ? 'text-sun' : ''}`}></i>
                </span>
                <span>{link.name}</span>
                {link.badge && counts[link.badge] > 0 && <span className="ml-auto min-w-[22px] h-[22px] px-1.5 rounded-full bg-sun text-navy text-[11px] font-extrabold flex items-center justify-center dot-pulse">{counts[link.badge]}</span>}
                {isActive && !(link.badge && counts[link.badge] > 0) && <i className="fa-solid fa-chevron-right text-[10px] ml-auto text-navy"></i>}
              </Link>
            );
          })}
        </nav>

        <div className="relative p-4">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-semibold text-white/60 hover:text-white hover:bg-red-500/20 transition-all duration-300"
          >
            <i className="fa-solid fa-right-from-bracket w-8 text-center"></i>
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      <div className="flex-grow flex flex-col overflow-hidden min-w-0">
        <header className="no-print relative z-30 h-20 flex items-center justify-between px-4 sm:px-8 bg-white/80 backdrop-blur border-b border-navy/5">
          <div className="flex items-center gap-3">
            <button className="lg:hidden h-10 w-10 rounded-full bg-white shadow-soft flex items-center justify-center" onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu">
              <i className="fa-solid fa-bars"></i>
            </button>
            <div>
              <div className="text-xs font-semibold text-navy/40">Bonjour {user.first_name} 👋</div>
              <h1 key={location.pathname} className="font-heading text-2xl font-bold text-navy animate-fade-up">{pageTitle(location.pathname)}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell onCounts={setCounts} />
            <Link to="/" className="btn-outline !py-2.5 !px-4 text-sm">
              <i className="fa-solid fa-house text-xs"></i><span className="hidden sm:inline">Site public</span>
            </Link>
          </div>
        </header>

        <main className="flex-grow p-4 sm:p-8 overflow-y-auto">
          <div key={location.pathname} className="max-w-6xl mx-auto animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
