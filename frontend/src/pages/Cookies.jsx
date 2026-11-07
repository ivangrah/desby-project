import React from 'react';
import { Link } from 'react-router-dom';
import { FadeUp } from '../components/ui/Reveal';

const Section = ({ title, children }) => (
  <section className="space-y-3">
    <h2 className="font-heading text-xl font-bold text-navy">{title}</h2>
    <div className="space-y-2 text-sm leading-relaxed text-navy/75">{children}</div>
  </section>
);

export default function Cookies() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12 lg:py-16">
      <FadeUp className="space-y-2 mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-bordeaux">Cookies</p>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-navy tracking-tight">Politique cookies</h1>
      </FadeUp>

      <div className="space-y-8">
        <Section title="Qu'est-ce qu'un cookie ?">
          <p>Un cookie est un petit fichier texte déposé sur votre appareil lors de la visite d'un site. Il permet de mémoriser des informations (session, préférences).</p>
        </Section>

        <Section title="Cookies utilisés par Desby">
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Cookies techniques</strong> (indispensables) : session d'authentification, jeton JWT, préférences d'affichage. Sans eux, le service ne fonctionne pas.</li>
            <li><strong>Cookies de sécurité</strong> : protection CSRF, limitation des tentatives.</li>
            <li><strong>Cookies de mesure d'audience</strong> (optionnels) : statistiques anonymes de fréquentation, uniquement avec votre consentement.</li>
          </ul>
        </Section>

        <Section title="Gestion des cookies">
          <p>Vous pouvez à tout moment désactiver les cookies non essentiels depuis les paramètres de votre navigateur. La désactivation des cookies techniques peut empêcher certaines fonctionnalités de fonctionner.</p>
        </Section>

        <Section title="Durée de conservation">
          <p>Les cookies de session expirent à la fermeture du navigateur. Les cookies persistants sont conservés au maximum 12 mois.</p>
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
