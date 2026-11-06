import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import logo from '../assets/logo.png';
// Illustrations propres à chaque page (jamais mélangées) :
// - connexion  : login-technician.png
// - inscription : register-engineer.png
import loginIllustration from '../assets/login-technician.png';
import registerIllustration from '../assets/register-engineer.png';
// Éléments mis en avant : localisation + services/réparation
import pinLocation from '../assets/pin-location.png';
import gearServices from '../assets/gear-services.png';
// Fond : motif organique bordeaux/crème
import authBlobs from '../assets/auth-blobs.jpg';

// Deux arguments concrets, illustrés par les éléments fournis
const FEATURES = [
  {
    icon: pinLocation,
    title: 'Partout en Côte d’Ivoire',
    text: 'Des techniciens autour de vous',
  },
  {
    icon: gearServices,
    title: 'Tous services & réparations',
    text: 'Un pro vérifié pour chaque besoin',
  },
];

// Cartes « arguments » — deux variantes :
// - onDark  : sur le panneau bordeaux (desktop)
// - onLight : sur fond clair (mobile, version empilée)
function FeatureCards({ variant = 'onDark' }) {
  const dark = variant === 'onDark';
  return (
    <div className={dark ? 'grid w-full max-w-md grid-cols-2 gap-3' : 'grid gap-3'}>
      {FEATURES.map((f) => (
        <div
          key={f.title}
          className={
            dark
              ? 'flex items-center gap-2.5 rounded-2xl border border-white/20 bg-bordeaux/40 px-3 py-2 text-left backdrop-blur-sm'
              : 'flex items-center gap-3 rounded-2xl border border-bordeaux/15 bg-bordeaux-soft px-4 py-3 text-left'
          }
        >
          <span
            className={
              dark
                ? 'grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white shadow'
                : 'grid h-10 w-10 shrink-0 place-items-center rounded-full bg-bordeaux shadow'
            }
          >
            <img src={f.icon} alt="" className="h-6 w-6 object-contain" />
          </span>
          <span className="leading-tight">
            <strong className={`block text-[13px] font-semibold ${dark ? '' : 'text-navy'}`}>
              {f.title}
            </strong>
            <span className={`block text-[11px] ${dark ? 'text-white/70' : 'text-navy/60'}`}>
              {f.text}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

// Mise en page partagée des écrans d'authentification.
// Desktop : panneau bordeaux fixe (non scrollable) + formulaire.
// Mobile : formulaire seul, présentation repliable pour ne pas surcharger la vue.
const AuthShell = ({
  title,
  subtitle,
  children,
  aside,
  wide = false,
  compact = false, // espacement resserré (panels à onglets type inscription)
  illustration = loginIllustration,
  illustrationAlt = 'Technicien Desby',
  hideLogo = false,
}) => {
  const [introOpen, setIntroOpen] = useState(false);
  const tagline = aside || (
    <>
      <h2 className="font-heading text-xl font-bold leading-tight text-navy">
        Le savoir-faire ivoirien, à portée de main.
      </h2>
      <p className="text-sm text-navy/60">
        Des artisans vérifiés, des avis réels, une réservation simple.
      </p>
    </>
  );

  return (
    <div className="min-h-screen lg:h-screen grid lg:grid-cols-2 bg-transparent">
      {/* ── Panneau bordeaux (desktop uniquement, jamais scrollable) ── */}
      <aside className="auth-panel hidden lg:flex relative overflow-hidden flex-col bg-bordeaux text-white">
        {/* Fond : motif organique bordeaux/crème */}
        <img
          src={authBlobs}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        {/* Voile de lisibilité : le motif reste visible au centre, le texte reste lisible */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-bordeaux/80 via-bordeaux/40 to-bordeaux/90"
          aria-hidden="true"
        />

        <div className="relative z-10 flex h-full flex-col p-9 xl:p-12">
          {!hideLogo && (
            <Link to="/" className="flex items-center gap-3 self-start">
              <img
                src={logo}
                alt="Desby"
                className="h-11 w-11 rounded-full object-cover ring-2 ring-white/20"
              />
              <span className="font-heading text-3xl font-extrabold">
                Desby<span className="text-sun">.</span>
              </span>
            </Link>
          )}

          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 xl:gap-5 py-4 text-center overflow-hidden">
            {/* Illustration principale, propre à la page, bien centrée */}
            <img
              src={illustration}
              alt={illustrationAlt}
              className="w-full max-w-[420px] max-h-[30vh] xl:max-h-[36vh] object-contain drop-shadow-2xl"
            />

            {/* Texte : contenu propre à la page (inscription) ou accroche par défaut */}
            <div className="max-w-md space-y-2.5">
              {aside || (
                <>
                  <h2 className="font-heading text-2xl xl:text-3xl font-bold leading-tight">
                    Le savoir-faire ivoirien, à portée de main.
                  </h2>
                  <p className="text-white/75">
                    Des artisans vérifiés, des avis réels, une réservation simple.
                  </p>
                </>
              )}
            </div>

            {/* Éléments fournis : localisation + services/réparation */}
            <FeatureCards variant="onDark" />
          </div>
        </div>
      </aside>

      <Link
        to="/"
        aria-label="Retour à l'accueil"
        className="group fixed top-4 right-4 sm:top-5 sm:right-6 z-50 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold text-navy/55 backdrop-blur transition-colors hover:text-bordeaux"
      >
        <i className="fa-solid fa-arrow-left text-[10px] transition-transform duration-300 group-hover:-translate-x-0.5"></i>
        Accueil
      </Link>

      <main className="relative flex flex-col items-center justify-center px-4 sm:px-8 py-10 sm:py-12 lg:flex-row lg:max-h-screen lg:overflow-y-auto">
        {/* Écho discret du motif bordeaux/crème derrière le formulaire */}
        <img
          src={authBlobs}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.06] blur-[1px]"
        />

        {/* ── Mobile : présentation pliable, repliée par défaut ── */}
        <div className="lg:hidden relative z-10 w-full max-w-md mb-6 text-center">
          {!hideLogo && (
            <Link to="/" className="mb-5 flex items-center justify-center gap-3">
              <img
                src={logo}
                alt="Desby"
                className="h-11 w-11 rounded-full object-cover ring-2 ring-bordeaux/15"
              />
              <span className="font-heading text-2xl font-extrabold text-navy">
                Desby<span className="text-bordeaux">.</span>
              </span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIntroOpen((o) => !o)}
            aria-expanded={introOpen}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-bordeaux/20 bg-white px-4 py-3 text-sm font-semibold text-bordeaux shadow-sm transition-colors hover:bg-bordeaux-soft"
          >
            {introOpen ? 'Masquer la présentation' : 'Découvrir Desby'}
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${introOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {introOpen && (
            <div className="mt-4 space-y-5 rounded-2xl border border-bordeaux/15 bg-white p-5 shadow-card">
              <img
                src={illustration}
                alt={illustrationAlt}
                className="mx-auto max-h-[180px] w-auto object-contain"
              />
              <div className="space-y-2">{tagline}</div>
              <FeatureCards variant="onLight" />
            </div>
          )}
        </div>

        {/* ── Formulaire ── */}
        <div className={`auth-form relative z-10 w-full ${wide ? 'max-w-xl' : 'max-w-md'} ${compact ? 'space-y-5' : 'space-y-8'}`}>
          {title && (
            <div>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold text-navy">{title}</h1>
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
