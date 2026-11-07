import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { Skeleton } from './ui/Skeleton';

// Carte « Parrainage » : code, partage, statistiques
export default function ReferralCard() {
  const toast = useToast();
  const [data, setData] = useState(null);

  useEffect(() => { api.get('/referrals/me').then((r) => setData(r.data)).catch(() => setData(false)); }, []);

  const copyCode = () => {
    navigator.clipboard?.writeText(data.code).then(() => toast('Code copié.', 'success')).catch(() => toast('Copie impossible.', 'error'));
  };

  const copyLink = () => {
    const url = `${window.location.origin}/?ref=${data.code}`;
    navigator.clipboard?.writeText(url).then(() => toast('Lien de parrainage copié.', 'success')).catch(() => toast('Copie impossible.', 'error'));
  };

  if (data === false) return null;
  if (!data) return <Skeleton className="h-44" />;

  const shareText = encodeURIComponent(`Rejoins-moi sur Desby, la plateforme des techniciens vérifiés ! Inscris-toi avec mon code ${data.code} : ${window.location.origin}/?ref=${data.code}`);

  return (
    <div className="card !p-0 overflow-hidden">
      <div className="p-6 sm:p-7 !bg-sun-soft border-b border-sun/30">
        <div className="flex items-center gap-3">
          <span className="h-12 w-12 rounded-2xl bg-sun text-navy flex items-center justify-center text-xl icon-sway"><i className="fa-solid fa-gift"></i></span>
          <div>
            <h3 className="font-heading text-lg font-bold">Parrainez et gagnez</h3>
            <p className="text-sm text-navy/60">1 000 FCFA crédités à chaque ami inscrit qui fait son premier achat.</p>
          </div>
        </div>
      </div>
      <div className="p-6 sm:p-7 !bg-white grid sm:grid-cols-2 gap-6 items-center">
        <div>
          <div className="text-[10px] uppercase tracking-[.2em] font-bold text-navy/40">Votre code</div>
          <button onClick={copyCode} className="mt-1.5 font-heading text-3xl font-extrabold tracking-[.35em] text-bordeaux bg-bordeaux-soft hover:bg-sun-soft transition-colors rounded-2xl px-5 py-3 flex items-center gap-4 group">
            {data.code} <i className="fa-regular fa-copy text-base text-navy/30 group-hover:text-bordeaux"></i>
          </button>
          <div className="flex flex-wrap gap-2 mt-3">
            <button onClick={copyLink} className="inline-flex items-center gap-1.5 text-xs font-bold rounded-full border border-bordeaux/30 text-bordeaux bg-white px-3.5 py-2 hover:bg-bordeaux-soft transition-colors"><i className="fa-solid fa-link"></i> Copier le lien</button>
            <a href={`https://wa.me/?text=${shareText}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold rounded-full bg-[#25D366] text-white px-3.5 py-2 hover:opacity-90 transition-opacity"><i className="fa-brands fa-whatsapp"></i> WhatsApp</a>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            ['Filleuls invités', data.invited, 'fa-user-group', 'text-navy'],
            ['Filleuls activés', data.activated, 'fa-circle-check', 'text-vert'],
            ['Crédits disponibles', `${data.available.toLocaleString('fr-FR')} FCFA`, 'fa-coins', 'text-bordeaux'],
            ['Total gagné', `${data.earned_total.toLocaleString('fr-FR')} FCFA`, 'fa-trophy', 'text-sun'],
          ].map(([label, value, icon, tone]) => (
            <div key={label} className="rounded-2xl border border-navy/10 p-4 bg-vert-pale/40">
              <i className={`fa-solid ${icon} ${tone}`}></i>
              <div className="font-heading text-lg font-extrabold mt-1 leading-tight">{value}</div>
              <div className="text-[10px] text-navy/45 leading-snug">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
