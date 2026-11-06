import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'flag-icons/css/flag-icons.min.css';
import { COUNTRIES, buildPhone, parsePhone } from '../data/geo';

const FLAG_SIZES = {
  small: { width: '1rem', height: '0.8rem' },
  medium: { width: '1.35rem', height: '1rem' },
  large: { width: '1.75rem', height: '1.5rem' },
};

const Flag = ({ code, className = '', size = 'medium' }) => {
  const { width, height } = FLAG_SIZES[size];
  return (
    <span
      className={`fi fi-${code.toLowerCase()} ${className} flag-icon`}
      style={{ width, height, borderRadius: 3, backgroundSize: 'cover' }}
      aria-hidden="true"
    />
  );
};

// Téléphone : sélecteur de pays avec drapeaux (recherche incluse) + numéro. `value` / `onChange` en format international (+2250707070707).
const PhoneField = ({ value, onChange, id = 'phone', className = 'input-field', invalid = false }) => {
  const [country, setCountry] = useState(() => parsePhone(value || '').country);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const box = useRef(null);
  const national = parsePhone((value || '').startsWith(country.dial) ? value : country.dial).national;

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? COUNTRIES.filter((c) => c.name.toLowerCase().includes(s) || c.dial.includes(s) || c.code.toLowerCase() === s) : COUNTRIES;
  }, [q]);

  const pick = (c) => { setCountry(c); setOpen(false); setQ(''); onChange(buildPhone(c, national)); };

  return (
    <div ref={box} className={`relative flex gap-2 ${invalid ? 'rounded-md ring-1 ring-red-500' : ''}`}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`Pays : ${country.name}`} onClick={() => setOpen((o) => !o)}
        className={`${className} !w-auto shrink-0 !px-3 flex items-center gap-2 cursor-pointer`}>
        <Flag code={country.code} />
        <span className="font-semibold text-sm">{country.dial}</span>
        <i className={`fa-solid fa-chevron-down text-[10px] text-navy/40 transition-transform ${open ? 'rotate-180' : ''}`}></i>
      </button>
      <div className="field-icon flex-1 min-w-0">
        <i className="fi-ico fa-solid fa-phone"></i>
        <input id={id} type="tel" inputMode="tel" autoComplete="tel-national" value={national} placeholder={country.ph}
          onChange={(e) => onChange(buildPhone(country, e.target.value))} className={`${className} w-full`} />
      </div>

      {open && (
        <div className="absolute left-0 top-full mt-2 z-40 w-72 max-w-[85vw] rounded-xl bg-white shadow-elevated border border-navy/10 overflow-hidden">
          <div className="p-2 border-b border-navy/5">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un pays…" className="w-full px-3 py-2 text-sm rounded-lg bg-vert-pale focus:outline-none focus:ring-2 focus:ring-bordeaux/20" />
          </div>
          <ul role="listbox" className="max-h-60 overflow-y-auto py-1">
            {list.map((c) => (
              <li key={c.code} role="option" aria-selected={c.code === country.code}>
                <button type="button" onClick={() => pick(c)} className={`w-full flex items-center gap-3 px-3 py-2 text-left text-sm hover:bg-vert-soft ${c.code === country.code ? 'bg-vert-soft font-bold' : ''}`}>
                  <Flag code={c.code} /><span className="flex-1 truncate">{c.name}</span><span className="text-navy/50">{c.dial}</span>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="px-3 py-3 text-sm text-navy/50">Aucun pays trouvé.</li>}
          </ul>
        </div>
      )}
    </div>
  );
};

export default PhoneField;
