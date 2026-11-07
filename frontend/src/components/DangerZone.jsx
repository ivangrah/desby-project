import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

// « Zone dangereuse » — actions sensibles sur le compte (RGPD)
export default function DangerZone() {
  const toast = useToast();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState('');

  const exportAccount = async () => {
    try {
      const res = await api.get('/account/export', { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `desby-export-${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast('Export JSON téléchargé.', 'success');
    } catch (e) {
      toast(errorMessage(e, 'Export impossible.'), 'error');
    }
  };

  const deleteAccount = async (e) => {
    e.preventDefault();
    if (!password) { toast('Saisissez votre mot de passe.', 'error'); return; }
    setBusy(true);
    try {
      const r = await api.delete('/account', { data: { password } });
      try { await logout(); } catch { /* l'échec de logout n'empêche pas de nettoyer localement */ }
      toast(r.data.message || 'Votre compte a été supprimé.', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      toast(errorMessage(err, 'Suppression refusée.'), 'error');
    } finally { setBusy(false); }
  };

  return (
    <div className="card !border-red-200 !border-2">
      <h3 className="font-heading text-lg font-bold text-red-600"><i className="fa-solid fa-triangle-exclamation mr-2"></i>Zone dangereuse</h3>
      <p className="text-sm text-navy/60 mt-1">Exportez vos données à tout moment, ou demandez la suppression définitive de votre compte. Celle-ci anonymise vos données (jamais de dépôt du dossier escrow : les transactions restent traçables).</p>

      <div className="flex flex-wrap gap-3 mt-4">
        <button onClick={exportAccount} className="btn-outline !py-2.5 text-sm"><i className="fa-solid fa-file-export"></i> Exporter mes données (JSON)</button>
        <button onClick={() => setDeleteOpen(true)} className="inline-flex items-center gap-2 rounded-full border-2 border-red-300 text-red-600 px-5 py-2.5 text-sm font-bold hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors"><i className="fa-solid fa-trash"></i> Supprimer mon compte</button>
      </div>

      {deleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-navy/60 backdrop-blur-sm" onClick={() => setDeleteOpen(false)} />
          <form onSubmit={deleteAccount} className="relative bg-white rounded-2xl w-full max-w-md p-6 shadow-elevated space-y-4 border border-red-200">
            <h4 className="font-heading text-xl font-bold text-red-600">Supprimer définitivement mon compte ?</h4>
            <ul className="text-sm text-navy/70 space-y-2">
              <li><i className="fa-solid fa-circle-check text-red-400 w-5"></i>Profil anonymisé (nom, email, téléphone)</li>
              <li><i className="fa-solid fa-circle-check text-red-400 w-5"></i>Retraits des recherches et de la messagerie</li>
              <li><i className="fa-solid fa-circle-info text-navy/40 w-5"></i>Transactions conservées, anonymisées (escrow / garanties)</li>
              <li><i className="fa-solid fa-circle-info text-navy/40 w-5"></i>Déconnexion de tous vos appareils</li>
            </ul>
            <div>
              <label className="label-field">Mot de passe (confirmation)</label>
              <input autoFocus type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Votre mot de passe" />
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setDeleteOpen(false)} className="btn-outline flex-1 !py-3">Annuler</button>
              <button disabled={busy} type="submit" className="flex-1 rounded-full bg-red-600 text-white font-bold py-3 hover:bg-red-700 transition-colors disabled:opacity-60">{busy ? '…' : 'Supprimer'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
