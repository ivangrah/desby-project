import { useState, useEffect, useCallback } from 'react';
import { Star, Quote, ChevronLeft, ChevronRight } from 'lucide-react';
import { FadeUp } from '../components/ui/Reveal';
import { Sticker, PhotoSticker } from '../components/ui/Sticker';
import plumberSticker from '../assets/plumber-sticker.png';
import electrician from '../assets/electrician.jpg';
import creativeBg from '../assets/creative-bg.jpeg';
import handshakeMark from '../assets/handshake-cream.png';

const TESTIMONIALS = [
  {
    quote: "J'ai trouvé un électricien dans la demi-journée. Profil vérifié, avis cohérents, intervention impeccable le lendemain matin.",
    name: 'Aya K.', city: 'Cocody, Abidjan', role: 'Cliente', initials: 'AK',
  },
  {
    quote: "Le devis détaillé reçu sur la messagerie m'a permis de comparer sans stress. J'ai accepté, le tarif n'a pas bougé.",
    name: 'Serge M.', city: 'Yopougon, Abidjan', role: 'Client', initials: 'SM',
  },
  {
    quote: "En tant que menuisier, les demandes arrivent directement sur mon tableau de bord. Plus besoin de prospecter au quartier.",
    name: 'Ibrahim T.', city: 'Bouaké', role: 'Technicien menuisier', initials: 'IT',
  },
  {
    quote: "Diagnostic gratuit confirmé : le technicien est arrivé avec le bon matériel, aucune détour. Devis scellé, intervention propre.",
    name: 'Mireille D.', city: 'Abidjan, Plateau', role: 'Cliente', initials: 'MD',
  },
  {
    quote: "Nous avons testé deux artisans avant de retenir. Le premier a failli mal boucler la pose, le second a refermé proprement. Tout est désormais en mémoire.",
    name: 'Ousmane B.', city: 'Bouaké', role: 'Chef de projet', initials: 'OB',
  },
];

const Rating = ({ n }) => (
  <span className="flex gap-0.5" aria-label={`${n} / 5`}>
    {[...Array(5)].map((_, i) => (
      <Star key={i} className={`h-3.5 w-3.5 ${i < n ? 'fill-current' : ''} text-sun`} />
    ))}
  </span>
);

/* ── Coverflow d'avis ─────────────────────────────────────────────────────
   La carte active occupe le centre (large), les voisines deviennent de
   petits carrés inclinés de part et d'autre. Clic sur une petite carte
   ou sur les flèches → swap doux (transition CSS, pas de GSAP) entre
   l'actif et la voisine. Palette navy/crème : contraste fort, distinct
   du fond bordeaux du reste de la page. */
export default function Testimonials() {
  const [index, setIndex] = useState(0);
  const count = TESTIMONIALS.length;

  const go = useCallback((dir) => setIndex((i) => (i + dir + count) % count), [count]);

  // Navigation clavier (gauche/droite) quand la section est au focus
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  // Position relative à la carte active : -1 (prev), 0 (active), +1 (next), null (cachée)
  const positionOf = (i) => {
    const d = (i - index + count) % count;
    if (d === 0) return 'active';
    if (d === 1) return 'next';
    if (d === count - 1) return 'prev';
    return 'hidden';
  };

  const active = TESTIMONIALS[index];

  return (
    <section className="relative overflow-hidden brand-surface-bordeaux bg-bordeaux text-white">
      {/* Halo bordeaux discret pour ancrer la marque */}
      <div className="pointer-events-none absolute -top-32 -right-32 h-[420px] w-[420px] rounded-full bg-sun/[0.09] blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-[360px] w-[360px] rounded-full bg-black/25 blur-[100px]" />
      <img
        src={creativeBg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.12] mix-blend-soft-light"
      />

      {/* Macaron poignée de main Desby (filigrane « confiance ») */}
      <img
        src={handshakeMark}
        alt=""
        aria-hidden="true"
        loading="lazy"
        draggable="false"
        className="pointer-events-none select-none hidden sm:block absolute top-6 right-4 lg:right-16 w-32 lg:w-44 opacity-[0.14] rotate-6"
      />
      <Sticker
        src={plumberSticker}
        className="hidden min-[1400px]:block -left-4 bottom-10 w-32"
        rotate={4}
      />
      <PhotoSticker
        src={electrician}
        caption="Je suis électricien"
        className="hidden min-[1400px]:block top-16 right-[2%] w-32"
        rotate={-4}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 py-20 lg:py-24">
        <FadeUp className="mx-auto max-w-2xl space-y-4 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sun">Ils utilisent Desby</p>
          <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            La confiance se construit à chaque intervention
          </h2>
          <p className="leading-relaxed text-white/70">
            Clients et techniciens se notent après chaque chantier — les avis sont publics.
          </p>
        </FadeUp>

        {/* Coverflow */}
        <div className="relative mx-auto mt-14 h-[360px] sm:h-[400px] max-w-5xl [perspective:1400px]">
          {TESTIMONIALS.map((t, i) => {
            const pos = positionOf(i);
            const isActive = pos === 'active';
            return (
              <button
                key={t.name}
                type="button"
                onClick={() => !isActive && setIndex(i)}
                aria-current={isActive}
                aria-label={`${t.name} — ${t.role}`}
                className={[
                  'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2',
                  'transition-all duration-700 ease-[cubic-bezier(.19,1,.22,1)]',
                  'rounded-3xl border shadow-2xl backdrop-blur-xl',
                  isActive
                    ? 'z-20 h-[300px] w-[min(92%,720px)] scale-100 opacity-100 rotate-0 border-white/20 bg-white text-navy'
                    : pos === 'prev'
                    ? 'z-10 h-40 w-40 scale-90 -translate-x-[145%] opacity-50 -rotate-6 border-white/10 bg-white/10 text-white cursor-pointer hover:opacity-80'
                    : pos === 'next'
                    ? 'z-10 h-40 w-40 scale-90 translate-x-[145%] opacity-50 rotate-6 border-white/10 bg-white/10 text-white cursor-pointer hover:opacity-80'
                    : 'pointer-events-none z-0 h-40 w-40 scale-50 opacity-0 border-white/10 bg-white/10 text-white',
                ].join(' ')}
              >
                {isActive ? (
                  <div className="flex h-full flex-col justify-between gap-6 p-8 sm:p-10 text-left">
                    <div className="space-y-5">
                      <Quote className="h-9 w-9 text-bordeaux" strokeWidth={1.5} />
                      <blockquote className="text-lg leading-relaxed sm:text-xl">
                        « {t.quote} »
                      </blockquote>
                    </div>
                    <figcaption className="flex items-center gap-4 border-t border-navy/10 pt-5">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-bordeaux text-sm font-extrabold text-white ring-2 ring-bordeaux/20">
                        {t.initials}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-navy">
                          {t.name} <span className="font-medium text-navy/55">· {t.role}</span>
                        </span>
                        <span className="block text-xs text-navy/55">{t.city}</span>
                        <span className="mt-1.5 block"><Rating n={5} /></span>
                      </span>
                    </figcaption>
                  </div>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 p-3 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-sm font-extrabold">
                      {t.initials}
                    </span>
                    <span className="line-clamp-2 text-[11px] font-semibold leading-tight">
                      {t.name}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Contrôles */}
        <div className="mt-10 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Témoignage précédent"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-white/5 text-white transition hover:bg-white hover:text-navy"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <span className="text-xs font-semibold tabular-nums text-white/60" aria-live="polite">
            {index + 1} / {count}
          </span>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Témoignage suivant"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-white/5 text-white transition hover:bg-white hover:text-navy"
          >
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <FadeUp className="mt-12 text-center">
          <a
            href="#"
            className="inline-flex items-center gap-2 text-sm font-semibold text-white/70 transition hover:text-sun"
          >
            Voir tous les avis <ChevronRight className="h-4 w-4" />
          </a>
        </FadeUp>
      </div>
    </section>
  );
}
