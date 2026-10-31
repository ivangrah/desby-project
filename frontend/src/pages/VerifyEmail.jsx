import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { errorMessage } from '../services/api';
import AuthShell from '../components/AuthShell';

const home = (u) => (u.role === 'artisan' ? '/artisan/dashboard' : u.role === 'admin' ? '/admin/dashboard' : '/dashboard');

// Saisie du code à 6 chiffres reçu par email
const VerifyEmail = () => {
  const { user, loading, refreshUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(location.state?.fresh ? 60 : 0);
  const [editing, setEditing] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const refs = useRef([]);

  useEffect(() => { if (!loading) refs.current[0]?.focus(); }, [loading]);
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.email_verified_at) return <Navigate to={home(user)} replace />;

  const code = digits.join('');

  const submit = async (value) => {
    setBusy(true); setError('');
    try {
      await api.post('/auth/email/verify', { code: value });
      const u = await refreshUser();
      toast('Email vérifié. Bienvenue sur Desby !', 'success');
      navigate(home(u), { replace: true });
    } catch (e) {
      setError(errorMessage(e, 'Vérification impossible.'));
      setDigits(['', '', '', '', '', '']);
      refs.current[0]?.focus();
    } finally { setBusy(false); }
  };

  const setAt = (i, v) => {
    const d = v.replace(/\D/g, '');
    if (!d) { setDigits((p) => p.map((x, k) => (k === i ? '' : x))); return; }
    const next = [...digits];
    // collage d'un code entier ou saisie d'un chiffre
    d.slice(0, 6 - i).split('').forEach((c, k) => { next[i + k] = c; });
    setDigits(next);
    const last = Math.min(i + d.length, 5);
    refs.current[last]?.focus();
    if (next.every(Boolean)) submit(next.join(''));
  };

  const onKey = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
  };

  const resend = async () => {
    setError('');
    try {
      const r = await api.post('/auth/email/resend');
      setCooldown(r.data.retry_after || 60);
      toast('Un nouveau code vient de vous être envoyé.', 'success');
    } catch (e) {
      setCooldown(e.response?.data?.retry_after < 3600 ? e.response?.data?.retry_after || 0 : 0);
      setError(errorMessage(e, "Envoi impossible."));
    }
  };

  const changeEmail = async (ev) => {
    ev.preventDefault(); setError(''); setBusy(true);
    try {
      const r = await api.post('/auth/email/change', { email: newEmail });
      await refreshUser();
      setCooldown(r.data.retry_after || 60); setEditing(false); setNewEmail('');
      toast(r.data.message, 'success');
    } catch (e) { setError(errorMessage(e, 'Adresse refusée.')); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Vérifiez votre email" subtitle={`Nous avons envoyé un code à 6 chiffres à ${user.email}.`}>
      <div className="space-y-6">
        <div className="flex justify-between gap-2" onPaste={(e) => { e.preventDefault(); setAt(0, e.clipboardData.getData('text')); }}>
          {digits.map((d, i) => (
            <input key={i} ref={(el) => (refs.current[i] = el)} value={d} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={6} aria-label={`Chiffre ${i + 1}`} readOnly={busy}
              onChange={(e) => setAt(i, e.target.value)} onKeyDown={(e) => onKey(i, e)} onFocus={(e) => e.target.select()}
              className={`w-full aspect-square max-w-[56px] text-center text-2xl font-extrabold rounded-xl border-2 bg-white text-navy transition focus:outline-none focus:border-bordeaux focus:ring-4 focus:ring-bordeaux/10 ${error ? 'border-red-400' : 'border-navy/10'}`} />
          ))}
        </div>
        {error && <p className="text-sm text-red-600 flex items-center gap-1.5" role="alert"><i className="fa-solid fa-circle-exclamation"></i>{error}</p>}

        <button type="button" disabled={busy || code.length < 6} onClick={() => submit(code)} className="btn-primary w-full !py-3.5">
          {busy ? <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div> : 'Valider mon email'}
        </button>

        <div className="text-sm text-center text-navy/60 space-y-2">
          <p>Code valable 10 minutes. Pensez à vérifier vos courriers indésirables.</p>
          <button type="button" disabled={cooldown > 0} onClick={resend} className="font-bold text-bordeaux disabled:text-navy/30 hover:underline">
            {cooldown > 0 ? `Renvoyer le code dans ${cooldown} s` : 'Renvoyer le code'}
          </button>
        </div>

        <div className="pt-4 border-t border-vert-soft text-sm text-center space-y-3">
          {editing ? (
            <form onSubmit={changeEmail} className="space-y-3 text-left">
              <label className="label-field" htmlFor="new-email">Nouvelle adresse email</label>
              <input id="new-email" type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="input-field" placeholder="vous@exemple.com" />
              <div className="flex gap-3"><button type="button" className="btn-outline flex-1 !py-2" onClick={() => setEditing(false)}>Annuler</button><button disabled={busy} className="btn-primary flex-1 !py-2">Envoyer le code</button></div>
            </form>
          ) : (
            <button type="button" onClick={() => setEditing(true)} className="text-navy/70 hover:text-bordeaux">Mauvaise adresse ? <span className="font-bold underline">La modifier</span></button>
          )}
          <button type="button" onClick={async () => { await logout(); navigate('/login'); }} className="block mx-auto text-navy/40 hover:text-navy">Se déconnecter</button>
        </div>
      </div>
    </AuthShell>
  );
};

export default VerifyEmail;
