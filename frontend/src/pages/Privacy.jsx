import React from 'react';
import { Link } from 'react-router-dom';
import { FadeUp } from '../components/ui/Reveal';

const Section = ({ title, children }) => (
  <section className="space-y-3">
    <h2 className="font-heading text-xl font-bold text-navy">{title}</h2>
    <div className="space-y-2 text-sm leading-relaxed text-navy/75">{children}</div>
  </section>
);

export default function Privacy() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12 lg:py-16">
      <FadeUp className="space-y-2 mb-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-bordeaux">Confidentialité</p>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-navy tracking-tight">Politique de confidentialité</h1>
        <p className="text-sm text-navy/55">Dernière mise à jour : 7 novembre 2026</p>
      </FadeUp>

      <div className="space-y-8">
        <Section title="1. Qui sommes-nous">
          <p>Desby est une plateforme ivoirienne qui met en relation des clients avec des techniciens qualifiés (plombiers, électriciens, menuisiers, etc.) pour des interventions à domicile. L'éditeur est Desby, basé à Abidjan, Côte d'Ivoire (contact@desby.ci).</p>
        </Section>

        <Section title="2. Données que nous collectons">
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Compte</strong> : prénom, nom, email, téléphone, ville, photo de profil.</li>
            <li><strong>Artisans</strong> : bio, années d'expérience, domaines d'activité, zones d'intervention, tarifs, portfolio, disponibilités.</li>
            <li><strong>Réservations</strong> : description du besoin, adresse, date/heure, montant proposé.</li>
            <li><strong>Paiements</strong> : références de transaction, montants, statut (aucun numéro de carte n'est stocké).</li>
            <li><strong>Vérification d'identité (KYC)</strong> : copie de pièce d'identité, selfie, statut de vérification.</li>
            <li><strong>Contenus</strong> : messages, avis, notes, photos de réalisations.</li>
            <li><strong>Technique</strong> : adresse IP, type d'appareil, navigateur, pages visitées (à des fins de sécurité et d'amélioration).</li>
          </ul>
        </Section>

        <Section title="3. Finalités">
          <p>Vos données sont utilisées pour : créer et gérer votre compte, mettre en relation clients et artisans, traiter les réservations et paiements, vérifier l'identité des artisans, modérer les avis, envoyer des notifications et emails liés au service, prévenir la fraude et assurer la sécurité de la plateforme, et améliorer nos services.</p>
        </Section>

        <Section title="4. Base légale">
          <p>Le traitement repose sur l'exécution du contrat qui vous lie à Desby, sur votre consentement (case cochée à l'inscription) et sur nos intérêts légitimes (sécurité, prévention de la fraude, amélioration du service).</p>
        </Section>

        <Section title="5. Partage des données">
          <p>Vos données ne sont jamais vendues. Elles peuvent être partagées avec : les artisans/clients concernés par une réservation, nos prestataires techniques (hébergement, email, paiement) dans la limite nécessaire, et les autorités compétentes sur réquisition légale.</p>
          <p>Les numéros de téléphone des artisans ne sont jamais affichés publiquement : ils sont masqués et révélés uniquement après une réservation confirmée.</p>
        </Section>

        <Section title="6. Durée de conservation">
          <p>Les données de compte sont conservées tant que le compte est actif. En cas de suppression du compte, les données personnelles sont effacées ou anonymisées dans un délai raisonnable, sous réserve des obligations légales (facturation, comptabilité).</p>
        </Section>

        <Section title="7. Vos droits">
          <p>Vous pouvez à tout moment : accéder à vos données, les rectifier, demander leur suppression, vous opposer à certains traitements, et retirer votre consentement. Pour exercer ces droits, contactez-nous à <a href="mailto:contact@desby.ci" className="text-bordeaux font-semibold hover:underline">contact@desby.ci</a>.</p>
        </Section>

        <Section title="8. Sécurité">
          <p>Desby met en œuvre des mesures techniques et organisationnelles pour protéger vos données : chiffrement en transit (HTTPS), hachage des mots de passe (bcrypt), limitation des tentatives de connexion, contrôle d'accès par rôles, sauvegardes régulières.</p>
        </Section>

        <Section title="9. Cookies">
          <p>Desby utilise des cookies techniques indispensables au fonctionnement (session, authentification) et, le cas échéant, des cookies de mesure d'audience. Voir la <Link to="/cookies" className="text-bordeaux font-semibold hover:underline">politique cookies</Link>.</p>
        </Section>

        <Section title="10. Contact">
          <p>Pour toute question relative à cette politique, écrivez à <a href="mailto:contact@desby.ci" className="text-bordeaux font-semibold hover:underline">contact@desby.ci</a> ou par courrier à Desby, Abidjan, Côte d'Ivoire.</p>
        </Section>
      </div>

      <div className="mt-10 pt-6 border-t border-navy/10 text-sm">
        <Link to="/" className="text-bordeaux font-semibold hover:underline">← Retour à l'accueil</Link>
      </div>
    </div>
  );
}
