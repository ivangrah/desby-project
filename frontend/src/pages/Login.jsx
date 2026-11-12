import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import IconField from '../components/IconField';
import AuthShell from '../components/AuthShell';
import { errorMessage } from '../services/api';
// Illustration : retirée pour épurer la page de connexion
// import loginIllustration from '../assets/login-technician.png';
import GoogleAuth from '../components/GoogleAuth';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  // Helper: affiche l'erreur sous un input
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

    // Validation locale
    const localErrors = {};
    if (!email.trim()) localErrors.email = ['L\'adresse email est obligatoire.'];
    if (!password) localErrors.password = ['Le mot de passe est obligatoire.'];

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setSubmitting(false);
      return;
    }

    try {
      const user = await login(email, password);
      if (user.role === 'artisan') {
        navigate('/artisan/dashboard');
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      // err vient de AuthContext → contient { message, errors }
      if (err.errors) {
        setFieldErrors(err.errors);
      } else {
        setFieldErrors({ email: [errorMessage(err, 'Erreur de connexion au serveur.')] });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const hasError = (field) => !!fieldErrors[field];

  return (
    <AuthShell
      title="Bon retour"
      subtitle="Connectez-vous pour suivre vos réservations et vos messages."
      illustration={undefined}
      illustrationAlt=""
    >
        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div>
            <label className="label-field" htmlFor="login-email">Adresse Email</label>
            <IconField icon="fa-envelope"><input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (hasError('email')) setFieldErrors(prev => { const { email, ...rest } = prev; return rest; }); }}
              placeholder="votre.adresse@exemple.com"
              className={`input-field ${hasError('email') ? 'border-red-500 ring-1 ring-red-500' : ''}`}
            /></IconField>
            <FieldError field="email" />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="label-field mb-0" htmlFor="login-password">Mot de passe</label>
              <Link to="/forgot-password" className="text-xs text-bordeaux hover:underline">Mot de passe oublié ?</Link>
            </div>
            <IconField icon="fa-lock" password><input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); if (hasError('password')) setFieldErrors(prev => { const { password, ...rest } = prev; return rest; }); }}
              placeholder="••••••••"
              className={`input-field ${hasError('password') ? 'border-red-500 ring-1 ring-red-500' : ''}`}
            /></IconField>
            <FieldError field="password" />
          </div>

          <div className="flex items-center">
            <input
              id="remember_me"
              name="remember_me"
              type="checkbox"
              className="h-4 w-4 text-bordeaux focus:ring-bordeaux border-vert-line rounded"
            />
            <label htmlFor="remember_me" className="ml-2 block text-sm text-navy font-medium">
              Se souvenir de moi
            </label>
          </div>

          <div>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full !py-3.5"
            >
              Se connecter
            </button>
          </div>
        </form>

        <GoogleAuth />

        {/* Register Link */}
        <div className="text-center pt-4 border-t border-vert-soft text-sm">
          <span className="text-navy/60">Pas encore de compte ? </span>
          <Link to="/register" className="text-bordeaux font-bold hover:underline">
            Inscrivez-vous ici
          </Link>
        </div>
    </AuthShell>
  );
};

export default Login;
