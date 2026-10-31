import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import api from '../services/api';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const FieldError = ({ field }) => {
    if (!fieldErrors[field]) return null;
    return (
      <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
        <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
        {fieldErrors[field][0]}
      </p>
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitting(true);

    if (!email.trim()) {
      setFieldErrors({ email: ['L\'adresse email est obligatoire.'] });
      setSubmitting(false);
      return;
    }

    try {
      await api.post('/auth/forgot-password', { email });
      setSuccess(true);
    } catch (err) {
      if (err.response?.data?.errors) {
        setFieldErrors(err.response.data.errors);
      } else {
        setFieldErrors({ email: ['Erreur de connexion au serveur. Veuillez réessayer.'] });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const hasError = (field) => !!fieldErrors[field];

  if (success) {
    return (
      <AuthShell>
        <div className="space-y-6 bg-white p-8 sm:p-10 rounded-2xl shadow-card text-center">
          <div className="mx-auto w-16 h-16 bg-vert/10 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-vert" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h2 className="font-heading text-2xl font-bold text-navy">Email envoyé !</h2>
          <p className="text-navy/60 text-sm leading-relaxed">
            Si un compte existe avec l'adresse <strong className="text-navy">{email}</strong>, vous recevrez un email avec un lien pour réinitialiser votre mot de passe.
          </p>
          <p className="text-navy/45 text-xs">
            Vérifiez également votre dossier spam. Le lien expire dans 60 minutes.
          </p>
          <div className="pt-4 border-t border-vert-soft space-y-3">
            <Link 
              to="/login" 
              className="btn-primary w-full !py-3.5"
            >
              Retour à la connexion
            </Link>
            <button
              type="button"
              onClick={() => { setSuccess(false); setEmail(''); }}
              className="text-bordeaux text-sm font-semibold hover:underline"
            >
              Renvoyer avec une autre adresse
            </button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
        <div className="space-y-8 bg-white p-8 sm:p-10 rounded-2xl shadow-card">
        {/* Header */}
        <div className="text-center">
          <h2 className="font-heading text-2xl font-bold text-navy">Mot de passe oublié ?</h2>
          <p className="text-sm text-navy/60 mt-2">
            Entrez votre adresse email et nous vous enverrons un lien pour réinitialiser votre mot de passe.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div>
            <label className="label-field" htmlFor="forgot-email">Adresse Email</label>
            <input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (hasError('email')) setFieldErrors({}); }}
              placeholder="votre.adresse@exemple.com"
              className={`input-field ${hasError('email') ? 'border-red-500 ring-1 ring-red-500' : ''}`}
              autoFocus
            />
            <FieldError field="email" />
          </div>

          <div>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full !py-3.5"
            >
              {submitting ? (
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
              ) : (
                'Envoyer le lien de réinitialisation'
              )}
            </button>
          </div>
        </form>

        {/* Back to login */}
        <div className="text-center pt-4 border-t border-vert-soft text-sm">
          <Link to="/login" className="text-bordeaux font-bold hover:underline flex items-center justify-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Retour à la connexion
          </Link>
        </div>
      </div>
    </AuthShell>
  );
};

export default ForgotPassword;
