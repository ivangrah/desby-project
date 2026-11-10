import { Search, CalendarCheck2, Star, ShieldCheck, MessageCircle, BadgeCheck, Wallet, FileText, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { lazy, Suspense } from 'react';
import { FadeUp, Stagger, StaggerItem } from '../components/ui/Reveal';
import { PhotoSticker } from '../components/ui/Sticker';
import climPhoto from '../assets/intervention-clim.jpg';
// Image de la carte « portrait » (femme de chantier), détourée
import forewoman from '../assets/worker-plans-orange.png';
import houseToolsMark from '../assets/house-tools-cream.png';

// Sticker 3D flottant (GLB)
const GLBSticker = lazy(() => import('../components/GLBSticker'));

// Plugin scroll officiel gsap 3.15 (sous-module gsap/ScrollTrigger)
gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    icon: Search,
    title: 'Cherchez et comparez',
    text: 'Filtrez par métier et commune, puis comparez profils, qualifications et avis vérifiés.',
  },
  {
    icon: CalendarCheck2,
    title: 'Réservez en ligne',
    text: 'Décrivez votre besoin, proposez une date. Le technicien accepte ou envoie un devis détaillé.',
  },
  {
    icon: Star,
    title: 'Évaluez le travail',
    text: "À la fin de l'intervention, notez le travail pour guider les prochains clients.",
  },
];

const TRUST_POINTS = [
  { icon: ShieldCheck, label: 'Identité vérifiée (KYC)', text: 'Validation par notre équipe avant publication.' },
  { icon: MessageCircle, label: 'Messagerie intégrée', text: 'Discutez sans partager votre numéro.' },
  { icon: BadgeCheck, label: 'Garantie 30 jours', text: 'Sur les offres partenaires qualifiées.' },
  { icon: Wallet, label: 'Paiement Mobile Money', text: 'Orange Money, MTN et Wave via Genius Pay.' },
  { icon: FileText, label: 'Devis détaillé', text: 'Chaque intervention chiffrée ligne par ligne.' },
  { icon: Clock, label: 'Suivi en temps réel', text: 'Statut de votre demande à chaque étape.' },
];

export default function HowItWorks() {
  const rootRef = useRef(null);

  // Révélation au scroll : étapes + garanties (rejouées au retour dans le viewport)
  useEffect(() => {
    if (!rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.t-step').forEach((el, i) => {
        gsap.fromTo(el,
          { y: 40, opacity: 0 },
          {
            y: 0, opacity: 1, duration: 0.9, delay: i * 0.18, ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none restart' },
          });
      });
      gsap.utils.toArray('.t-trust-item').forEach((el, i) => {
        gsap.fromTo(el,
          { y: 28, opacity: 0 },
          {
            y: 0, opacity: 1, duration: 0.8, delay: (i % 3) * 0.15, ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 94%', toggleActions: 'play none none restart' },
          });
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      id="how-it-works"
      ref={rootRef}
      className="relative overflow-hidden brand-surface-bordeaux bg-bordeaux"
    >
      {/* Macaron maison-outils Desby (filigrane) */}
      <img
        src={houseToolsMark}
        alt=""
        aria-hidden="true"
        loading="lazy"
        draggable="false"
        className="pointer-events-none select-none hidden md:block absolute -right-8 top-8 w-56 lg:w-72 opacity-[0.12] -rotate-6"
      />
      <PhotoSticker
        src={climPhoto}
        caption="Dépannage clim"
        className="hidden lg:block top-20 left-[3%] w-32 xl:w-36"
        rotate={-5}
      />
      {/* Sticker 3D flottant côté droit */}
      <Suspense fallback={null}>
        <GLBSticker
          src="/worker_peao.glb"
          className="hidden lg:block absolute top-24 right-[3%] w-24 h-28 xl:w-28 xl:h-32"
          rotate={6}
        />
      </Suspense>
      <div className="max-w-6xl mx-auto px-6 py-20 lg:py-24 relative z-10">
        <FadeUp className="max-w-2xl mx-auto text-center space-y-4 mb-14 lg:mb-16">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#F2A33A]">Comment ça marche</p>
          <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Réservation en trois étapes
          </h2>
          <p className="text-white/75 leading-relaxed">
            Un processus clair, pensé pour les clients comme pour les techniciens.
          </p>
        </FadeUp>

        <div className="grid lg:grid-cols-[1fr,380px] gap-14 lg:gap-16 items-start">
          {/* ── Étapes en liste verticale ── */}
          <Stagger className="space-y-10 relative">
            {STEPS.map((s, i) => (
              <StaggerItem key={s.title}>
                <li className="t-step group relative pl-16 list-none">
                  {i < STEPS.length - 1 && (
                    <span aria-hidden className="absolute left-6 top-12 bottom-0 w-px bg-white/20" />
                  )}
                  <span className="icon-orb icon-orb-sun absolute left-0 top-0 h-12 w-12 bg-white/10">
                    <s.icon className="h-5 w-5 text-[#F2A33A]" strokeWidth={1.8} />
                  </span>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/50">Étape 0{i + 1}</p>
                  <h3 className="font-heading text-lg font-bold text-white mt-1">{s.title}</h3>
                  <p className="text-sm text-white/70 leading-relaxed mt-1.5">{s.text}</p>
                </li>
              </StaggerItem>
            ))}
          </Stagger>

          {/* ── Portrait ── */}
          <aside className="lg:sticky lg:top-24">
            <FadeUp>
              <div className="relative rounded-2xl overflow-hidden flex items-end justify-center">
                <img
                  src={forewoman}
                  alt="Femme de chantier avec ses plans"
                  className="w-full max-w-[340px] object-contain object-bottom"
                  loading="lazy"
                />
              </div>
            </FadeUp>
          </aside>
        </div>

        {/* ── Garanties : grille pleine largeur, lisible ── */}
        <Stagger className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-14">
          {TRUST_POINTS.map((t) => (
            <StaggerItem key={t.label}>
              <li className="t-trust-item group flex gap-3.5 rounded-xl bg-navy text-white p-4 list-none transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <span className="icon-orb icon-orb-sun h-10 w-10 bg-white/5 shrink-0">
                  <t.icon className="h-5 w-5 shrink-0 mt-0.5" strokeWidth={1.8} />
                </span>
                <span>
                  <strong className="block text-sm font-bold text-white">{t.label}</strong>
                  <span className="block text-xs text-white/70 mt-0.5 leading-relaxed">{t.text}</span>
                </span>
              </li>
            </StaggerItem>
          ))}
        </Stagger>

        <FadeUp className="text-center mt-14">
          <Link to="/search" className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white text-bordeaux font-semibold hover:bg-bordeaux-soft transition-colors duration-200">
            Commencer maintenant
          </Link>
        </FadeUp>
      </div>
    </section>
  );
}
