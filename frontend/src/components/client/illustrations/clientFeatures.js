// Mapping des illustrations métier client (fichiers dans /public/images/desby/).
// Icônes Font Awesome (classes fa-solid), charte Desby : bordeaux / vert / sun / navy.
export const CLIENT_FEATURES = [
  {
    id: 'sos-panne',
    badge: 'Urgence',
    icon: 'fa-bolt',
    secondaryIcon: 'fa-camera',
    image: '/images/desby/sos-panne.jpg',
    imageAlt: 'Cliente signale une fuite sous l’évier : photo de la panne et technicien disponible à proximité sur Desby',
    title: 'SOS Panne',
    description: 'Photographiez la panne et décrivez le symptôme : Desby vous met en relation avec des techniciens vérifiés disponibles autour de vous.',
    chips: [
      { icon: 'fa-camera', label: 'Photo du problème' },
      { icon: 'fa-bolt', label: 'Technicien à proximité' },
    ],
  },
  {
    id: 'pin-verification',
    badge: 'Sécurité',
    icon: 'fa-shield-halved',
    secondaryIcon: 'fa-key',
    image: '/images/desby/pin-verification.jpg',
    imageAlt: 'Code PIN unique affiché sur le téléphone de la cliente pour vérifier l’identité du technicien Desby à son arrivée',
    title: 'Sécurité à domicile',
    description: 'Avant d’ouvrir votre porte, vérifiez l’identité du technicien avec le code PIN unique généré pour votre intervention.',
    chips: [
      { icon: 'fa-shield-halved', label: 'Identité vérifiée' },
      { icon: 'fa-key', label: 'Code PIN unique' },
    ],
  },
  {
    id: 'devis-escrow',
    badge: 'Paiement',
    icon: 'fa-lock',
    secondaryIcon: 'fa-file-invoice-dollar',
    image: '/images/desby/devis-escrow.jpg',
    imageAlt: 'Devis Desby détaillé main-d’œuvre et fournitures, paiement Mobile Money bloqué en séquestre jusqu’à validation',
    title: 'Devis & Paiement séquestre',
    description: 'Devis détaillé (main-d’œuvre / fournitures) et fonds bloqués en séquestre : le technicien n’est payé qu’après votre validation.',
    chips: [
      { icon: 'fa-file-invoice-dollar', label: 'Devis détaillé' },
      { icon: 'fa-lock', label: 'Fonds séquestrés' },
    ],
  },
  {
    id: 'multi-services',
    badge: 'Entretien',
    icon: 'fa-screwdriver-wrench',
    secondaryIcon: 'fa-calendar-check',
    image: '/images/desby/multi-services.jpg',
    imageAlt: 'Entretien planifié de split et tableau électrique par des techniciens Desby multi-métiers',
    title: 'Maintenance & Multi-services',
    description: 'Climatisation, électricité, plomberie… plusieurs métiers couverts et des entretiens planifiés pour éviter les pannes.',
    chips: [
      { icon: 'fa-screwdriver-wrench', label: 'Multi-métiers' },
      { icon: 'fa-calendar-check', label: 'Entretiens planifiés' },
    ],
  },
  {
    id: 'fin-travaux-garantie',
    badge: 'Garantie',
    icon: 'fa-circle-check',
    secondaryIcon: 'fa-award',
    image: '/images/desby/fin-travaux-garantie.jpg',
    imageAlt: 'Fin des travaux : cliente note le technicien 5 étoiles, active la garantie et libère les fonds',
    title: 'Clôture & Garantie',
    description: 'Validez la fin du chantier, notez le technicien et activez la garantie : les fonds sont libérés après votre accord.',
    chips: [
      { icon: 'fa-circle-check', label: 'Validation des travaux' },
      { icon: 'fa-award', label: 'Garantie activée' },
    ],
  },
];

export const getClientFeature = (id) => CLIENT_FEATURES.find((f) => f.id === id) || CLIENT_FEATURES[0];