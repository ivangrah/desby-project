import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import api from '../services/api';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, text: 'Très faible', color: 'bg-red-500' });

  const token = searchParams.get('token');
  const email = searchParams.get('email');

  // Si pas de token ou email, erreur
  const isInvalid = !token || !email;

  // Password strength check
  useEffect(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    let strengthText = 'Très faible';
    let strengthColor = 'bg-red-500';

    if (score === 3 || score === 4) {
      strengthText = 'Moyen';
      strengthColor = 'bg-yellow-500';
    } else if (score === 5) {
      strengthText = 'Fort';
      strengthColor = 'bg-vert';
    }

    setPasswordStrength({ score, text: strengthText, color: strengthColor });
  }, [password]);

  const FieldError = ({ field }) => {
    if (!fieldErrors[field]) return null;
    return (
      <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
        <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
        {fieldErrors[field][0]}
      </p>
    );
  };

  const hasError = (field) => !!fieldErrors[field];

  const clearFieldError = (field) => {
    if (hasError(field)) {
      setFieldErrors(prev => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});

    // Validation locale
    const errors = {};
    if (!password) {
      errors.password = ['Le nouveau mot de passe est obligatoire.'];
    } else if (passwordStrength.score < 3) {
      errors.password = ['Le mot de passe doit contenir au moins 8 caractères avec majuscule, minuscule, chiffre et caractère spécial.'];
    }
    if (!passwordConfirm) {
      errors.password_confirmation = ['Veuillez confirmer le mot de passe.'];
    } else if (password !== passwordConfirm) {
      errors.password_confirmation = ['Les mots de passe ne correspondent pas.'];
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);

    try {
      await api.post('/auth/reset-password', {
        email,
        token,
        password,
        password_confirmation: passwordConfirm,
      });
      setSuccess(true);
    } catch (err) {
      if (err.response?.data?.errors) {
        setFieldErrors(err.response.data.errors);
      } else {
        setFieldErrors({ password: ['Erreur de connexion au serveur. Veuillez réessayer.'] });
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Lien invalide
  if (isInvalid) {
    return (
      <AuthShell>
        <div className="space-y-6 bg-white p-8 sm:p-10 rounded-2xl shadow-card text-center">
          <div className="mx-auto w-16 h-16 bg-red-50 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="font-heading text-2xl font-bold text-navy">Lien invalide</h2>
          <p className="text-navy/60 text-sm">
            Ce lien de réinitialisation est invalide ou a expiré. Veuillez en demander un nouveau.
          </p>
          <Link 
            to="/forgot-password" 
            className="btn-primary w-full !py-3.5"
          >
            Demander un nouveau lien
          </Link>
        </div>
      </AuthShell>
    );
  }

  // Succès
  if (success) {
    return (
      <AuthShell>
        <div className="space-y-6 bg-white p-8 sm:p-10 rounded-2xl shadow-card text-center">
          <div className="mx-auto w-16 h-16 bg-vert/10 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-vert" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="font-heading text-2xl font-bold text-navy">Mot de passe réinitialisé !</h2>
          <p className="text-navy/60 text-sm leading-relaxed">
            Votre mot de passe a été modifié avec succès. Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.
          </p>
          <Link 
            to="/login" 
            className="btn-primary w-full !py-3.5"
          >
            Se connecter
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
        <div className="space-y-8 bg-white p-8 sm:p-10 rounded-2xl shadow-card">
        {/* Header */}
        <div className="text-center">
          <h2 className="font-heading text-2xl font-bold text-navy">Nouveau mot de passe</h2>
          <p className="text-sm text-navy/60 mt-2">
            Choisissez un nouveau mot de passe pour votre compte <strong className="text-navy">{email}</strong>
          </p>
        </div>

        {/* Token/email errors */}
        {(fieldErrors.token || fieldErrors.email) && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-md text-sm" role="alert">
            <p className="font-medium">Erreur</p>
            <p>{fieldErrors.token?.[0] || fieldErrors.email?.[0]}</p>
            <Link to="/forgot-password" className="text-bordeaux font-semibold hover:underline mt-2 inline-block">
              Demander un nouveau lien →
            </Link>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div>
            <label className="label-field" htmlFor="reset-password">Nouveau mot de passe</label>
            <input
              id="reset-password"
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); clearFieldError('password'); }}
              placeholder="Minimum 8 caractères"
              className={`input-field ${hasError('password') ? 'border-red-500 ring-1 ring-red-500' : ''}`}
              autoFocus
            />
            {/* Strength indicator */}
            {password && (
              <div className="mt-2 space-y-1">
                <div className="h-1 w-full bg-vert-soft rounded-full overflow-hidden">
                  <div 
                    className={`h-full ${passwordStrength.color} transition-all duration-300`} 
                    style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] text-navy/45">Force : <strong>{passwordStrength.text}</strong></span>
              </div>
            )}
            <FieldError field="password" />
          </div>

          <div>
            <label className="label-field" htmlFor="reset-password-confirm">Confirmer le mot de passe</label>
            <input
              id="reset-password-confirm"
              type="password"
              value={passwordConfirm}
              onChange={(e) => { setPasswordConfirm(e.target.value); clearFieldError('password_confirmation'); }}
              placeholder="Ressaisir le mot de passe"
              className={`input-field ${hasError('password_confirmation') ? 'border-red-500 ring-1 ring-red-500' : ''}`}
            />
            <FieldError field="password_confirmation" />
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
                'Réinitialiser le mot de passe'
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

export default ResetPassword;
