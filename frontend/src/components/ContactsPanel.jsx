import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SkeletonList } from './ui/Skeleton';

const since = (d) => {
  if (!d) return '';
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
  if (days < 1) return "aujourd'hui";
  if (days < 30) return `il y a ${days} jour${days > 1 ? 's' : ''}`;
  const m = Math.floor(days / 30);
  return m < 12 ? `il y a ${m} mois` : `il y a ${Math.floor(m / 12)} an${m >= 24 ? 's' : ''}`;
};

// Contacts de confiance : créés automatiquement quand un marché est conclu et que l'artisan a été noté
export default function ContactsPanel() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const isClient = user.role === 'client';
  const base = isClient ? '/dashboard' : '/artisan/dashboard';

  const [contacts, setContacts] = useState(null);
  const [q, setQ] = useState('');

  const load = () => api.get('/contacts').then((r) => setContacts(r.data.contacts.filter((c) => c.is_contact))).catch(() => setContacts([]));
  useEffect(() => { load(); }, []);

  const shown = useMemo(() => {
    if (!contacts) return null;
    const t = q.trim().toLowerCase();
    return t ? contacts.filter((c) => `${c.first_name} ${c.last_name} ${c.city || ''} ${(c.categories || []).join(' ')}`.toLowerCase().includes(t)) : contacts;
  }, [contacts, q]);

  const remove = async (c) => {
    if (!window.confirm(`Retirer ${c.first_name} ${c.last_name} de vos contacts ?`)) return;
    try {
      await api.delete(`/contacts/${c.id}`);
      setContacts((l) => l.filter((x) => x.id !== c.id));
      toast('Contact retiré.');
    } catch (e) { toast(errorMessage(e), 'error'); }
  };

  if (contacts === null) return <SkeletonList count={3} />;

  if (contacts.length === 0) {
    return (
      <div className="card text-center py-16 px-6">
        <span className="h-20 w-20 mx-auto rounded-3xl bg-vert-soft text-vert flex items-center justify-center text-3xl mb-5"><i className="fa-solid fa-address-book"></i></span>
        <h3 className="font-heading text-2xl font-bold">Pas encore de contacts</h3>
        <p className="text-navy/55 mt-2 max-w-md mx-auto">
          {isClient
            ? "Quand une intervention est terminée et que vous avez noté le technicien, il rejoint automatiquement vos contacts : vous pourrez le rappeler en un clic."
            : "Quand un client termine une intervention et vous note, il rejoint automatiquement vos contacts : vous pourrez échanger et le retrouver facilement."}
        </p>
        {isClient && <Link to="/search" className="btn-primary mt-6 inline-flex">Trouver un technicien</Link>}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-heading text-xl font-bold">{isClient ? 'Mes techniciens de confiance' : 'Mes clients'}</h3>
          <p className="text-sm text-navy/55 mt-1">{contacts.length} contact{contacts.length > 1 ? 's' : ''} · ajoutés automatiquement après chaque marché conclu et noté.</p>
        </div>
        <div className="relative sm:w-64"><i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-navy/30"></i><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher…" className="input-field !pl-11 !py-2.5" /></div>
      </div>

      {shown.length === 0 ? <p className="text-center text-navy/45 py-10">Aucun contact ne correspond à « {q} ».</p> : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5 stagger">
          {shown.map((c) => (
            <div key={c.id} className="card card-accent group flex flex-col">
              <div className="flex items-start gap-3">
                {c.avatar ? <img src={c.avatar} alt="" className="h-14 w-14 rounded-2xl object-cover" /> : <div className="h-14 w-14 rounded-2xl bg-navy text-white flex items-center justify-center font-heading font-bold text-lg">{c.first_name[0]}{c.last_name[0]}</div>}
                <div className="min-w-0 flex-1">
                  <div className="font-heading font-bold text-lg leading-tight truncate">{c.first_name} {c.last_name}</div>
                  <div className="text-xs text-navy/50 truncate">{isClient ? ((c.categories || []).join(' · ') || 'Technicien') : 'Client'}{c.city ? ` · ${c.city}` : ''}</div>
                </div>
                <button onClick={() => remove(c)} className="h-8 w-8 rounded-full text-navy/25 hover:text-red-600 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100" title="Retirer des contacts" aria-label="Retirer des contacts"><i className="fa-solid fa-user-minus text-xs"></i></button>
              </div>

              <div className="flex flex-wrap gap-2 mt-4">
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-vert-soft text-vert"><i className="fa-solid fa-handshake mr-1"></i>{c.deals} marché{c.deals > 1 ? 's' : ''} conclu{c.deals > 1 ? 's' : ''}</span>
                {isClient && c.rating > 0 && <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-sun-soft"><i className="fa-solid fa-star text-sun mr-1"></i>{Number(c.rating).toFixed(1)}</span>}
                {c.is_favorite && <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-bordeaux-soft text-bordeaux"><i className="fa-solid fa-heart mr-1"></i>Favori</span>}
              </div>
              <p className="text-xs text-navy/40 mt-3">Dernier marché {since(c.last_deal_at)}</p>

              <div className="flex gap-2 mt-auto pt-5">
                {isClient && <button onClick={() => navigate(`/artisans/${c.id}?book=1`)} className="btn-primary !py-2.5 text-sm flex-1"><i className="fa-regular fa-calendar-check"></i> Réserver à nouveau</button>}
                <button onClick={() => navigate(`${base}/messages?with=${c.id}`)} className={`${isClient ? 'btn-outline' : 'btn-primary flex-1'} !py-2.5 text-sm`} title="Envoyer un message"><i className="fa-regular fa-comment"></i>{!isClient && ' Écrire'}</button>
                {isClient && <Link to={`/artisans/${c.id}`} className="btn-ghost !py-2.5 !px-3 text-sm" title="Voir le profil"><i className="fa-regular fa-id-card"></i></Link>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
