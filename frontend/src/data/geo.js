// Pays (indicatif + longueur du numéro national, sans l'éventuel 0 initial sauf Côte d'Ivoire) et villes
export const COUNTRIES = [
  { code: 'CI', name: "Côte d'Ivoire", dial: '+225', min: 10, max: 10, ph: '07 07 07 07 07' },
  { code: 'SN', name: 'Sénégal', dial: '+221', min: 9, max: 9, ph: '77 123 45 67' },
  { code: 'ML', name: 'Mali', dial: '+223', min: 8, max: 8, ph: '70 12 34 56' },
  { code: 'BF', name: 'Burkina Faso', dial: '+226', min: 8, max: 8, ph: '70 12 34 56' },
  { code: 'GN', name: 'Guinée', dial: '+224', min: 9, max: 9, ph: '620 12 34 56' },
  { code: 'TG', name: 'Togo', dial: '+228', min: 8, max: 8, ph: '90 12 34 56' },
  { code: 'BJ', name: 'Bénin', dial: '+229', min: 8, max: 10, ph: '01 97 12 34 56' },
  { code: 'NE', name: 'Niger', dial: '+227', min: 8, max: 8, ph: '90 12 34 56' },
  { code: 'GH', name: 'Ghana', dial: '+233', min: 9, max: 9, ph: '24 123 4567' },
  { code: 'NG', name: 'Nigéria', dial: '+234', min: 10, max: 10, ph: '803 123 4567' },
  { code: 'CM', name: 'Cameroun', dial: '+237', min: 9, max: 9, ph: '6 71 23 45 67' },
  { code: 'MA', name: 'Maroc', dial: '+212', min: 9, max: 9, ph: '6 12 34 56 78' },
  { code: 'DZ', name: 'Algérie', dial: '+213', min: 9, max: 9, ph: '55 12 34 567' },
  { code: 'TN', name: 'Tunisie', dial: '+216', min: 8, max: 8, ph: '20 123 456' },
  { code: 'FR', name: 'France', dial: '+33', min: 9, max: 9, ph: '6 12 34 56 78' },
  { code: 'BE', name: 'Belgique', dial: '+32', min: 9, max: 9, ph: '470 12 34 56' },
  { code: 'CH', name: 'Suisse', dial: '+41', min: 9, max: 9, ph: '78 123 45 67' },
  { code: 'CA', name: 'Canada / États-Unis', dial: '+1', min: 10, max: 10, ph: '514 123 4567' },
  { code: 'GB', name: 'Royaume-Uni', dial: '+44', min: 10, max: 10, ph: '7400 123456' },
  { code: 'DE', name: 'Allemagne', dial: '+49', min: 10, max: 11, ph: '1512 3456789' },
];

export const DEFAULT_COUNTRY = COUNTRIES[0];

// Sépare « +2250707070707 » en { country, national }
export const parsePhone = (value = '') => {
  const v = String(value).replace(/\s/g, '');
  const country = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length).find((c) => v.startsWith(c.dial));
  if (!country) return { country: DEFAULT_COUNTRY, national: v.replace(/\D/g, '') };
  return { country, national: v.slice(country.dial.length).replace(/\D/g, '') };
};

// Numéro national → format international sans espace (E.164) ; le 0 initial est retiré hors Côte d'Ivoire
export const buildPhone = (country, national) => {
  let n = String(national).replace(/\D/g, '');
  if (country.code !== 'CI') n = n.replace(/^0+/, '');
  return n ? country.dial + n : '';
};

export const phoneError = (value) => {
  if (!value) return 'Le numéro de téléphone est obligatoire.';
  const { country, national } = parsePhone(value);
  if (national.length < country.min || national.length > country.max) {
    return country.min === country.max
      ? `Un numéro ${country.name} comporte ${country.min} chiffres.`
      : `Un numéro ${country.name} comporte entre ${country.min} et ${country.max} chiffres.`;
  }
  return '';
};

export const ABIDJAN_COMMUNES = ['Cocody', 'Yopougon', 'Abobo', 'Marcory', 'Plateau', 'Treichville', 'Koumassi', 'Adjamé', 'Port-Bouët', 'Attécoubé', 'Bingerville', 'Songon', 'Anyama'];

export const CITIES = [
  'Bouaké', 'Yamoussoukro', 'San-Pédro', 'Daloa', 'Korhogo', 'Man', 'Gagnoa', 'Divo', 'Abengourou', 'Soubré', 'Agboville',
  'Grand-Bassam', 'Dabou', 'Bondoukou', 'Odienné', 'Ferkessédougou', 'Séguéla', 'Sassandra', 'Adzopé', 'Aboisso', 'Katiola',
  'Dimbokro', 'Bouaflé', 'Daoukro', 'Issia', 'Lakota', 'Tiassalé', 'Toumodi', 'Bangolo', 'Guiglo', 'Duékoué', 'Mankono', 'Touba', 'Tanda', 'Bocanda',
];

export const ALL_PLACES = ['Abidjan', ...ABIDJAN_COMMUNES, ...CITIES];
