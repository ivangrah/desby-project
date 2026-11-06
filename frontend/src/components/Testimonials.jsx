import { useState } from 'react';
import { Star, Quote, ChevronLeft, ChevronRight } from 'lucide-react';
import { FadeUp } from '../components/ui/Reveal';
import { Sticker, PhotoSticker } from '../components/ui/Sticker';
import plumberSticker from '../assets/plumber-sticker.png';
import electrician from '../assets/electrician.jpg';
import creativeBg from '../assets/creative-bg.jpeg';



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

  return (
    <section className="relative brand-surface-bordeaux bg-bordeaux text-white overflow-hidden">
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

        <div className="t-slider relative max-w-2xl mx-auto">
          <div
            className="t-track"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {TESTIMONIALS.map((t, i) => (
              <div
                key={t.name}
                className={`t-slide ${i === index ? 'is-active' : ''}`}
              >
                <figure className="t-card flex min-h-[300px] flex-col justify-between gap-8 rounded-3xl border border-white/15 bg-navy/60 p-8 sm:p-10 shadow-elevated backdrop-blur-xl">
                  <div className="space-y-5">
                    <Quote className="h-9 w-9 text-sun" strokeWidth={1.5} />
                    <blockquote className="text-lg sm:text-xl leading-relaxed text-white/95">
                      « {t.quote} »
                    </blockquote>
                  </div>
                  <figcaption className="flex items-center gap-4 border-t border-white/10 pt-5">
                    <span className="h-12 w-12 shrink-0 rounded-full bg-sun text-bordeaux ring-2 ring-white/25 flex items-center justify-center font-heading text-sm font-extrabold">
                      {t.initials}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-white">
                        {t.name} <span className="font-medium text-white/55">· {t.role}</span>
                      </span>
                      <span className="block text-xs text-white/55">{t.city}</span>
                      <span className="mt-1.5 block"><Rating n={5} /></span>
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
