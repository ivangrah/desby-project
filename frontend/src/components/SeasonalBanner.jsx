import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

// « Alertes saisonnières » : un conseil chantier lié au mois courant (IA/générale, mesurable)
const SEASONAL = [
  { title: 'Janvier', icon: 'fa-snowflake', tip: 'Démarrage de la grande saison sèche : pensez à l’étanchéité des réservoirs et aux moteurs de pompe avant l’usure.', category: 'Plomberie' },
  { title: 'Février', icon: 'fa-faucet-drip', tip: 'Factures d’eau en hausse en saison sèche : faites contrôler votre installation par un plombier agréé.', category: 'Plomberie' },
  { title: 'Mars', icon: 'fa-plant-wilt', tip: 'Pré-canicule : l’entretien de la climatisation ne s’improvise pas — filtres et gaz à vérifier.', category: 'Électricien' },
  { title: 'Avril', icon: 'fa-leaf', tip: 'Avant les premières pluies : vérifiez toiture, coffrets extérieurs et prises de courant.', category: 'Toit/ Couverture' },
  { title: 'Mai', icon: 'fa-cloud-sun-rain', tip: 'Période des premières pluies : gouttières, faïence, joints — évitez les infiltrations avant qu’elles ne touchent vos murs.', category: 'Toit / Couverture' },
  { title: 'Juin', icon: 'fa-cloud-showers-heavy', tip: 'Pleine saison pluvieuse : l’isolation électrique et l’évacuation des eaux sont prioritaires.', category: 'Électricien' },
  { title: 'Juillet', icon: 'fa-droplet', tip: 'Cœur des pluies : contrôle des citernes et réservoirs, et traitement des infiltrations.', category: 'Plomberie' },
  { title: 'Août', icon: 'fa-bolt', tip: 'Orages fréquents : faites vérifier votre mise à la terre avant la deuxième moitié du mois.', category: 'Électricien' },
  { title: 'Septembre', icon: 'fa-wind', tip: 'Fin des pluies : réinstallez vos portes/ouvertures et check-up général du bâtiment.', category: 'Menuiserie' },
  { title: 'Octobre', icon: 'fa-sun', tip: 'Saison douce : parfait pour les travaux de peinture et de rénovation extérieure.', category: 'Peintre' },
  { title: 'Novembre', icon: 'fa-snowflake', tip: 'Préparation des fêtes : entretien des gros électroménagers et petits travaux avant les rassemblements.', category: 'Électroménager' },
  { title: 'Décembre', icon: 'fa-gift', tip: 'Fin d’année : c’est le moment des petits travaux avant les congés — et des réparations urgentes.', category: 'Généraliste' },
];

export default function SeasonalBanner() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  const month = new Date().getMonth(); // 0–11
  const tip = SEASONAL[month];
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="relative border-b border-bordeaux/10 bg-sun-soft"
        role="status"
      >
        <div className="max-w-6xl mx-auto px-5 py-2.5 flex items-center gap-3 text-xs sm:text-sm text-navy/80">
          <i className={`fa-regular ${tip.icon} text-bordeaux`}></i>
          <p className="flex-1 min-w-0"><strong className="font-bold">{tip.title}</strong> · {tip.tip}</p>
          <Link to="/search" className="hidden sm:inline-flex rounded-full border border-bordeaux/30 px-3 py-1 font-bold text-bordeaux hover:bg-bordeaux hover:text-white transition-colors whitespace-nowrap">Voir les artisans</Link>
          <button onClick={() => setVisible(false)} className="h-6 w-6 rounded-full text-navy/40 hover:text-navy hover:bg-navy/5 flex items-center justify-center" aria-label="Masquer"><i className="fa-solid fa-xmark text-[10px]"></i></button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
