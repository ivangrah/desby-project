import React, { useRef, useState } from 'react';
import api, { errorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

// Photo de profil : envoi d'un vrai fichier (aperçu immédiat, 2 Mo max)
export default function AvatarUploader() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const input = useRef(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState(null);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast('La photo ne doit pas dépasser 2 Mo.', 'error');

    setPreview(URL.createObjectURL(file));
    setUploading(true);
    setStatus('Envoi de la photo…');
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      setStatus('Traitement par le serveur…');
      await api.post('/profile/avatar', fd);
      setStatus('Mise à jour de votre profil…');
      await refreshUser();
      toast('Photo de profil mise à jour.', 'success');
    } catch (err) {
      setPreview(null);
      toast(errorMessage(err, "L'envoi de la photo a échoué."), 'error');
    } finally { setUploading(false); setStatus(null); }
  };

  const src = preview || user.avatar;

  return (
    <div className="flex items-center gap-5">
      <div className="relative">
        {src ? (
          <img src={src} alt="Votre photo" className={`h-24 w-24 rounded-2xl object-cover ring-4 ring-white shadow-card transition-opacity duration-300 ${uploading ? 'opacity-50' : ''}`} />
        ) : (
          <div className="h-24 w-24 rounded-2xl bg-navy text-white flex items-center justify-center font-heading text-3xl font-bold shadow-card">{user.first_name[0]}{user.last_name[0]}</div>
        )}
        {uploading && (
          <>
            {/* Barre de progression animée */}
            <span className="absolute inset-0 rounded-2xl overflow-hidden">
              <span className="absolute inset-0 bg-gradient-to-b from-transparent via-white/40 to-transparent animate-pulse" />
            </span>
            <span className="absolute inset-0 flex items-center justify-center"><i className="fa-solid fa-spinner animate-spin text-bordeaux text-2xl"></i></span>
          </>
        )}
        <button type="button" onClick={() => input.current?.click()} className="absolute -bottom-2 -right-2 h-9 w-9 rounded-full bg-bordeaux text-white shadow-card hover:bg-navy transition-colors flex items-center justify-center" aria-label="Changer la photo"><i className="fa-solid fa-camera text-sm"></i></button>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pick} />
      </div>
      <div>
        <p className="font-semibold">Photo de profil</p>
        {uploading && status && (
          <div className="mt-1 flex items-center gap-2 text-sm text-bordeaux font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-bordeaux animate-ping" />{status}
          </div>
        )}
        {!uploading && <p className="text-sm text-navy/50">JPG, PNG ou WEBP · 2 Mo maximum.</p>}
      </div>
    </div>
  );
}
