import { useMemo } from 'react';

export default function PasswordStrength({ password = '' }) {
  const { score, label, color, width } = useMemo(() => {
    let s = 0;
    if (password.length >= 6) s++;
    if (password.length >= 10) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;

    if (s <= 1) return { score: s, label: 'Faible', color: 'bg-red-500', width: '20%' };
    if (s <= 2) return { score: s, label: 'Faible', color: 'bg-red-400', width: '33%' };
    if (s <= 3) return { score: s, label: 'Moyen', color: 'bg-yellow-400', width: '60%' };
    if (s <= 4) return { score: s, label: 'Fort', color: 'bg-vert-light', width: '80%' };
    return { score: s, label: 'Très fort', color: 'bg-vert', width: '100%' };
  }, [password]);

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="w-full bg-vert-soft rounded-full h-1.5 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width }}
        />
      </div>
      <p className={`text-xs mt-1 font-medium ${
        score <= 2 ? 'text-red-500' : score <= 3 ? 'text-yellow-600' : 'text-vert'
      }`}>
        Sécurité : {label}
      </p>
    </div>
  );
}
