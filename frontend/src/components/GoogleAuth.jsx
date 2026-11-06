import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PhoneField from './PhoneField';
import { phoneError } from '../data/geo';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
let gsiPromise;
const loadGsi = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = resolve;
      s.onerror = () => { gsiPromise = null; reject(new Error('gsi')); };
      document.head.appendChild(s);
    });
  }
  return gsiPromise;
};

const home = (u) => (u.role === 'artisan' ? '/artisan/dashboard' : u.role === 'admin' ? '/admin/dashboard' : '/dashboard');

// Bouton « Continuer avec Google » + étape de finalisation pour les nouveaux comptes
const GoogleAuth = () => {
  const { googleLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const btn = useRef(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(null); // { credential, profile }
  const [role, setRole] = useState('client');
  const [phone, setPhone] = useState('+225');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (payload) => {
    setBusy(true); setError('');
    try {
      const res = await googleLogin(payload);
      if (res.needs_signup) { setPending({ credential: payload.credential, profile: res.profile }); return; }
      navigate(home(res.user));
    } catch (err) {
      const d = err.response?.data;
      const msg = d?.errors?.phone?.[0] || d?.message || 'Connexion Google impossible.';
      if (pending) setError(msg); else toast(msg, 'error');
    } finally { setBusy(false); }
  };

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    loadGsi().then(() => {
      if (cancelled || !btn.current) return;
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: (r) => submit({ credential: r.credential }),
      });
      window.google.accounts.id.renderButton(btn.current, {
        theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: 'fr',
        width: Math.min(360, btn.current.parentElement?.clientWidth || 360),
      });
    }).catch(() => setFailed(true));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!CLIENT_ID) return null;

  return (
    <>
      <div className="flex items-center gap-4 text-xs text-navy/40 font-medium" aria-hidden="true">
        <span className="h-px flex-1 bg-navy/10" />
        <span>ou</span>
        <span className="h-px flex-1 bg-navy/10" />
      </div>
      <div className="flex justify-center min-h-[44px]">
        {failed ? <p className="text-sm text-navy/50">Google est inaccessible pour le moment.</p> : <div ref={btn} />}
      </div>

      {pending && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel max-w-md">
            <h3 className="font-heading text-2xl font-bold text-navy">Bienvenue {pending.profile.first_name} 👋</h3>
            <p className="text-sm text-navy/60 mt-1">Dernière étape pour créer votre compte avec <strong>{pending.profile.email}</strong>.</p>

            <p className="label-field mt-6">Je suis…</p>
            <div className="grid grid-cols-2 gap-3">
              {[['client', 'Un client'], ['artisan', 'Un technicien']].map(([v, l]) => (
                <button key={v} type="button" onClick={() => setRole(v)} aria-pressed={role === v}
                  className={`rounded-xl border-2 py-3 font-semibold transition ${role === v ? 'border-navy bg-navy text-white' : 'border-vert-line text-navy hover:border-navy/40'}`}>{l}</button>
              ))}
            </div>

            <label className="label-field mt-5" htmlFor="g-phone">Téléphone</label>
            <PhoneField id="g-phone" value={phone} onChange={setPhone} invalid={!!error} />
            {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}

            <div className="flex gap-3 mt-6">
              <button type="button" className="btn-outline flex-1" onClick={() => setPending(null)}>Annuler</button>
              <button type="button" disabled={busy} className="btn-primary flex-1"
                onClick={() => {
                  const pe = phoneError(phone); if (pe) { setError(pe); return; }
                  submit({ credential: pending.credential, role, phone });
                }}>
                {busy ? '…' : 'Créer mon compte'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default GoogleAuth;
