// Détail du tutoriel : achat ou lecture (si déjà possédé par l'utilisateur)
import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function TutorialDetail() {
  const { id } = useParams();
  const { user, isGuest } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [t, setT] = useState(null);
  const [buying, setBuying] = useState(false);

  const load = () => api.get(`/tutorials/${id}`).then((r) => setT(r.data.tutorial)).catch(() => setT(false));
  useEffect(() => { load(); /* eslint-disable-line */ }, [id]);

  const buy = async () => {
    if (!user) return navigate(`/login`, { state: { from: `/tutorials/${id}` } });
    setBuying(true);
    try {
      const r = await api.post(`/tutorials/${id}/purchase`);
      if (r.data.checkout_url) {
        window.location.href = r.data.checkout_url; return;
      }
      toast(r.data.message || 'Débloqué.', 'success');
      load();
    } catch (e) { toast(errorMessage(e, "Impossible d'acheter ce tutoriel."), 'error'); }
    finally { setBuying(false); }
  };

  if (t === null) return <div className="card h-72 animate-pulse m-6" />;
  if (t === false) return <div className="card text-center py-16 m-6"><p className="font-semibold">Tutoriel introuvable.</p><Link to="/tutorials" className="btn-outline mt-4">Retour au catalogue</Link></div>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-5">
      <Link to="/tutorials" className="text-sm font-semibold text-bordeaux hover:underline"><i className="fa-solid fa-arrow-left mr-2"></i>Tous les tutoriels</Link>

      {/* Player / Cover */}
      <div className="rounded-3xl overflow-hidden border border-navy/10 shadow-elevated bg-black aspect-video">
        {t.video_url ? (
          <video src={t.video_url} controls autoPlay className="w-full h-full" />
        ) : t.thumbnail ? (
          <img src={t.thumbnail} alt={t.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-navy text-white"><i className="fa-solid fa-video text-6xl text-white/20"></i></div>
        )}
        {!t.owned && <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-black/80 via-black/20 to-transparent"><span className="text-white/90 text-xs uppercase tracking-widest font-bold mb-2">Vidéo privée · Achetez pour accéder</span></div>}
      </div>

      {/* Infos */}
      <div className="card space-y-3">
        <span className="text-xs font-extrabold uppercase text-bordeaux/70">{t.category?.name || 'Général'} · Par {t.author?.first_name} {t.author?.last_name}</span>
        <h1 className="font-heading text-2xl sm:text-4xl font-extrabold text-navy leading-tight">{t.title}</h1>
        <p className="text-navy/70 leading-relaxed">{t.description}</p>

        <div className="flex flex-wrap items-center gap-4 border-t border-navy/5 pt-4">
          <div>
            <div className="text-2xl font-heading font-extrabold text-bordeaux">{t.price === 0 ? 'Gratuit' : Number(t.price).toLocaleString('fr-FR') + ' FCFA'}</div>
            <div className="text-[11px] text-navy/45">Paiement Mobile Money · 80 % pour l'auteur</div>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {t.owned ? (
              <a href={t.video_url} target="_blank" rel="noopener noreferrer" download className="btn-primary"><i className="fa-solid fa-download mr-2"></i>Télécharger la vidéo</a>
            ) : (
              <>
                <span className="text-xs font-bold text-navy/50">{Number(t.purchase_count ?? 0).toLocaleString('fr-FR')} acheteur{(t.purchase_count ?? 0) > 1 ? 's' : ''}</span>
                <button onClick={buy} disabled={buying} className="btn-primary !px-6 !py-3">{buying ? 'Redirection…' : t.price === 0 ? 'Voir gratuitement' : `Acheter pour ${t.price.toLocaleString('fr-FR')} FCFA`}</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
