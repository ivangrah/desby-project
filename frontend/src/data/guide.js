// Contenu du guide d'utilisation. Chaque section : id, icône, titre, résumé, étapes, astuces, lien vers l'écran concerné.
// Rédigé d'après les fonctionnalités réelles de l'application : à mettre à jour si une fonction change.

export const GUIDES = {
  /* ======================================================================== CLIENT */
  client: {
    title: 'Guide du client',
    subtitle: 'Trouvez le bon technicien, réservez, négociez le prix et gardez vos meilleurs contacts, étape par étape.',
    icon: 'fa-user',
    quickstart: [
      { label: 'Créer mon compte et ajouter ma photo', to: '/dashboard/profile' },
      { label: 'Trouver un technicien près de chez moi', to: '/search' },
      { label: 'Envoyer ma première demande de réservation', to: '/search' },
      { label: 'Noter le technicien après l\'intervention', to: '/dashboard/bookings' },
      { label: '🧪 Mode démo : tester les fonctionnalités', to: '/dashboard/bookings', description: 'Commande : `desby:demo {tracking|escrow|dispute|reset} --booking=<id>`' },
    ],
    sections: [
      {
        id: 'premiers-pas', icon: 'fa-door-open', title: 'Premiers pas',
        summary: 'Créer votre compte et sécuriser l’accès.',
        steps: [
          'Cliquez sur « S’inscrire » puis choisissez **Je suis un client**.',
          'Renseignez nom, email, téléphone au format **+225 suivi de 10 chiffres** et un mot de passe (8 caractères minimum avec majuscule, minuscule, chiffre et symbole).',
          'Vous êtes connecté tout de suite. Ajoutez une photo dans **Mon profil** : les techniciens répondent plus volontiers aux profils complets.',
          'Mot de passe oublié ? Sur la page de connexion, « Mot de passe oublié ? » vous envoie un lien valable **60 minutes**.',
        ],
        tips: ['Utilisez une adresse email que vous consultez : c’est par là que passent la réinitialisation du mot de passe et certains messages importants.'],
        link: { label: 'Mon profil', to: '/dashboard/profile' },
      },
      {
        id: 'trouver', icon: 'fa-magnifying-glass', title: 'Trouver un technicien',
        summary: 'Recherche par métier, ville, note et expérience.',
        steps: [
          'Depuis l’accueil ou **Trouver un technicien**, choisissez un métier et une commune, puis « Rechercher ».',
          'Affinez avec les filtres : **note minimale**, **expérience**, **techniciens vérifiés uniquement**, et le tri (recommandé, meilleures notes, expérience, tarif).',
          'Ouvrez une fiche pour voir la présentation, le **portfolio** de réalisations, les tarifs, les disponibilités et les **avis** des autres clients.',
          'Cliquez sur le **cœur** pour garder le technicien dans vos favoris, ou sur **Partager** pour envoyer sa fiche.',
        ],
        tips: ['Le badge « Vérifié » signifie que l’équipe Desby a validé le dossier du technicien. Les profils mis en avant (Premium, Pro) apparaissent en premier.'],
        link: { label: 'Chercher un technicien', to: '/search' },
      },
      {
        id: 'reserver', icon: 'fa-calendar-check', title: 'Réserver une intervention',
        summary: 'Choisir un créneau libre et décrire votre besoin.',
        steps: [
          'Sur la fiche du technicien, cliquez sur **Réserver**.',
          'Choisissez une **date** : les **créneaux libres de 2 h** s’affichent. Les créneaux grisés sont déjà pris ou hors planning.',
          'Indiquez l’**adresse complète**, décrivez le problème (10 caractères minimum) et, si vous le souhaitez, un **budget indicatif**.',
          'Envoyez : le technicien est notifié et répond. Suivez l’avancement dans **Mes réservations**.',
        ],
        tips: [
          'Statuts : **En attente** → **Confirmée** (le technicien accepte) → **En cours** (travaux démarrés) → **Terminée**. Une demande peut aussi être **Annulée**.',
          'Le nombre de demandes ouvertes en même temps dépend de votre formule (voir « Mon abonnement »).',
        ],
        link: { label: 'Mes réservations', to: '/dashboard/bookings' },
      },
      {
        id: 'negocier', icon: 'fa-tag', title: 'Négocier le prix',
        summary: 'Proposer un montant et recevoir une réponse claire.',
        steps: [
          'Sur la fiche du technicien, cliquez sur **Proposer un prix**, ou sur le bouton **Prix** dans la messagerie.',
          'Saisissez votre montant en FCFA, ajoutez un petit message et choisissez la **réservation concernée** (ou une discussion libre si vous n’avez pas encore réservé).',
          'Le technicien peut **accepter**, **refuser** ou **contre-proposer**. Une nouvelle offre remplace la précédente.',
          'Quand une offre liée à une réservation est **acceptée**, le prix de la réservation est mis à jour automatiquement.',
        ],
        tips: ['Le tarif habituel du technicien est rappelé dans la fenêtre : restez dans une fourchette réaliste pour avoir une réponse rapide.', 'Le nombre d’offres par mois dépend de votre formule.'],
        link: { label: 'Ma messagerie', to: '/dashboard/messages' },
      },
      {
        id: 'messagerie', icon: 'fa-comments', title: 'La messagerie',
        summary: 'Échanger avec un technicien, envoyer des photos.',
        steps: [
          'Ouvrez **Messagerie** puis **Nouvelle discussion** : vos contacts apparaissent en premier, vous pouvez aussi chercher un technicien par nom, métier ou ville.',
          'Joignez une photo du problème ou un document avec le **trombone** (jpg, png, webp ou pdf, 5 Mo maximum).',
          'Un compteur rouge signale les messages non lus ; les coches indiquent quand le technicien a lu votre message.',
        ],
        tips: ['Envoyer une photo du problème permet souvent au technicien de vous donner un prix plus précis dès le premier échange.'],
        link: { label: 'Ouvrir la messagerie', to: '/dashboard/messages' },
      },
      {
        id: 'terminer', icon: 'fa-flag-checkered', title: 'Terminer et noter',
        summary: 'Clôturer l’intervention et laisser un avis.',
        steps: [
          'Quand les travaux sont faits, ouvrez **Mes réservations** et cliquez sur **Terminer**.',
          'Donnez une **note globale** et notez la ponctualité, la qualité, le rapport qualité-prix et la communication. Ajoutez un commentaire.',
          'Publiez : l’avis est visible sur la fiche du technicien, qui peut y répondre. Vous ne pouvez noter **qu’une fois** par intervention.',
        ],
        tips: ['Après votre avis, le technicien rejoint automatiquement **Mes contacts** : vous pourrez le rappeler en un clic.'],
        link: { label: 'Mes réservations', to: '/dashboard/bookings' },
      },
      {
        id: 'contacts', icon: 'fa-address-book', title: 'Mes contacts et favoris',
        summary: 'Retrouver facilement les techniciens de confiance.',
        steps: [
          '**Mes contacts** liste les techniciens avec qui un marché a été conclu et noté, avec le nombre de marchés, leur note et la date du dernier.',
          '**Réserver à nouveau** ouvre directement la fenêtre de réservation du technicien. Le bouton message l’ouvre dans la messagerie.',
          '**Mes favoris** garde les techniciens qui vous plaisent, même sans marché conclu.',
        ],
        tips: ['Vous pouvez retirer quelqu’un de vos contacts : cela ne change rien pour le technicien.'],
        link: { label: 'Mes contacts', to: '/dashboard/contacts' },
      },
      {
        id: 'abonnement', icon: 'fa-crown', title: 'Mon abonnement',
        summary: 'Essentiel, Plus ou Premium : limites et avantages.',
        steps: [
          'Ouvrez **Mon abonnement** pour voir votre formule, votre utilisation (favoris, demandes ouvertes, offres de prix du mois) et les offres disponibles.',
          'Pour changer de formule ou renouveler, cliquez sur le bouton de l’offre puis **Payer** : vous êtes redirigé vers le guichet sécurisé Genius Pay (Orange Money, MTN, Moov, Wave…).',
          'Le paiement est **ponctuel** : aucun prélèvement automatique. Vos jours restants sont **reportés** si vous changez de formule.',
          'Vos factures PDF sont disponibles au même endroit. Vous pouvez **résilier** à tout moment : vos avantages restent actifs jusqu’à l’échéance.',
        ],
        tips: ['Les clients Plus et Premium ont un badge « Client Premium » visible des techniciens, qui répondent en priorité.'],
        link: { label: 'Mon abonnement', to: '/dashboard/subscription' },
      },
      {
        id: 'notifications', icon: 'fa-bell', title: 'Notifications et compte',
        summary: 'Ne rien manquer et gérer vos informations.',
        steps: [
          'La **cloche** en haut à droite signale les réponses des techniciens, les offres de prix, les rappels d’abonnement et les annonces de Desby.',
          'Cliquez sur une notification pour aller directement à l’écran concerné.',
          'Les **bandeaux d’annonce** affichés en haut de page viennent de l’équipe Desby ; vous pouvez les fermer.',
          'Changez votre photo, votre nom ou votre ville dans **Mon profil**. Le numéro de téléphone ne se modifie pas : contactez le support si besoin.',
        ],
        tips: [],
        link: { label: 'Mon profil', to: '/dashboard/profile' },
      },
      {
        id: 'payer', icon: 'fa-shield-halved', title: 'Payer une intervention en toute sécurité',
        summary: 'Paiement sécurisé : les fonds sont bloqués jusqu’à ce que vous validiez la fin des travaux.',
        steps: [
          'Une fois que le technicien a **accepté** votre demande et que le statut est **Confirmée** (ou **En cours**), ouvrez **Mes réservations**.',
          'Cliquez sur le bouton **« Payer l’intervention »** à côté de la réservation concernée.',
          'Vous êtes redirigé vers le guichet de paiement sécurisé Genius Pay (Orange Money, MTN, Moov, Wave…).',
          'Après le paiement, le montant est **bloqué en séquestre** : il n’est pas encore versé au technicien.',
        ],
        tips: [
          'Le technicien ne reçoit l’argent que quand vous cliquez sur **« Valider & libérer les fonds »** une fois les travaux terminés et validés.',
          'Si le paiement est déjà bloqué, vous voyez aussi **« Signaler un défaut »** si les travaux ne vous conviennent pas.',
        ],
        link: { label: 'Mes réservations', to: '/dashboard/bookings' },
      },
      {
        id: 'suivi', icon: 'fa-location-dot', title: 'Suivre le technicien en direct',
        summary: 'Localisation et heure d’arrivée estimée, comme un VTC.',
        steps: [
          'Dès que le technicien clique sur **« Démarrer »** pour une intervention confirmée, il active la géolocalisation et annonce son heure d’arrivée estimée.',
          'Vous recevez une notification et un **bandeau « Votre artisan est en route »** s’affiche sur votre tableau de bord et dans « Mes réservations ».',
          'La position et l’ETA sont rafraîchies automatiquement toutes les **30 secondes**.',
          'Pour aider le technicien à trouver votre domicile, cliquez sur **« Partager ma position »** dans « Mes réservations » : votre position GPS lui est envoyée. Vous pouvez la mettre à jour à tout moment si vous déménagez ou si le technicien a du mal à vous localiser.',
        ],
        tips: [
          'Le technicien doit accepter la géolocalisation sur son téléphone pour que vous voyiez sa position.',
          'Vous pouvez aussi partager votre position : le technicien la voit sur son tableau de bord.',
          'Si aucun bandeau n’apparaît, l’intervention n’a pas encore été démarrée par le technicien.',
        ],
        link: { label: 'Mes réservations', to: '/dashboard/bookings' },
      },
      {
        id: 'garantie', icon: 'fa-shield', title: 'Garantie « Satisfait ou Refait » (30 jours)',
        summary: 'Si les travaux ne vous conviennent pas, faites jouer la garantie.',
        steps: [
          'Une fois l’intervention **terminée** et le paiement en séquestre (statut « fonds bloqués »), vous avez deux boutons dans « Mes réservations » :',
          ' **« Valider & libérer les fonds »** si tout vous convient : le technicien est payé.',
          ' **« Signaler un défaut »** si les travaux ont un problème : un **litige** est ouvert.',
        ],
        tips: [
          'La garantie court **30 jours** après l’intervention.',
          'Un litige est traité par l’administrateur Desby : il peut décider d’un **remboursement** ou d’une **reprise par un autre artisan à frais de la plateforme**.',
        ],
        link: { label: 'Mes réservations', to: '/dashboard/bookings' },
      },
      {
        id: 'fidelite', icon: 'fa-medal', title: 'Programme de fidélité',
        summary: 'Plus vous faites intervenir des techniciens, plus vous économisez.',
        steps: [
          'Chaque intervention **terminée** compte pour votre palier de fidélité.',
          '**3 interventions** → **« Client fidèle »** : **-5 %** sur toutes les formules payantes (abonnement client ou technicien).',
          '**10 interventions** → **« Client VIP »** : **-10 %** sur toutes les formules payantes.',
        ],
        tips: [
          'Votre palier, votre remise et votre progression s’affichent dans **« Mon abonnement »** et sur la carte « Programme de fidélité » de votre tableau de bord.',
          'La remise est appliquée automatiquement au moment du paiement de votre formule.',
        ],
        link: { label: 'Mon abonnement', to: '/dashboard/subscription' },
      },
    ],
    faq: [
      { q: 'Pourquoi ne puis-je pas envoyer une nouvelle demande ?', a: 'Vous avez atteint le nombre de demandes ouvertes autorisé par votre formule. Terminez ou annulez une demande, ou passez à une formule supérieure dans « Mon abonnement ».' },
      { q: 'Le technicien a refusé ma demande, que faire ?', a: 'Le motif du refus s’affiche sur la réservation. Choisissez un autre créneau ou un autre technicien : votre demande refusée ne compte plus dans vos demandes ouvertes.' },
      { q: 'Comment annuler une réservation ?', a: 'Dans « Mes réservations », cliquez sur Annuler et indiquez un motif. Vous pouvez annuler tant que l’intervention n’est pas en cours ou terminée.' },
      { q: 'Je ne trouve pas un technicien que je connais.', a: 'Seuls les techniciens dont le dossier a été validé sont visibles. Essayez la recherche par nom, ou demandez-lui de finaliser son profil.' },
      { q: 'Comment payer une intervention ?', a: 'Ouvrez « Mes réservations » sur une réservation confirmée et cliquez sur « Payer l’intervention ». Le montant est bloqué en séquestre jusqu’à ce que vous validiez la fin des travaux.' },
      { q: 'Que faire si je ne suis pas satisfait des travaux ?', a: 'Cliquez sur « Signaler un défaut » dans « Mes réservations » (intervention terminée, paiement bloqué). Un litige est ouvert et l’administrateur Desby peut vous rembourser ou faire reprendre les travaux par un autre artisan.' },
      { q: 'Comment fonctionne la fidélité ?', a: 'À partir de 3 interventions terminées, vous êtes « Client fidèle » (-5 %). À 10, vous êtes « Client VIP » (-10 %). La remise s’applique automatiquement sur vos formules payantes.' },
      { q: 'Mon paiement d’abonnement n’apparaît pas.', a: 'La confirmation peut prendre quelques minutes. L’écran « Mon abonnement » indique « Paiement en attente » et se met à jour tout seul. Au-delà de 24 h, contactez le support avec la référence du paiement.' },
      { q: 'Comment supprimer mon compte ?', a: 'Écrivez au support (desirejeanivangrah@gmail.com) depuis l’adresse de votre compte : un administrateur effectuera la suppression.' },
    ],
  },

  /* ======================================================================= ARTISAN */
  artisan: {
    title: 'Guide du technicien',
    subtitle: 'Soignez votre profil, recevez des demandes, négociez et fidélisez vos clients.',
    icon: 'fa-screwdriver-wrench',
    quickstart: [
      { label: 'Compléter mon profil : photo, métiers, zones, tarifs', to: '/artisan/dashboard/profile' },
      { label: 'Ajouter ma première réalisation au portfolio', to: '/artisan/dashboard/portfolio' },
      { label: 'Définir mes disponibilités', to: '/artisan/dashboard/availability' },
      { label: 'Répondre à ma première demande', to: '/artisan/dashboard/bookings' },
      { label: '🧪 Mode démo : tester les fonctionnalités', to: '/artisan/dashboard/bookings', description: 'Commande : `desby:demo {tracking|escrow|dispute|reset} --booking=<id>`' },
    ],
    sections: [
      {
        id: 'inscription', icon: 'fa-user-plus', title: 'Inscription et validation',
        summary: 'Votre profil est visible après approbation.',
        steps: [
          'Inscrivez-vous en choisissant **Je suis un technicien** : identité, coordonnées, métiers, années d’expérience et présentation.',
          'Votre dossier est **examiné par l’équipe Desby**. Un bandeau « profil en cours de validation » s’affiche tant qu’il n’est pas approuvé.',
          'Vous recevez une **notification** dès l’approbation (ou le refus). Une fois approuvé, vous apparaissez dans les recherches avec le badge « Vérifié ».',
        ],
        tips: ['Un dossier complet (photo, biographie, métiers, portfolio) est validé plus vite et inspire davantage confiance.'],
        link: { label: 'Mon tableau de bord', to: '/artisan/dashboard' },
      },
      {
        id: 'profil', icon: 'fa-id-card', title: 'Compléter son profil',
        summary: 'Photo, métiers, zones d’intervention et tarifs.',
        steps: [
          'Dans **Mon profil**, ajoutez votre **photo** (jpg, png ou webp, 2 Mo maximum).',
          'Sélectionnez vos **métiers** (au moins un), renseignez votre ville, votre expérience et votre **fourchette de tarifs**.',
          'Ajoutez vos **zones d’intervention** : tapez une commune puis Entrée. Vous pouvez en ajouter plusieurs.',
          'Rédigez une **biographie** claire : parcours, spécialités, manière de travailler.',
        ],
        tips: ['La carte « Complétez votre profil » du tableau de bord vous montre ce qu’il reste à faire.'],
        link: { label: 'Mon profil', to: '/artisan/dashboard/profile' },
      },
      {
        id: 'portfolio', icon: 'fa-images', title: 'Le portfolio',
        summary: 'Montrez vos plus belles réalisations.',
        steps: [
          'Ouvrez **Mon portfolio** puis **Ajouter**.',
          'Choisissez jusqu’à **6 photos** (4 Mo maximum chacune), donnez un titre, le métier concerné et une description.',
          'Publiez : la réalisation apparaît sur votre fiche, avec une galerie plein écran pour les clients.',
          'Survolez une réalisation pour la **supprimer**.',
        ],
        tips: ['Le nombre de réalisations dépend de votre formule (3 en gratuit). La jauge « Utilisation » indique ce qu’il vous reste.', 'Des photos nettes, avant/après et bien éclairées augmentent nettement les demandes.'],
        link: { label: 'Mon portfolio', to: '/artisan/dashboard/portfolio' },
      },
      {
        id: 'disponibilites', icon: 'fa-clock', title: 'Vos disponibilités',
        summary: 'Les clients ne réservent que sur vos créneaux libres.',
        steps: [
          'Dans **Disponibilités**, activez les jours où vous travaillez et réglez l’heure de début et de fin.',
          'Enregistrez : le planning est découpé en **créneaux de 2 heures** proposés aux clients.',
          'Un créneau déjà réservé (en attente, confirmé ou en cours) disparaît automatiquement : pas de double réservation.',
        ],
        tips: ['Sans planning défini, les clients peuvent réserver de 8 h à 18 h tous les jours. Définissez le vôtre pour éviter les surprises.'],
        link: { label: 'Mes disponibilités', to: '/artisan/dashboard/availability' },
      },
      {
        id: 'demandes', icon: 'fa-envelope-open-text', title: 'Traiter les demandes',
        summary: 'Accepter, refuser, démarrer : le parcours d’une intervention.',
        steps: [
          'Chaque nouvelle demande vous **notifie** et apparaît dans **Mes demandes** (adresse, description, date, budget du client).',
          '**Accepter** : confirmez le tarif convenu (vous pouvez l’ajuster). Le client est prévenu.',
          '**Refuser** : indiquez un motif, visible par le client.',
          'Le jour J, cliquez sur **Démarrer**. À la fin des travaux, c’est le **client** qui marque l’intervention comme terminée puis vous note.',
        ],
        tips: ['Un badge « Client Premium » signale les clients abonnés : répondre en priorité améliore votre taux de réactivité.', 'Un badge « Client fidèle » ou « Client VIP » indique que le client est régulier sur Desby : il mérite une attention particulière.', 'Répondre vite augmente aussi votre taux d’acceptation visible dans vos statistiques.'],
        link: { label: 'Mes demandes', to: '/artisan/dashboard/bookings' },
      },
      {
        id: 'suivi-intervention', icon: 'fa-location-dot', title: 'Suivi en direct de vos interventions',
        summary: 'Démarrer une intervention, envoyer votre position et votre heure d’arrivée.',
        steps: [
          'Le jour J, une fois la réservation **Confirmée**, ouvrez **Mes demandes** et cliquez sur **« Démarrer »**.',
          'Indiquez votre **heure d’arrivée estimée** (en minutes) et, si vous le souhaitez, autorisez la **géolocalisation** pour que le client voie votre position en direct.',
          'Le client reçoit une notification et un bandeau **« Votre artisan est en route »** avec votre ETA, rafraîchie toutes les 30 secondes.',
        ],
        tips: [
          'Sans géolocalisation, le client voit seulement votre ETA et l’heure de départ.',
          'Le client peut aussi partager sa position avec vous : vous la verrez dans « Mes demandes » pour trouver son domicile plus facilement.',
          'C’est le client qui marque l’intervention comme **Terminée** à la fin des travaux.',
        ],
        link: { label: 'Mes demandes', to: '/artisan/dashboard/bookings' },
      },
      {
        id: 'negociation', icon: 'fa-comments', title: 'Messagerie et négociation',
        summary: 'Discuter, recevoir des offres et contre-proposer.',
        steps: [
          'Les messages arrivent en direct dans **Messagerie**. Utilisez les **réponses rapides** pour gagner du temps et le trombone pour joindre une photo ou un document.',
          'Quand un client vous envoie une **offre de prix**, une carte apparaît : **Accepter**, **Refuser** ou **Contre-proposer**.',
          'Vous pouvez aussi proposer vous-même un montant avec le bouton **Prix**, lié à une réservation en attente ou confirmée.',
          'Si une offre liée à une réservation est acceptée, le prix de la réservation se met à jour tout seul.',
        ],
        tips: ['Vous pouvez écrire à un client avec qui vous avez déjà une réservation, une discussion ou un marché conclu.'],
        link: { label: 'Messagerie', to: '/artisan/dashboard/messages' },
      },
      {
        id: 'avis', icon: 'fa-star', title: 'Avis et réputation',
        summary: 'Répondre aux clients et signaler un abus.',
        steps: [
          'Dans **Mes avis**, vous voyez la note globale, les quatre critères détaillés et le commentaire de chaque client.',
          '**Répondez** publiquement : un remerciement ou une précision sont toujours appréciés des futurs clients.',
          'Un avis injurieux ou mensonger ? Cliquez sur **Signaler** et indiquez le motif : l’équipe Desby l’examine et peut le masquer.',
        ],
        tips: ['Votre note moyenne et votre nombre d’avis sont affichés sur votre fiche et pèsent dans le choix des clients.'],
        link: { label: 'Mes avis', to: '/artisan/dashboard/reviews' },
      },
      {
        id: 'contacts', icon: 'fa-address-book', title: 'Vos clients de confiance',
        summary: 'Les clients avec qui tout s’est bien passé.',
        steps: [
          'Quand un client termine une intervention et vous note, il rejoint automatiquement **Mes contacts** (et vous les siens).',
          'Vous y voyez le nombre de marchés conclus avec chacun et pouvez lui **écrire** en un clic.',
          'Il peut vous **réserver à nouveau** directement depuis sa propre liste de contacts.',
        ],
        tips: ['Un client fidèle est le meilleur levier de croissance : n’hésitez pas à prendre des nouvelles après un chantier.'],
        link: { label: 'Mes contacts', to: '/artisan/dashboard/contacts' },
      },
      {
        id: 'visibilite', icon: 'fa-rocket', title: 'Visibilité : abonnement et boost',
        summary: 'Passez devant dans les résultats de recherche.',
        steps: [
          'Les formules **Premium** et **Pro** donnent un badge, plus de réalisations, la **mise en avant** dans la recherche et des **boosts**.',
          'La **Garantie Satisfait ou Refait 30 jours** est incluse dans Premium et Pro : elle s’affiche sur votre fiche et rassure les clients.',
          'Un **boost** place votre profil en tête des résultats pendant **24 heures**. Activez-le depuis **Statistiques** (selon le quota de votre formule).',
          'Dans **Mon abonnement**, souscrivez, renouvelez ou changez de formule. Le paiement est ponctuel via Mobile Money et vos **jours restants sont reportés** si vous changez.',
          'Vous pouvez **résilier** : vos avantages restent jusqu’à l’échéance, puis vous repassez à l’offre gratuite. Vos **factures PDF** sont disponibles au même endroit.',
        ],
        tips: [
          'Un rappel vous est envoyé 3 jours avant l’échéance.',
          'La garantie est un argument de vente : mettez-la en avant quand vous discutez avec un client.',
        ],
        link: { label: 'Mon abonnement', to: '/artisan/dashboard/subscription' },
      },
      {
        id: 'statistiques', icon: 'fa-chart-line', title: 'Statistiques',
        summary: 'Mesurez vos résultats.',
        steps: [
          'Tous les techniciens voient les **vues du profil**, les demandes reçues, les interventions terminées et le **taux d’acceptation**.',
          'Avec une formule incluant les statistiques détaillées (Pro), vous accédez à l’**évolution sur 6 mois** et au chiffre d’affaires cumulé.',
        ],
        tips: ['Si vos vues sont élevées mais vos demandes faibles, travaillez votre photo, votre portfolio et vos tarifs affichés.'],
        link: { label: 'Mes statistiques', to: '/artisan/dashboard/stats' },
      },
    ],
    faq: [
      { q: 'Pourquoi mon profil n’apparaît-il pas dans la recherche ?', a: 'Il n’est visible qu’après validation par l’équipe Desby. Complétez votre profil (photo, métiers, biographie) et patientez : vous serez notifié dès l’approbation.' },
      { q: 'Je ne peux plus ajouter de réalisation.', a: 'Vous avez atteint la limite de votre formule (3 en gratuit). Supprimez-en une ou passez à une formule supérieure dans « Mon abonnement ».' },
      { q: 'Qui marque l’intervention comme terminée ?', a: 'Le client. Vous, vous pouvez accepter, refuser et démarrer. C’est ce qui garantit que l’avis reflète bien une intervention réalisée.' },
      { q: 'Un client a laissé un avis injuste.', a: 'Répondez-lui calmement, et utilisez « Signaler » si l’avis est abusif : l’équipe peut le masquer après examen.' },
      { q: 'Comment fonctionne le boost ?', a: 'Il remonte votre profil en tête des résultats pendant 24 h. Le nombre de boosts par mois dépend de votre formule ; il se renouvelle à chaque paiement.' },
      { q: 'Que se passe-t-il à la fin de mon abonnement ?', a: 'Vous repassez automatiquement à l’offre gratuite. Rien n’est supprimé, mais les avantages (portfolio étendu, mise en avant, statistiques) sont réduits. Renouvelez à tout moment.' },
    ],
  },

  /* ========================================================================= ADMIN */
  admin: {
    title: 'Guide de l’administrateur',
    subtitle: 'Piloter la plateforme : comptes, offres, facturation, messages, maintenance et audit.',
    icon: 'fa-user-shield',
    quickstart: [
      { label: 'Valider les dossiers de techniciens en attente', to: '/admin/dashboard/pending' },
      { label: 'Vérifier les offres d’abonnement et leurs prix', to: '/admin/dashboard/plans' },
      { label: 'Configurer la production (webhook, cron, email)', to: '/admin/dashboard/guide#mise-en-production' },
      { label: 'Créer un second compte administrateur', to: '/admin/dashboard/users' },
      { label: "🧪 Mode démo : tester les fonctionnalités", to: "/admin/dashboard/system", description: "Commande : `desby:demo {tracking|escrow|dispute|reset} --booking=<id>`" },
    ],
    sections: [
      {
        id: 'apercu', icon: 'fa-gauge', title: 'Vue d’ensemble et export PDF',
        summary: 'Les chiffres clés d’un coup d’œil.',
        steps: [
          'Le tableau de bord affiche les **revenus du mois**, le **revenu récurrent mensuel**, le nombre d’utilisateurs et de réservations, et les alertes (dossiers à valider, avis signalés).',
          'Le graphique sur 6 mois se règle sur **Revenus**, **Inscriptions** ou **Réservations**.',
          'Pour **exporter en PDF**, choisissez le type (synthèse, facturation, utilisateurs, réservations), la période, puis « Télécharger le PDF ».',
        ],
        tips: ['Chaque export est enregistré dans le journal d’audit.'],
        link: { label: 'Vue d’ensemble', to: '/admin/dashboard' },
      },
      {
        id: 'artisans', icon: 'fa-user-check', title: 'Valider les techniciens',
        summary: 'Un technicien n’est visible qu’une fois approuvé.',
        steps: [
          'Ouvrez **Techniciens en attente** : identité, contacts, ville, métiers, expérience et biographie.',
          '**Approuver** rend le profil visible des clients (badge « Vérifié »). **Refuser** le garde masqué. Dans les deux cas, le technicien est notifié.',
        ],
        tips: ['Refusez un dossier sans métier ou sans présentation, et invitez le technicien à le compléter.'],
        link: { label: 'Techniciens en attente', to: '/admin/dashboard/pending' },
      },
      {
        id: 'utilisateurs', icon: 'fa-users', title: 'Gérer les utilisateurs',
        summary: 'Créer, modifier, suspendre, réinitialiser, supprimer.',
        steps: [
          '**Créer un compte** : client, technicien ou administrateur. Si vous ne saisissez pas de mot de passe, un mot de passe **temporaire** est généré et affiché **une seule fois** (copiez-le).',
          '**Suspendre** : indiquez un motif ; l’utilisateur est déconnecté immédiatement et ne peut plus se connecter. **Réactiver** annule la suspension.',
          '**Réinitialiser le mot de passe** : génère un nouveau mot de passe temporaire et déconnecte l’utilisateur de tous ses appareils.',
          '**Supprimer** est définitif (ses réservations, avis et messages sont supprimés) : il faut retaper l’email du compte pour confirmer.',
          'Cliquez sur un nom pour voir sa fiche : activité, formule, statut.',
        ],
        tips: ['Vous ne pouvez pas suspendre ou supprimer un autre administrateur, ni agir sur votre propre compte depuis cet écran : c’est une protection volontaire.', 'Préférez la suspension à la suppression : elle est réversible.'],
        link: { label: 'Utilisateurs', to: '/admin/dashboard/users' },
      },
      {
        id: 'reservations', icon: 'fa-calendar-check', title: 'Réservations',
        summary: 'Suivre et, si besoin, annuler de force.',
        steps: [
          'Filtrez par statut pour suivre l’activité. Chaque ligne indique client, technicien, métier, date et prix.',
          'En cas de litige ou de fraude, **Annuler** une réservation non clôturée avec un motif : le client et le technicien sont notifiés.',
        ],
        tips: [],
        link: { label: 'Réservations', to: '/admin/dashboard/bookings' },
      },
      {
        id: 'metiers', icon: 'fa-toolbox', title: 'Les métiers',
        summary: 'Les catégories proposées sur le site.',
        steps: [
          '**Nouveau métier** : nom, icône (choisie dans une grille) et description.',
          '**Masquer** retire un métier du site sans perdre les données ; **Réactiver** le remet en ligne.',
        ],
        tips: ['Évitez de supprimer : masquer préserve l’historique des réservations et des profils.'],
        link: { label: 'Métiers', to: '/admin/dashboard/categories' },
      },
      {
        id: 'moderation', icon: 'fa-flag', title: 'Avis et modération',
        summary: 'Traiter les avis signalés par les techniciens.',
        steps: [
          'L’onglet **Signalés** liste les avis contestés avec le motif donné par le technicien.',
          '**Masquer l’avis** le retire de la fiche (la note du technicien est recalculée), **Classer sans suite** conserve l’avis, **Rétablir** remet un avis masqué.',
        ],
        tips: ['Masquez les propos injurieux, discriminatoires ou manifestement faux ; conservez les avis sévères mais factuels.'],
        link: { label: 'Avis & modération', to: '/admin/dashboard/reviews' },
      },
      {
        id: 'litiges', icon: 'fa-triangle-exclamation', title: 'Litiges et garantie',
        summary: 'Traiter les signalements « Satisfait ou Refait » (garantie 30 jours).',
        steps: [
          'Quand un client clique sur **« Signaler un défaut »** sur une intervention terminée avec paiement bloqué, un litige apparaît dans l’onglet **« Litiges & garantie »** de votre tableau de bord admin.',
          'Consultez le litige : client, technicien, réservation, montant et date.',
          'Deux issues possibles :',
          ' **« Rembourser »** : le client est remboursé, le technicien n’est pas payé.',
          ' **« Reprendre par un autre artisan »** : les travaux sont refaits par un technicien de la plateforme, **à ses frais** (la plateforme prend en charge le nouveau artisan).',
          'Une fois résolu, le statut passe à « Remboursé » ou « Reprise » et les deux parties sont notifiées.',
        ],
        tips: [
          'La garantie court **30 jours** après l’intervention.',
          'Seul l’administrateur peut résoudre un litige.',
        ],
        link: { label: 'Litiges & garantie', to: '/admin/dashboard/litiges' },
      },
      {
        id: 'offres', icon: 'fa-crown', title: 'Offres d’abonnement',
        summary: 'Prix, durée, avantages et limites — pour clients et techniciens.',
        steps: [
          'Deux onglets : **Offres techniciens** (portfolio, boosts, badge, mise en avant, statistiques, garantie) et **Offres clients** (favoris, demandes ouvertes et offres de prix par mois, badge, support, remise fidélité). Laisser une limite vide la rend **illimitée**.',
          '**Nouvelle offre** : code technique (non modifiable ensuite), nom, prix, durée, avantages, et les lignes affichées aux visiteurs (✓ inclus / ✗ non inclus).',
          '**Populaire** met une offre en avant sur le site (une seule par public). **Désactiver** la retire de la vente sans toucher aux abonnés actuels.',
          'Une offre qui a des abonnés actifs ne peut pas être supprimée, seulement désactivée.',
        ],
        tips: [
          'Les avantages et limites modifiés s’appliquent **immédiatement** à tous les abonnés ; un nouveau prix ne concerne que les prochains paiements.',
          'L’offre gratuite de base de chaque public est protégée : ni suppression, ni prix, ni désactivation.',
          'Activez la garantie sur les offres Premium et Pro pour qu’elle s’affiche sur les fiches des techniciens.',
        ],
        link: { label: 'Offres d’abonnement', to: '/admin/dashboard/plans' },
      },
      {
        id: 'facturation', icon: 'fa-file-invoice-dollar', title: 'Facturation',
        summary: 'Transactions, abonnés, attribution et remboursement.',
        steps: [
          '**Transactions** : filtrez par statut, période ou recherche (technicien/client, n° de facture). Téléchargez la **facture PDF** d’une transaction réglée.',
          '**Abonnés** : suivez les abonnements payants, filtrables par public et par état (actif, résilié en fin de période, échu).',
          '**Attribuer une formule** : choisissez un compte (client ou technicien), une offre de son public, une durée, et le montant encaissé (0 = offert). Une facture est créée et l’utilisateur est notifié.',
          '**Rembourser** marque la transaction comme remboursée et ramène l’abonné à l’offre gratuite. Le remboursement réel doit aussi être fait côté Genius Pay.',
          '**Résilier** (onglet Abonnés) coupe l’abonnement immédiatement.',
        ],
        tips: ['Le revenu récurrent mensuel additionne les prix des abonnements payants actifs non résiliés.'],
        link: { label: 'Facturation', to: '/admin/dashboard/billing' },
      },
      {
        id: 'annonces', icon: 'fa-bullhorn', title: 'Messages et annonces',
        summary: 'Parler à vos utilisateurs.',
        steps: [
          'Choisissez les destinataires : **tous**, **tous les clients**, **tous les techniciens** ou **une personne**.',
          'Rédigez le titre et le message, choisissez le ton (information, bonne nouvelle, important).',
          'Chaque destinataire reçoit une **notification**. Activez **bandeau** pour l’afficher en haut du site pendant la durée choisie, et **email** pour doubler par un message.',
          'L’aperçu montre le rendu du bandeau. L’**historique** permet de retirer un bandeau avant son terme.',
        ],
        tips: ['Réservez le ton « Important » aux vraies urgences (maintenance, incident) pour garder son impact.'],
        link: { label: 'Messages & annonces', to: '/admin/dashboard/announcements' },
      },
      {
        id: 'maintenance', icon: 'fa-power-off', title: 'Arrêt d’urgence (maintenance)',
        summary: 'Couper la plateforme en cas de panne ou d’incident.',
        steps: [
          'Ouvrez **Système & audit**. Renseignez le **message** affiché aux utilisateurs et une **heure de retour estimée**.',
          'Cliquez sur **Arrêter la plateforme** puis confirmez. Clients et techniciens voient immédiatement la page de maintenance ; **vous restez connecté** avec tous vos accès.',
          'Les paiements en cours via Genius Pay continuent d’être enregistrés (le webhook n’est pas bloqué).',
          'Quand tout est rétabli, cliquez sur **Remettre en service**.',
        ],
        tips: ['Un bandeau jaune rappelle en permanence aux administrateurs que la maintenance est active.', 'Vous pouvez modifier le message pendant l’arrêt, sans remettre en service.'],
        link: { label: 'Système & audit', to: '/admin/dashboard/system' },
      },
      {
        id: 'audit', icon: 'fa-clipboard-list', title: 'Journal d’audit',
        summary: 'Qui a fait quoi, et quand.',
        steps: [
          'Toute action d’administration est enregistrée : comptes, offres, abonnements, remboursements, annonces, maintenance, exports.',
          'Filtrez par famille d’actions (comptes, offres, abonnements, maintenance…) dans **Système & audit**.',
        ],
        tips: ['Consultez-le après un incident pour reconstituer précisément la chronologie.'],
        link: { label: 'Journal d’audit', to: '/admin/dashboard/system' },
      },
      {
        id: 'mise-en-production', icon: 'fa-server', title: 'Mise en production (à faire une fois)',
        summary: 'Les réglages indispensables avant d’ouvrir au public.',
        steps: [
          '**Webhook Genius Pay** : définissez `GENIUS_PAY_WEBHOOK_SECRET` dans le fichier `.env` du serveur. Sans ce secret, n’importe qui pourrait simuler un paiement ; en production, le serveur refuse les webhooks s’il est absent.',
          '**Tâches planifiées** : ajoutez une tâche cron qui exécute `php artisan schedule:run` chaque minute. Elle gère l’**expiration** des abonnements (00h05) et les **rappels d’échéance** (09h00).',
          '**Emails** : configurez `MAIL_*` dans `.env` (SMTP) pour l’envoi des mots de passe temporaires, des réinitialisations et des annonces par email.',
          '**Fichiers** : lancez `php artisan storage:link` pour que les photos (profils, portfolios, messages) soient accessibles.',
          '**Comptes de démonstration** : changez le mot de passe de l’administrateur par défaut, puis suspendez ou supprimez les comptes de test.',
          'Passez `APP_ENV=production` et `APP_DEBUG=false`, et utilisez un vrai serveur web (Nginx/Apache) plutôt que le serveur de développement.',
        ],
        tips: ['Pensez aux sauvegardes régulières de la base de données.'],
        link: { label: 'Système & audit', to: '/admin/dashboard/system' },
      },
    ],
    faq: [
      { q: 'J’ai arrêté la plateforme mais je vois encore le site, est-ce normal ?', a: 'Oui : en tant qu’administrateur, vous gardez l’accès complet. Ouvrez le site en navigation privée, ou déconnectez-vous, pour voir ce que voient les utilisateurs.' },
      { q: 'Un utilisateur a perdu son mot de passe et son email.', a: 'Utilisez « Réinitialiser le mot de passe » dans sa fiche : un mot de passe temporaire s’affiche une fois. Transmettez-le par un canal sûr et demandez-lui de le changer.' },
      { q: 'Puis-je changer le prix d’une offre sans pénaliser les abonnés ?', a: 'Oui. Le nouveau prix ne s’applique qu’aux prochains paiements ; seuls les avantages et limites sont mis à jour immédiatement pour les abonnés actuels.' },
      { q: 'Comment offrir un mois à un utilisateur ?', a: 'Facturation → « Attribuer une formule » : choisissez le compte, l’offre, la durée, et laissez le montant à 0. Une facture à 0 FCFA est créée.' },
      { q: 'Les abonnements n’expirent pas automatiquement.', a: 'Vérifiez que la tâche cron `php artisan schedule:run` tourne chaque minute sur le serveur. Vous pouvez aussi lancer à la main `php artisan subscriptions:expire`.' },
      { q: 'Comment récupérer un compte supprimé par erreur ?', a: 'La suppression est définitive (réservations, avis et messages inclus). Restaurez une sauvegarde de la base si nécessaire, et préférez la suspension pour les cas réversibles.' },
    ],
  },
};

export const GUIDE_TABS = [
  { id: 'client', label: 'Clients', icon: 'fa-user' },
  { id: 'artisan', label: 'Techniciens', icon: 'fa-screwdriver-wrench' },
  { id: 'admin', label: 'Administrateurs', icon: 'fa-user-shield' },
];
