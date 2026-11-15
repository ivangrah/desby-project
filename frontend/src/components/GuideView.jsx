import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { GUIDES } from '../data/guide';
import { scrollToTarget } from '../lib/motion';
import ProgressBar from './ui/ProgressBar';
import EmptyFigure from './ui/EmptyFigure';

// Texte enrichi minimal : **gras** et `code`
const Rich = ({ text }) => (
  <>
    {text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
      if (part.startsWith('**')) return <strong key={i} className="font-bold text-navy">{part.slice(2, -2)}</strong>;
      if (part.startsWith('`')) return <code key={i} className="px-1.5 py-0.5 rounded-md bg-vert-soft text-bordeaux text-[0.85em] font-mono break-words">{part.slice(1, -1)}</code>;
      return <React.Fragment key={i}>{part}</React.Fragment>;
    })}
  </>
);

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Chaque mot de la recherche doit apparaître ; au-delà de 5 lettres on accepte les variantes (annuler → annulée, annulation)
const matches = (text, q) => {
  const hay = norm(text);
  return q.split(/\s+/).filter(Boolean).every((w) => hay.includes(w) || (w.length >= 6 && hay.includes(w.slice(0, 5))));
};

// Guide d'utilisation : sommaire qui suit la lecture, recherche, démarrage rapide, questions fréquentes
export default function GuideView({ role, embedded = false }) {
  const guide = GUIDES[role];
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(guide.sections[0].id);
  const [openFaq, setOpenFaq] = useState(null);
  const [done, setDone] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`guide_qs_${role}`) || '[]'); } catch { return []; }
  });
  const root = useRef(null);

  useEffect(() => { setQuery(''); setOpenFaq(null); setActive(guide.sections[0].id); try { setDone(JSON.parse(localStorage.getItem(`guide_qs_${role}`) || '[]')); } catch { setDone([]); } }, [role]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleDone = (i) => {
    const next = done.includes(i) ? done.filter((x) => x !== i) : [...done, i];
    setDone(next);
    try { localStorage.setItem(`guide_qs_${role}`, JSON.stringify(next)); } catch { /* stockage indisponible */ }
  };

  // Recherche plein texte (sans accents) dans les sections et la FAQ
  const q = norm(query.trim());
  const sections = useMemo(() => (q
    ? guide.sections.filter((s) => matches([s.title, s.summary, ...s.steps, ...s.tips].join(' '), q))
    : guide.sections), [q, guide]);
  const faq = useMemo(() => (q ? guide.faq.filter((f) => matches(f.q + ' ' + f.a, q)) : guide.faq), [q, guide]);
  const nothing = q && sections.length === 0 && faq.length === 0;

  // Sommaire : met en évidence la section en cours de lecture
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!els.length) return undefined;
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: '-15% 0px -65% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);

  // Lien direct vers une section (#id)
  useEffect(() => {
    if (!location.hash) return undefined;
    const t = setTimeout(() => scrollToTarget(location.hash), 250);
    return () => clearTimeout(t);
  }, [location.hash, role]);

  const go = (id) => { setActive(id); scrollToTarget(`#${id}`); };
  const progress = Math.round((done.filter((i) => i < guide.quickstart.length).length / guide.quickstart.length) * 100);

  return (
    <div ref={root} className="space-y-6">
      {/* En-tête + recherche */}
      <div className="card !bg-bordeaux brand-surface-bordeaux text-white !p-7 sm:!p-9 relative overflow-hidden no-print">
        <i className={`fa-solid ${guide.icon} absolute -right-4 -bottom-6 text-[9rem] text-white/[.07]`}></i>
        <div className="relative max-w-3xl">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <span className="eyebrow !text-white/70">Centre d'aide</span>
              <h2 className="font-heading text-3xl sm:text-4xl font-extrabold mt-2">{guide.title}</h2>
              <p className="text-white/75 mt-2">{guide.subtitle}</p>
            </div>
            <nav className="flex gap-2 shrink-0">
              {role !== 'client' && (
                <button onClick={() => window.location.hash = ''} className="px-3 py-1.5 text-sm text-white/60 hover:text-white transition-colors" aria-label="Retour au sommaire">
                  ← Sommaire
                </button>
              )}
              {role !== 'client' && (
                <button onClick={() => window.location.hash = ''} className="px-3 py-1.5 text-sm text-white/60 hover:text-white transition-colors" aria-label="Changer de guide">
                  📚 Autres guides
                </button>
              )}
            </nav>
          </div>
          <div className="mt-5">
            <label htmlFor={`guide-search-${role}`} className="sr-only">Rechercher dans le guide</label>
            <div className="relative">
              <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-white/50"></i>
              <input
                id={`guide-search-${role}`}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher une section, une étape, une question…"
                className="w-full rounded-2xl bg-white/10 border border-white/20 pl-11 pr-11 py-3 text-white placeholder:text-white/45 focus:outline-none focus:ring-2 focus:ring-white/40 focus:bg-white/15"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full text-white/60 hover:text-white hover:bg-white/10 flex items-center justify-center"
                  aria-label="Effacer la recherche"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              )}
            </div>
            {q && (
              <p className="mt-2 text-sm text-white/70">
                {nothing ? 'Aucun résultat' : `${sections.length} section${sections.length > 1 ? 's' : ''}${faq.length ? ` · ${faq.length} question${faq.length > 1 ? 's' : ''}` : ''}`}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Démarrage rapide */}
      {!q && (
        <div className="card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div><h3 className="font-heading text-xl font-bold"><i className="fa-solid fa-bolt text-sun mr-2"></i>Démarrage rapide</h3><p className="text-sm text-navy/50">Cochez au fur et à mesure : votre progression est mémorisée.</p></div>
            <span className="text-sm font-bold text-bordeaux">{progress}%</span>
          </div>
          <ProgressBar value={progress} max={100} bg="bordeaux" height="2" />
          <div className="grid sm:grid-cols-2 gap-3">
            {guide.quickstart.map((s, i) => {
              const ok = done.includes(i);
              return (
                <div key={i} className={`flex items-center gap-3 rounded-2xl border-2 p-3.5 transition-colors ${ok ? 'border-vert-line bg-vert-pale' : 'border-navy/10'}`}>
                  <button onClick={() => toggleDone(i)} className={`h-7 w-7 shrink-0 rounded-full border-2 flex items-center justify-center transition-all active:scale-90 ${ok ? 'bg-vert border-vert text-white' : 'border-navy/20 hover:border-vert'}`} aria-label={ok ? 'Marquer comme à faire' : 'Marquer comme fait'}>{ok && <i className="fa-solid fa-check text-xs"></i>}</button>
                  <Link to={s.to} className={`flex-1 text-sm font-semibold hover:text-bordeaux ${ok ? 'line-through text-navy/40' : ''}`}>{s.label}</Link>
                  <i className="fa-solid fa-chevron-right text-[10px] text-navy/25"></i>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {nothing ? (
        <div className="card text-center py-16 text-navy/50"><EmptyFigure className="mx-auto mb-3 h-24 w-24" /><p className="font-semibold">Aucun résultat pour « {query} ».</p><p className="text-sm mt-1">Essayez un mot plus court ou parcourez le sommaire.</p><button onClick={() => setQuery('')} className="btn-outline mt-5">Voir tout le guide</button></div>
      ) : (
        <div className="grid lg:grid-cols-[250px_minmax(0,1fr)] gap-6 items-start">
          {/* Sommaire */}
          <nav className={`hidden lg:block sticky ${embedded ? 'top-2' : 'top-28'} card !p-3 no-print max-h-[calc(100vh-8rem)] overflow-y-auto`} aria-label="Sommaire">
            <div className="px-3 pt-2 pb-2 text-[11px] font-bold uppercase tracking-widest text-navy/40">Sommaire</div>
            {sections.map((s, i) => (
              <button key={s.id} onClick={() => go(s.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-semibold transition-all ${active === s.id ? 'bg-navy text-white' : 'text-navy/65 hover:bg-vert-pale'}`}>
                <i className={`fa-solid ${s.icon} w-4 text-center text-xs ${active === s.id ? 'text-sun' : 'text-bordeaux'}`}></i>
                <span className="flex-1 truncate">{s.title}</span>
              </button>
            ))}
            {faq.length > 0 && <button onClick={() => go('faq')} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-semibold transition-all ${active === 'faq' ? 'bg-navy text-white' : 'text-navy/65 hover:bg-vert-pale'}`}><i className={`fa-solid fa-circle-question w-4 text-center text-xs ${active === 'faq' ? 'text-sun' : 'text-bordeaux'}`}></i>Questions fréquentes</button>}
            <button onClick={() => window.print()} className="w-full mt-2 flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-semibold text-navy/50 hover:bg-vert-pale border-t border-navy/5"><i className="fa-solid fa-print w-4 text-center text-xs"></i>Imprimer / PDF</button>
          </nav>

          {/* Contenu */}
          <div className="space-y-6 min-w-0">
            {sections.map((s, i) => (
              <motion.section
                key={s.id}
                id={s.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="card scroll-mt-24 !p-6 sm:!p-8"
              >
                <div className="flex items-start gap-4">
                  <span className="h-12 w-12 shrink-0 rounded-2xl bg-bordeaux text-white flex items-center justify-center text-lg"><i className={`fa-solid ${s.icon}`}></i></span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-widest text-navy/35">Section {guide.sections.indexOf(s) + 1}</div>
                    <h3 className="font-heading text-2xl font-bold leading-tight">{s.title}</h3>
                    <p className="text-navy/55 mt-1">{s.summary}</p>
                  </div>
                </div>

                <ol className="mt-6 space-y-4">
                  {s.steps.map((step, n) => (
                    <li key={n} className="flex gap-4">
                      <span className="h-7 w-7 shrink-0 rounded-full bg-vert-soft text-vert text-sm font-extrabold flex items-center justify-center mt-0.5">{n + 1}</span>
                      <p className="text-navy/80 leading-relaxed"><Rich text={step} /></p>
                    </li>
                  ))}
                </ol>

                {s.tips.length > 0 && (
                  <div className="mt-6 space-y-2.5">
                    {s.tips.map((t, n) => (
                      <div key={n} className="flex gap-3 rounded-2xl bg-sun-soft/70 border border-sun/30 p-4 text-sm text-navy/80">
                        <i className="fa-solid fa-lightbulb text-sun mt-0.5"></i><p className="leading-relaxed"><Rich text={t} /></p>
                      </div>
                    ))}
                  </div>
                )}

                {s.link && <Link to={s.link.to} className="btn-outline !py-2.5 text-sm mt-6 no-print">{s.link.label} <i className="fa-solid fa-arrow-right text-xs"></i></Link>}
              </motion.section>
            ))}

            {/* FAQ */}
            {faq.length > 0 && (
              <section id="faq" className="card scroll-mt-24 !p-6 sm:!p-8">
                <h3 className="font-heading text-2xl font-bold mb-1"><i className="fa-solid fa-circle-question text-bordeaux mr-2"></i>Questions fréquentes</h3>
                <p className="text-navy/50 mb-5">Les réponses aux questions que l'on nous pose le plus souvent.</p>
                <div className="divide-y divide-navy/5">
                  {faq.map((f, i) => {
                    const open = openFaq === i || !!q;
                    return (
                      <div key={f.q}>
                        <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex items-center justify-between gap-4 py-4 text-left" aria-expanded={open}>
                          <span className="font-semibold">{f.q}</span>
                          <i className={`fa-solid fa-chevron-down text-xs text-navy/40 transition-transform duration-300 no-print ${open ? 'rotate-180' : ''}`}></i>
                        </button>
                        <AnimatePresence initial={false}>
                          {open && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                              <p className="pb-4 text-navy/70 leading-relaxed"><Rich text={f.a} /></p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <div className="card flex flex-wrap items-center justify-between gap-4 !bg-vert-soft no-print">
              <div className="flex items-center gap-4"><span className="h-12 w-12 rounded-2xl bg-white text-vert flex items-center justify-center text-lg"><i className="fa-solid fa-headset"></i></span><div><div className="font-heading font-bold text-lg">Besoin d'un coup de main ?</div><p className="text-sm text-navy/60">Notre équipe répond à <a href="mailto:desirejeanivangrah@gmail.com" className="font-semibold text-bordeaux hover:underline">desirejeanivangrah@gmail.com</a>.</p></div></div>
              <button onClick={() => window.print()} className="btn-outline !py-2.5 text-sm"><i className="fa-solid fa-print"></i> Imprimer ce guide</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
