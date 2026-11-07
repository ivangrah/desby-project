import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

// « Alertes saisonnières » : un conseil chantier lié au mois courant (affichée en pilule)
const SEASONAL = [
  { title: 'Janvier', icon: 'fa-snowflake', tip: 'Saison sèche : pensez à l’étanchéité des réservoirs et aux moteurs de pompe avant l’usure.' },
  { title: 'Février', icon: 'fa-faucet-drip', tip: 'Surconsommation d’eau : faites contrôler votre installation avant la vague.' },
  { title: 'Mars', icon: 'fa-plant-wilt', tip: 'L’entretien de la climatisation ne s’improvise pas — filtres et gaz à vérifier.' },
  { title: 'Avril', icon: 'fa-leaf', tip: 'Avant les premières pluies : toiture, coffrets extérieurs et prises.' },
  { title: 'Mai', icon: 'fa-cloud-sun-rain', tip: 'Gouttières et joints : évitez les infiltrations avant les premières pluies.' },
  { title: 'Juin', icon: 'fa-cloud-showers-heavy', tip: 'Étanchéité et isolation électrique : la haute saison pluvieuse commence.' },
  { title: 'Juillet', icon: 'fa-droplet', tip: 'Citernes et réservoirs : le bon moment pour le traitement.' },
  { title: 'Août', icon: 'fa-bolt', tip: 'Orages : faites vérifier votre prise de terre avant la deuxième quinzaine.' },
  { title: 'Septembre', icon: 'fa-wind', tip: 'Fin des pluies : portes, ouvertures et petite maçonnerie à reprendre.' },
  { title: 'Octobre', icon: 'fa-sun', tip: 'Saison douce : idéale pour peinture et rénovation extérieure.' },
  { title: 'Novembre', icon: 'fa-gift', tip: 'Préparation des fêtes : électroménager et petits travaux avant les rassemblements.' },
  { title: 'Décembre', icon: 'fa-gift', tip: 'Fin d’année : les petits travaux avant les célébrations.' },
];

export default function SeasonalBanner() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  const tip = SEASONAL[new Date().getMonth()];
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        className="inline-flex items-center gap-2.5 max-w-full rounded-full border border-bordeaux/15 bg-sun-soft pl-3 pr-2 py-1.5 text-[11px] sm:text-xs text-navy/80"
        role="status"
      >
        <i className={`fa-regular ${tip.icon} text-bordeaux shrink-0`}></i>
        <span className="min-w-0 leading-snug"><strong className="font-bold">{tip.title}</strong> · <span className="hidden sm:inline">{tip.tip}</span><span className="sm:hidden">{tip.tip.split(' :')[0]}</span></span>
        <Link to="/search" aria-label="Voir les artisans" className="shrink-0 rounded-full bg-bordeaux text-white px-2.5 py-1 font-bold hover:bg-bordeaux-dark transition-colors">Voir</Link>
        <button onClick={() => setVisible(false)} className="shrink-0 h-6 w-6 rounded-full text-navy/40 hover:text-navy hover:bg-navy/5 flex items-center justify-center" aria-label="Masquer"><i className="fa-solid fa-xmark text-[10px]"></i></button>
      </motion.div>
    </AnimatePresence>
  );
}
