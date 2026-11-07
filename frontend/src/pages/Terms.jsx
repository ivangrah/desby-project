import React from 'react';
import { Link } from 'react-router-dom';
import { FadeUp } from '../components/ui/Reveal';

const Section = ({ title, children }) => (
  <section className="space-y-3">
    <h2 className="font-heading text-xl font-bold text-navy">{title}</h2>
    <div className="space-y-2 text-sm leading-relaxed text-navy/75">{children}</div>
  </section>
);

export default function Terms() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12 lg:py-16">
      <FadeUp className="space-y-2 mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-bordeaux">Conditions</p>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-navy tracking-tight">Conditions générales d'utilisation (CGU)</h1>
        <p className="text-sm text-navy/55">Dernière mise à jour : 7 novembre 2026</p>
      </FadeUp>

      <div className="space-y-8">
        <Section title="1. Objet">
          <p>Les présentes CGU régissent l'utilisation de la plateforme Desby, qui met en relation des clients avec des techniciens qualifiés pour des interventions à domicile en Côte d'Ivoire.</p>
        </Section>

        <Section title="2. Acceptation">
          <p>En créant un compte ou en utilisant Desby, vous acceptez sans réserve les présentes CGU. Si vous n'acceptez pas ces conditions, vous ne devez pas utiliser la plateforme.</p>
        </Section>

        <Section title="3. Inscription et compte">
          <p>L'inscription est gratuite pour les clients. Les artisans créent un profil professionnel soumis à validation par nos équipes (vérification d'identité KYC). Vous êtes responsable de la confidentialité de vos identifiants et de toute activité réalisée sous votre compte.</p>
        </Section>

        <Section title="4. Services proposés">
          <ul className="list-disc pl-5 space-y-1">
            <li>Recherche et comparaison de techniciens vérifiés.</li>
            <li>Réservation en ligne et messagerie intégrée.</li>
            <li>Devis détaillés et facturation.</li>
            <li>Paiement sécurisé par escrow (Mobile Money via Genius Pay).</li>
            <li>Avis et notation après intervention.</li>
            <li>Abonnements pour les artisans (offres Free, Pro, Premium).</li>
          </ul>
        </Section>

        <Section title="5. Engagements de l'utilisateur">
          <p>Vous vous engagez à fournir des informations exactes, à ne pas usurper l'identité d'autrui, à ne pas utiliser la plateforme à des fins illicites, et à respecter les autres utilisateurs. Les avis doivent être honnêtes et fondés sur une expérience réelle.</p>
        </Section>

        <Section title="6. Engagements de l'artisan">
          <p>L'artisan s'engage à fournir des services de qualité, à respecter les rendez-vous, à ne pas facturer de frais non convenus, et à maintenir ses informations à jour. Desby se réserve le droit de suspendre tout profil en cas de manquement.</p>
        </Section>

        <Section title="7. Paiements et escrow">
          <p>Les paiements sont bloqués en escrow jusqu'à la clôture de la prestation. En cas de litige, Desby peut intervenir pour arbitrer. Les frais de service sont précisés sur la page des offres.</p>
        </Section>

        <Section title="8. Responsabilité">
          <p>Desby met en relation clients et artisans mais n'est pas partie au contrat de prestation. Desby ne garantit pas la qualité des interventions et décline toute responsabilité en cas de dommage résultant de l'intervention d'un artisan, sauf faute prouvée de la plateforme.</p>
        </Section>

        <Section title="9. Suspension et résiliation">
          <p>Desby peut suspendre ou supprimer un compte en cas de violation des CGU, de fraude, de comportement abusif ou de non-paiement. Vous pouvez supprimer votre compte à tout moment en nous contactant.</p>
        </Section>

        <Section title="10. Modification des CGU">
          <p>Desby peut modifier les présentes CGU. Les utilisateurs seront informés des changements importants. La poursuite de l'utilisation vaut acceptation des nouvelles conditions.</p>
        </Section>

        <Section title="11. Droit applicable">
          <p>Les présentes CGU sont régies par le droit ivoirien. Tout litige relève de la compétence des tribunaux d'Abidjan, Côte d'Ivoire.</p>
        </Section>

        <Section title="12. Contact">
          <p>Pour toute question : <a href="mailto:contact@desby.ci" className="text-bordeaux font-semibold hover:underline">contact@desby.ci</a>.</p>
        </Section>
      </div>

      <div className="mt-10 pt-6 border-t border-navy/10 text-sm">
        <Link to="/" className="text-bordeaux font-semibold hover:underline">← Retour à l'accueil</Link>
      </div>
    </div>
  );
}
