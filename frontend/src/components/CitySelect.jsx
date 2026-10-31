import React, { useState } from 'react';
import IconField from './IconField';
import { ABIDJAN_COMMUNES, ALL_PLACES, CITIES } from '../data/geo';

// Ville : liste déroulante (Abidjan et ses communes, grandes villes) avec « Autre ville… » en saisie libre
const CitySelect = ({ value, onChange, id, className = 'input-field', placeholder = 'Choisir une ville' }) => {
  const known = !value || ALL_PLACES.includes(value);
  const [other, setOther] = useState(!known);

  return (
    <div className="space-y-2">
      <IconField icon="fa-location-dot">
      <select
        id={id} className={`${className} cursor-pointer`} value={other ? '__other' : value || ''}
        onChange={(e) => {
          if (e.target.value === '__other') { setOther(true); onChange(''); } else { setOther(false); onChange(e.target.value); }
        }}
      >
        <option value="">{placeholder}</option>
        <option value="Abidjan">Abidjan</option>
        <optgroup label="Communes d'Abidjan">{ABIDJAN_COMMUNES.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>
        <optgroup label="Autres villes">{CITIES.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>
        <option value="__other">Autre ville…</option>
      </select>
      </IconField>
      {other && <IconField icon="fa-pen"><input className={className} maxLength={80} placeholder="Nom de votre ville" value={value || ''} onChange={(e) => onChange(e.target.value)} autoFocus /></IconField>}
    </div>
  );
};

export default CitySelect;
