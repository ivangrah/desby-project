import { useState, useEffect, useRef } from 'react';
import { Star, Quote, ChevronLeft, ChevronRight } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FadeUp } from '../components/ui/Reveal';
import { Sticker, PhotoSticker } from '../components/ui/Sticker';
import plumberSticker from '../assets/plumber-sticker.png';
import electrician from '../assets/electrician.jpg';
import creativeBg from '../assets/creative-bg.jpeg';

// Plugin scroll officiel gsap 3.15 (sous-module gsap/ScrollTrigger)
gsap.registerPlugin(ScrollTrigger);



const TESTIMONIALS = [
  {
    quote: "J'ai trouvé un électricien dans la demi-journée. Profil vérifié, avis cohérents, intervention impeccable le lendemain matin.",
    name: 'Aya K.',
    city: 'Cocody, Abidjan',
    role: 'Cliente',
    initials: 'AK',
  },
  {
    quote: "Le devis détaillé reçu sur la messagerie m'a permis de comparer sans stress. J'ai accepté, le tarif n'a pas bougé.",
    name: 'Serge M.',
    city: 'Yopougon, Abidjan',
    role: 'Client',
    initials: 'SM',
  },
  {
    quote: "En tant que menuisier, les demandes arrivent directement sur mon tableau de bord. Plus besoin de prospecter au quartier.",
    name: 'Ibrahim T.',
    city: 'Bouaké',
    role: 'Technicien menuisier',
    initials: 'IT',
  },
  {
    quote: "Diagnostic gratuit confirmé : le technicien est arrivé avec le bon matériel, aucune détour. Devis scellé, intervention propre.",
    name: 'Mireille D.',
    city: 'Abidjan, Plateau',
    role: 'Cliente',
    initials: 'MD',
  },
  {
    quote: "Nous avons testé deux artisans avant de retenir. Le premier a failli mal boucler la pose, le second a refermé proprement. Tout est désormais en mémoire.",
    name: 'Ousmane B.',
    city: 'Bouaké',
    role: 'Chef de projet',
    initials: 'OB',
  },
];

const Rating = ({ n }) => (
  <span className="flex gap-0.5" aria-label={`${n} / 5`}>
    {[...Array(5)].map((_, i) => (
      <Star key={i} className={`h-3.5 w-3.5 ${i < n ? 'fill-current' : ''} text-[#F2A33A]`} />
    ))}
  </span>
);

export default function Testimonials() {
  const [index, setIndex] = useState(0);
  const count = TESTIMONIALS.length;
  const go = (dir) => setIndex((i) => (i + dir + count) % count);
  const rootRef = useRef(null);

  // La carte visible se révèle au scroll (et rejoue au retour dans le viewport)
  useEffect(() => {
    if (!rootRef.current) return;
    const ctx = gsap.context(() => {
      const card = rootRef.current.querySelector('.t-slide.is-active figure');
      if (!card) return;
      gsap.fromTo(card,
        { y: 40, opacity: 0 },
        {
          y: 0, opacity: 1, duration: 0.7, ease: 'power2.out',
          scrollTrigger: { trigger: rootRef.current, start: 'top 80%', toggleActions: 'play none none restart' },
        });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={rootRef} className="relative brand-surface-bordeaux bg-bordeaux text-white overflow-hidden">
      <img
        src={creativeBg}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover pointer-events-none select-none opacity-20"
      />
      <div className="absolute inset-0 bg-bordeaux/55 pointer-events-none" aria-hidden="true" />

      <Sticker
        src={plumberSticker}
        className="hidden min-[1400px]:block -left-4 bottom-6 w-36"
        rotate={4}
      />
      <PhotoSticker
        src={electrician}
        caption="Je suis électricien"
        className="hidden min-[1400px]:block top-16 right-[2%] w-32"
        rotate={-4}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-20 lg:py-24">
        <FadeUp className="max-w-2xl mx-auto text-center space-y-4 mb-14">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#F2A33A]">Ils utilisent Desby</p>
          <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white tracking-tight">
            La confiance se construit à chaque intervention
          </h2>
          <p className="text-white/75 leading-relaxed">
            Clients et techniciens se notent après chaque chantier — les avis sont publics.
          </p>
        </FadeUp>

        <div className="t-slider relative">
          <div
            className="t-track"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {TESTIMONIALS.map((t, i) => (
              <div
                key={t.name}
                className={`t-slide ${i === index ? 'is-active' : ''}`}
              >
                <figure className="t-card flex flex-col justify-between gap-6 rounded-xl border border-white/10 bg-white/[0.06] backdrop-blur-[2px] p-7">
                  <div className="space-y-4">
                    <Quote className="h-5 w-5 text-[#F2A33A]" strokeWidth={1.8} />
                    <blockquote className="text-white/85 leading-relaxed">« {t.quote} »</blockquote>
                  </div>
                  <figcaption className="flex items-center gap-3 pt-2 border-t border-white/10">
                    <span className="h-10 w-10 shrink-0 rounded-full bg-white text-bordeaux flex items-center justify-center text-sm font-bold">
                      {t.initials}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-white">{t.name} <span className="font-medium text-white/60">· {t.role}</span></span>
                      <span className="block text-xs text-white/60">{t.city}</span>
                      <span className="mt-1 block"><Rating n={5} /></span>
                    </span>
                  </figcaption>
                </figure>
              </div>
            ))}
          </div>

          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Témoignage précédent"
              className="t-nav-btn"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <span className="text-xs font-semibold text-white/60 tabular-nums" aria-live="polite">
              {index + 1} / {count}
            </span>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Témoignage suivant"
              className="t-nav-btn"
            >
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
