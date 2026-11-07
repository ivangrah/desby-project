import React from 'react';
import { Link } from 'react-router-dom';
import { FadeUp } from '../components/ui/Reveal';

const Section = ({ title, children }) => (
  <section className="space-y-3">
    <h2 className="font-heading text-xl font-bold text-navy">{title}</h2>
    <div className="space-y-2 text-sm leading-relaxed text-navy/75">{children}</div>
  </section>
);

export default function Legal() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12 lg:py-16">
      <FadeUp className="space-y-2 mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-bordeaux">Mentions légales</p>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-navy tracking-tight">Mentions légales</h1>
      </FadeUp>

      <div className="space-y-8">
        <Section title="Éditeur du site">
          <p><strong>Desby</strong> — plateforme de mise en relation entre clients et techniciens qualifiés.</p>
          <p>Siège : Abidjan, Côte d'Ivoire</p>
          <p>Email : <a href="mailto:contact@desby.ci" className="text-bordeaux font-semibold hover:underline">contact@desby.ci</a></p>
          <p>Téléphone : +225 07 00 00 00 00</p>
          <p>Directeur de la publication : GRAH Désiré Jean Ivan</p>
        </Section>

        <Section title="Hébergement">
          <p>Le site est hébergé par un prestataire cloud (serveurs situés en Europe et en Afrique de l'Ouest selon la disponibilité). Les données sont stockées de manière sécurisée.</p>
        </Section>

        <Section title="Propriété intellectuelle">
          <p>L'ensemble du contenu de Desby (textes, images, logos, code) est protégé par le droit d'auteur. Toute reproduction sans autorisation préalable est interdite.</p>
        </Section>

        <Section title="Données personnelles">
          <p>Le traitement des données personnelles est détaillé dans la <Link to="/privacy" className="text-bordeaux font-semibold hover:underline">politique de confidentialité</Link>.</p>
        </Section>

        <Section title="Contact">
          <p>Pour toute question : <a href="mailto:contact@desby.ci" className="text-bordeaux font-semibold hover:underline">contact@desby.ci</a>.</p>
        </Section>
      </div>

      <div className="mt-10 pt-6 border-t border-navy/10 text-sm">
        <Link to="/" className="text-bordeaux font-semibold hover:underline">← Retour à l'accueil</Link>
      </div>
    </div>
  );
}
