import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FadeUp } from '../components/ui/Reveal';
import { Sticker } from '../components/ui/Sticker';
import { getCategoryIcon } from '../utils/iconHelper';
// Petits autocollants de marque éparpillés sur la page
import plumber3d from '../assets/plumber-3d.png';
import toolsHelmet from '../assets/tools-helmet-badge.png';

// ─────────────────────────────────────────────────────────────────────────────
// Utilitaires
// ─────────────────────────────────────────────────────────────────────────────
const norm = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Familles de métiers (déduites du nom : fonctionne aussi pour les catégories ajoutées plus tard)
const GROUPS = [
  { key: 'bat',  label: 'Bâtiment & maison', icon: 'fa-house-chimney', re: /plomb|electric|menuis|macon|peint|climat|serrur|carrel|toit|vitr|bricol|platr|soudur/ },
  { key: 'ext',  label: 'Extérieur',          icon: 'fa-tree',          re: /jardin|paysag|piscin|elagu/ },
  { key: 'auto', label: 'Auto & moto',        icon: 'fa-car',           re: /mecan|auto|moto|vulcan|carross/ },
  { key: 'serv', label: 'Services & mode',    icon: 'fa-scissors',      re: /couturi|pressing|nettoy|coiff|traiteur|livrais|demenag|tailleur|beaute/ },
];
const groupOf = (name) => (GROUPS.find((g) => g.re.test(norm(name))) || { key: 'autre' }).key;

// ─────────────────────────────────────────────────────────────────────────────
// 1. Rangée statique des métiers (scroll si débordement, pas d'auto-scroll)
// ─────────────────────────────────────────────────────────────────────────────
function TradeMarquee({ categories }) {
  return (
    <section className="bg-transparent border-b border-navy/5" aria-label="Métiers disponibles">
      <FadeUp className="max-w-6xl mx-auto px-6 py-8 flex flex-wrap justify-center gap-2.5 relative z-10">
        {categories.slice(0, 12).map((c) => (
          <Link
            key={c.id}
            to={`/search?category_id=${c.id}`}
            className="inline-flex items-center gap-2 rounded-full border border-navy/10 px-4 py-2 text-sm font-semibold text-navy hover:border-bordeaux hover:text-bordeaux transition-colors duration-200"
          >
            {getCategoryIcon(c.icon)}
            <span>{c.name}</span>
          </Link>
        ))}
      </FadeUp>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Chiffres clés (statiques)
// ─────────────────────────────────────────────────────────────────────────────
function StatCards({ trades, artisans }) {
  const stats = [
    { value: trades, label: 'métiers couverts', icon: 'fa-toolbox' },
    { value: artisans, label: 'techniciens actifs', icon: 'fa-user-check' },
    { value: '0 FCFA', label: 'de frais pour les clients', icon: 'fa-hand-holding-heart' },
    { value: 4, label: "étapes simples", icon: 'fa-route', render: 'étapes' },
  ];

  return (
    <section className="bg-transparent relative" aria-label="Desby en chiffres">
      <Sticker src={toolsHelmet} className="hidden lg:block top-10 right-[2%] w-36" rotate={6} />
      <FadeUp className="max-w-6xl mx-auto px-6 pb-4 grid grid-cols-2 lg:grid-cols-4 gap-8 relative z-10">
        {stats.map((s) => (
          <div key={s.label} className="py-6 border-t-2 border-bordeaux/20">
            <i className={`fa-solid ${s.icon} text-bordeaux`} aria-hidden />
            <div className="mt-2 font-heading text-4xl font-extrabold text-navy leading-none">
              {s.value}
            </div>
            <div className="text-sm text-navy/65 font-medium mt-2">{s.label}</div>
          </div>
        ))}
      </FadeUp>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Explorateur de métiers : recherche, familles, tri, cartes sobres
// ─────────────────────────────────────────────────────────────────────────────
function CategoryCard({ cat, popular }) {
  const count = cat.artisans_count || 0;
  return (
    <Link
      to={`/search?category_id=${cat.id}`}
      aria-label={`${cat.name} : ${count} technicien${count > 1 ? 's' : ''} actif${count > 1 ? 's' : ''}`}
      className="group brand-card relative flex h-52 flex-col justify-between overflow-hidden rounded-2xl border border-navy/10 p-6 hover:border-bordeaux/40 hover:shadow-lg hover:-translate-y-1 transition-all duration-200 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-bordeaux/40"
    >
      {/* En-tête : icône + badge de statut */}
      <div className="flex items-start justify-between">
        <span className="icon-orb h-11 w-11 bg-white text-xl">
          {getCategoryIcon(cat.icon)}
        </span>
        {popular ? (
          <span className="text-[10px] font-extrabold uppercase tracking-wider rounded-full bg-bordeaux text-white px-2.5 py-1">
            Populaire
          </span>
        ) : count > 0 ? (
          <span className="text-[10px] font-bold text-vert">Disponible</span>
        ) : (
          <span className="text-[10px] font-bold text-navy/45">Bientôt</span>
        )}
      </div>

      {/* Corps : titre + méta */}
      <div className="space-y-1.5">
        <h3 className="font-heading text-lg font-bold text-navy leading-tight">{cat.name}</h3>
        <p className="text-sm text-navy/60">
          {count} professionnel{count > 1 ? 's' : ''} inscrit{count > 1 ? 's' : ''}
        </p>
      </div>

      {/* Séparateur + appel à l'action au survol */}
      <div className="pt-4 border-t border-navy/10 flex items-center justify-between">
        <span className="text-xs font-semibold text-bordeaux opacity-100 md:opacity-0 md:-translate-x-1 group-hover:opacity-100 md:group-hover:translate-x-0 group-focus-visible:opacity-100 transition-all duration-200">
          Voir les profils <i className="fa-solid fa-arrow-right text-[10px] ml-1" aria-hidden />
        </span>
      </div>
    </Link>
  );
}

function TradesExplorer({ categories }) {
  const [group, setGroup] = useState('all');
  const [showAll, setShowAll] = useState(false);

  const groups = useMemo(() => {
    const counts = {};
    categories.forEach((c) => { const k = groupOf(c.name); counts[k] = (counts[k] || 0) + 1; });
    const list = GROUPS.filter((g) => counts[g.key]).map((g) => ({ ...g, n: counts[g.key] }));
    if (counts.autre) list.push({ key: 'autre', label: 'Autres', icon: 'fa-ellipsis', n: counts.autre });
    return list;
  }, [categories]);

  const topId = useMemo(() => {
    const best = [...categories].sort((a, b) => (b.artisans_count || 0) - (a.artisans_count || 0))[0];
    return best && best.artisans_count > 0 ? best.id : null;
  }, [categories]);

  // Popularité d'abord, puis ordre alphabétique
  const shown = useMemo(() => categories
    .filter((c) => (group === 'all' || groupOf(c.name) === group))
    .sort((a, b) => (b.artisans_count || 0) - (a.artisans_count || 0) || a.name.localeCompare(b.name, 'fr')),
  [categories, group]);

  const reset = () => setGroup('all');
  // Par défaut, uniquement les 4 premiers métiers ; le reste se déplie avec
  // « Voir plus ». Filtre actif (famille choisie) : tous les résultats sont montrés.
  const PREVIEW_COUNT = 4;
  const filtering = group !== 'all';
  const visible = (showAll || filtering) ? shown : shown.slice(0, PREVIEW_COUNT);
  const pill = (active) =>
    `rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-bordeaux/40 ${
      active ? 'bg-bordeaux text-white' : 'bg-white border border-navy/15 text-navy/75 hover:text-navy'
    }`;

  return (
    <section id="metiers" className="relative overflow-hidden brand-surface-bordeaux bg-bordeaux">
      <Sticker src={plumber3d} className="hidden lg:block bottom-8 right-[3%] w-36" rotate={-6} />
      <FadeUp className="max-w-6xl mx-auto px-6 py-20 lg:py-24 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-3 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Nos corps de métier</p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Un spécialiste pour chaque besoin de la maison
            </h2>
          </div>
          <Link to="/search" className="btn-outline self-start md:self-auto">
            Tous les techniciens
          </Link>
        </div>

        {/* Familles de métiers : pilules sur une seule rangée aérée */}
        {groups.length > 1 && (
          <div className="flex flex-wrap gap-2.5 mb-10" role="group" aria-label="Familles de métiers">
            {[{ key: 'all', label: 'Tous', n: categories.length }, ...groups].map((g) => (
              <button key={g.key} type="button" onClick={() => setGroup(g.key)} aria-pressed={group === g.key} className={pill(group === g.key)}>
                {g.label}
                <span className={`ml-1.5 text-xs font-medium ${group === g.key ? 'text-white/70' : 'text-navy/45'}`}>{g.n}</span>
              </button>
            ))}
          </div>
        )}

        {/* Grille */}
        {categories.length === 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => <div key={i} className="h-52 rounded-2xl bg-white/80 animate-pulse" />)}
          </div>
        ) : shown.length === 0 ? (
          <div className="flex flex-col items-center text-center rounded-2xl border border-dashed border-navy/15 bg-white py-16 px-6 space-y-3">
            <div className="font-heading text-lg font-bold text-navy">Aucun métier dans cette famille</div>
            <p className="text-sm text-navy/60 max-w-sm">Essayez un autre mot, ou parcourez tous les techniciens disponibles.</p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button type="button" onClick={reset} className="btn-outline">Réinitialiser</button>
              <Link to="/search" className="btn-primary">Voir tous les techniciens</Link>
            </div>
          </div>
        ) : (
          <>
            {/* Grille sans cascade animée : les cartes ajoutées par « Voir plus »
                doivent être immédiatement visibles (un stagger ne relance pas
                sa dernière animation pour les items montés après coup). */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {visible.map((cat) => (
                <CategoryCard key={cat.id} cat={cat} popular={cat.id === topId} />
              ))}
            </div>
            {shown.length > PREVIEW_COUNT && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAll((v) => !v)}
                  aria-expanded={showAll}
                  className="btn-outline"
                >
                  {showAll ? 'Voir moins' : `Voir plus (${shown.length - PREVIEW_COUNT})`}
                  <i className={`fa-solid ${showAll ? 'fa-chevron-up' : 'fa-chevron-down'} text-xs`} aria-hidden />
                </button>
              </div>
            )}
          </>
        )}
      </FadeUp>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function TradesSection({ categories, totalArtisans }) {
  return (
    <>
      <TradeMarquee categories={categories} />
      <StatCards trades={categories.length} artisans={totalArtisans} />
      <TradesExplorer categories={categories} />
    </>
  );
}
