import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import IconField from '../components/IconField';
import PhoneField from '../components/PhoneField';
import CitySelect from '../components/CitySelect';
import { phoneError } from '../data/geo';
import AuthShell from '../components/AuthShell';
// Illustration propre à l'inscription (l'ingénieur/constructeur)
import registerIllustration from '../assets/register-engineer.png';
import GoogleAuth from '../components/GoogleAuth';
import { AnimatePresence, motion } from 'framer-motion';
import api, { errorMessage } from '../services/api';
import { getCategoryIcon } from '../utils/iconHelper';
import { gsap, prefersReducedMotion } from '../lib/motion';

// Composant pour afficher l'erreur sous un champ
const FieldError = ({ errors, field }) => {
  if (!errors[field]) return null;
  return (
    <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
      <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
      {errors[field][0]}
    </p>
  );
};

const Register = () => {
  const [step, setStep] = useState(1);
  const [role, setRole] = useState(''); // 'client' or 'artisan'
  
  // Form Data
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [emailHint, setEmailHint] = useState(null); // { reason, suggestion } renvoyé par /auth/email/check
  const [phone, setPhone] = useState('+225');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [city, setCity] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Artisan Specific Data
  const [bio, setBio] = useState('');
  const [experience, setExperience] = useState('0');
  const [categories, setCategories] = useState([]);
  const [selectedCats, setSelectedCats] = useState([]);

  // UI state
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, text: 'Très faible', color: 'bg-red-500' });

  const { register } = useAuth();
  const navigate = useNavigate();
  const step1Ref = useRef(null);
  const continueBtnRef = useRef(null);

  // ── Micro-animations GSAP (discret) ──
  // Titre du panneau : fade léger au chargement de la page
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const h1 = document.querySelector('.auth-form h1');
    if (!h1) return undefined;
    const t = gsap.from(h1, { opacity: 0, y: 10, duration: 0.5, ease: 'power2.out' });
    return () => t.kill();
  }, []);

  // Les deux cartes « Qui êtes-vous ? » entrent en cascade (stagger 0,12)
  useEffect(() => {
    if (step !== 1 || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.role-card', {
        opacity: 0, y: 24, duration: 0.6, stagger: 0.12, ease: 'power2.out',
        clearProps: 'opacity,transform',
      });
    }, step1Ref);
    return () => ctx.revert();
  }, [step]);

  // Le bouton Continuer pulse subtilement quand une carte est sélectionnée
  useEffect(() => {
    if (step !== 1 || !role || prefersReducedMotion() || !continueBtnRef.current) return undefined;
    const t = gsap.to(continueBtnRef.current, {
      scale: 1.045, duration: 0.9, repeat: -1, yoyo: true, ease: 'sine.inOut',
    });
    return () => { t.kill(); gsap.set(continueBtnRef.current, { scale: 1 }); };
  }, [step, role]);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await api.get('/categories');
        setCategories(res.data.categories);
      } catch (e) {
        console.error("Erreur de récupération des métiers", e);
      }
    };
    fetchCats();
  }, []);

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

  // Helper pour savoir si un champ a une erreur
  const hasError = (field) => !!fieldErrors[field];

  // Helper pour supprimer l'erreur d'un champ quand l'utilisateur le modifie
  const clearFieldError = (field) => {
    if (hasError(field)) {
      setFieldErrors(prev => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  // Classe input conditionnelle
  const inputClass = (field) => 
    `input-field ${hasError(field) ? 'border-red-500 ring-1 ring-red-500' : ''}`;

  const validateStep2 = () => {
    const errors = {};

    if (!firstName.trim()) errors.first_name = ['Le prénom est obligatoire.'];
    if (!lastName.trim()) errors.last_name = ['Le nom de famille est obligatoire.'];
    if (!email.trim()) {
      errors.email = ['L\'adresse email est obligatoire.'];
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = ['L\'adresse email n\'est pas valide.'];
    }
    if (!phone.trim()) {
      errors.phone = ['Le numéro de téléphone est obligatoire.'];
    } else if (phoneError(phone)) {
      errors.phone = [phoneError(phone)];
    }
    if (!password) {
      errors.password = ['Le mot de passe est obligatoire.'];
    } else if (passwordStrength.score < 3) {
      errors.password = ['Le mot de passe doit contenir au moins 8 caractères avec majuscule, minuscule, chiffre et caractère spécial.'];
    }
    if (!passwordConfirm) {
      errors.password_confirmation = ['Veuillez confirmer le mot de passe.'];
    } else if (password !== passwordConfirm) {
      errors.password_confirmation = ['Les mots de passe ne correspondent pas.'];
    }

    if (!acceptedTerms) {
      errors.accepted_terms = ['Vous devez accepter les conditions d\'utilisation et la politique de confidentialité.'];
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (step === 1) {
      if (!role) {
        setFieldErrors({ role: ['Veuillez sélectionner un type de compte.'] });
        return;
      }
      setFieldErrors({});
      setStep(2);
    } else if (step === 2) {
      if (!validateStep2()) return;
      if (role === 'client') {
        handleRegister(); // Client s'inscrit direct
      } else {
        setStep(3); // Artisan va à l'étape 3
      }
    }
  };

  const handleBack = () => {
    setFieldErrors({});
    setStep((prev) => prev - 1);
  };

  const handleCatToggle = (id) => {
    setSelectedCats((prev) => 
      prev.includes(id) ? prev.filter((catId) => catId !== id) : [...prev, id]
    );
    clearFieldError('category_ids');
  };

  const handleRegister = async () => {
    // Validation step 3 pour artisan
    if (role === 'artisan' && step === 3) {
      const errors = {};
      if (selectedCats.length === 0) {
        errors.category_ids = ['Veuillez sélectionner au moins un domaine d\'activité.'];
      }
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return;
      }
    }

    setFieldErrors({});
    setSubmitting(true);

    let ref = null;
    try { ref = localStorage.getItem('desby_ref'); } catch { /* stockage indisponible */ }

    const formData = {
      first_name: firstName,
      last_name: lastName,
      email: email,
      phone: phone,
      password: password,
      password_confirmation: passwordConfirm,
      role: role,
      city: city,
      accepted_terms: acceptedTerms,
    };
    if (ref) formData.referral_code = ref;

    if (role === 'artisan') {
      formData.bio = bio;
      formData.experience_years = parseInt(experience);
      formData.category_ids = selectedCats;
      formData.intervention_zones = [city || 'Abidjan'];
    }

    try {
      await register(formData);
      try { localStorage.removeItem('desby_ref'); } catch { /* stockage indisponible */ }
      // Le compte est créé : un code a été envoyé par email, il faut le saisir pour accéder à son espace
      navigate('/verify-email', { state: { fresh: true } });
    } catch (err) {
      // err contient { message, errors } renvoyé par le backend
      if (err.errors) {
        setFieldErrors(err.errors);
        // Si les erreurs concernent des champs de l'étape 2, revenir à cette étape
        const step2Fields = ['first_name', 'last_name', 'email', 'phone', 'password', 'password_confirmation'];
        const hasStep2Error = Object.keys(err.errors).some(key => step2Fields.includes(key));
        if (hasStep2Error && step === 3) {
          setStep(2);
        }
      } else {
        setFieldErrors({ general: [errorMessage(err, 'Erreur lors de l\'inscription. Veuillez réessayer.')] });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const maxSteps = role === 'artisan' ? 3 : 2;

  return (
    <AuthShell
      wide
      compact
      title="Créer votre compte"
      subtitle="Rejoignez Desby en quelques étapes."
      illustration={registerIllustration}
      illustrationAlt="Ingénieur Desby"
      aside={
        <>
          <h2 className="font-heading text-4xl font-bold leading-tight">
            {role === 'artisan' ? 'Faites connaître votre savoir-faire.' : 'Trouvez le bon artisan, en toute confiance.'}
          </h2>
          <p className="text-white/70">
            {role === 'artisan'
              ? 'Créez votre profil, recevez des demandes près de chez vous et développez votre clientèle.'
              : 'Comparez les profils, réservez en ligne et laissez un avis après chaque intervention.'}
          </p>
        </>
      }
    >
        {/* Indicateur d'étapes */}
        <div className="flex items-center gap-3">
          {[...Array(maxSteps)].map((_, i) => (
            <div key={i} className="flex-1 h-2 rounded-full bg-vert-line overflow-hidden">
              <motion.div
                className="h-full bg-bordeaux rounded-full"
                initial={false}
                animate={{ width: i + 1 <= step ? '100%' : '0%' }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          ))}
          <span className="text-xs text-navy/50 font-bold whitespace-nowrap">Étape {step}/{maxSteps}</span>
        </div>

        {/* Erreur générale (si aucun champ spécifique ne correspond) */}
        {fieldErrors.general && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-md text-sm" role="alert">
            <p className="font-medium">Erreur</p>
            <p>{fieldErrors.general[0]}</p>
          </div>
        )}

        <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
        {/* STEP 1: Role Selection */}
        {step === 1 && (
          <div ref={step1Ref} className="space-y-5">
            <div className="font-semibold text-navy">Qui êtes-vous ?</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <button
                type="button"
                onClick={() => { setRole('client'); clearFieldError('role'); }}
                aria-pressed={role === 'client'}
                className={`role-card relative p-6 border-2 rounded-2xl bg-white text-center flex flex-col items-center justify-center space-y-4 hover:-translate-y-1 hover:shadow-card active:scale-[.98] transition-all duration-300 ${
                  role === 'client'
                    ? 'border-bordeaux shadow-elevated scale-[1.02]'
                    : hasError('role') ? 'border-red-400 hover:border-bordeaux/50' : 'border-vert-line hover:border-bordeaux/50'
                }`}
              >
                <span className={`h-16 w-16 rounded-2xl flex items-center justify-center text-2xl transition-all duration-500 ${role === 'client' ? 'bg-bordeaux text-white rotate-[-8deg] scale-110' : 'bg-vert-soft text-vert'}`}><i className="fa-solid fa-house-user"></i></span>
                <span className="font-heading text-xl font-bold text-navy">Je suis un Client</span>
                <span className="text-xs text-navy/60">Je cherche des artisans professionnels et qualifiés.</span>
                <AnimatePresence>
                  {role === 'client' && (
                    <motion.span
                      initial={{ scale: 0, rotate: -90 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0, rotate: 90 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                      className="absolute top-3 right-3 h-6 w-6 rounded-full bg-bordeaux text-white grid place-items-center shadow-md"
                      aria-hidden="true"
                    >
                      <i className="fa-solid fa-check text-[10px]"></i>
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
              <button
                type="button"
                onClick={() => { setRole('artisan'); clearFieldError('role'); }}
                aria-pressed={role === 'artisan'}
                className={`role-card relative p-6 border-2 rounded-2xl bg-white text-center flex flex-col items-center justify-center space-y-4 hover:-translate-y-1 hover:shadow-card active:scale-[.98] transition-all duration-300 ${
                  role === 'artisan'
                    ? 'border-bordeaux shadow-elevated scale-[1.02]'
                    : hasError('role') ? 'border-red-400 hover:border-bordeaux/50' : 'border-vert-line hover:border-bordeaux/50'
                }`}
              >
                <span className={`h-16 w-16 rounded-2xl flex items-center justify-center text-2xl transition-all duration-500 ${role === 'artisan' ? 'bg-bordeaux text-white rotate-[-8deg] scale-110' : 'bg-vert-soft text-vert'}`}><i className="fa-solid fa-screwdriver-wrench"></i></span>
                <span className="font-heading text-xl font-bold text-navy">Je suis un Artisan</span>
                <span className="text-xs text-navy/60">Je propose mes services qualifiés sur la plateforme.</span>
                <AnimatePresence>
                  {role === 'artisan' && (
                    <motion.span
                      initial={{ scale: 0, rotate: -90 }}
                      animate={{ scale: 1, rotate: 0 }}
                      exit={{ scale: 0, rotate: 90 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                      className="absolute top-3 right-3 h-6 w-6 rounded-full bg-bordeaux text-white grid place-items-center shadow-md"
                      aria-hidden="true"
                    >
                      <i className="fa-solid fa-check text-[10px]"></i>
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            </div>
            <FieldError errors={fieldErrors} field="role" />
            <GoogleAuth />
          </div>
        )}

        {/* STEP 2: Personal details */}
        {step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="label-field" htmlFor="first_name">Prénom *</label>
              <IconField icon="fa-user"><input
                id="first_name"
                type="text"
                value={firstName}
                onChange={(e) => { setFirstName(e.target.value); clearFieldError('first_name'); }}
                placeholder="Ex: Kouassi"
                className={inputClass('first_name')}
              /></IconField>
              <FieldError errors={fieldErrors} field="first_name" />
            </div>
            <div>
              <label className="label-field" htmlFor="last_name">Nom de famille *</label>
              <IconField icon="fa-user"><input
                id="last_name"
                type="text"
                value={lastName}
                onChange={(e) => { setLastName(e.target.value); clearFieldError('last_name'); }}
                placeholder="Ex: Koffi"
                className={inputClass('last_name')}
              /></IconField>
              <FieldError errors={fieldErrors} field="last_name" />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field" htmlFor="reg-email">Adresse Email *</label>
              <IconField icon="fa-envelope"><input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setEmailHint(null); clearFieldError('email'); }}
                onBlur={async () => {
                  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
                  try { const r = await api.post('/auth/email/check', { email }); setEmailHint(r.data.ok ? null : r.data); } catch { /* la validation finale se fait à l'envoi */ }
                }}
                placeholder="nom@exemple.com"
                className={inputClass('email')}
              /></IconField>
              {emailHint && !fieldErrors.email && (
                <p className="mt-1.5 text-xs text-red-600">
                  {emailHint.reason}{' '}
                  {emailHint.suggestion && <button type="button" className="font-bold underline" onClick={() => { setEmail(emailHint.suggestion); setEmailHint(null); }}>Utiliser {emailHint.suggestion}</button>}
                </p>
              )}
              <FieldError errors={fieldErrors} field="email" />
            </div>
            <div className="sm:col-span-2">
              <label className="label-field" htmlFor="phone">Téléphone *</label>
              <PhoneField id="phone" value={phone} invalid={!!fieldErrors.phone} onChange={(v) => { setPhone(v); clearFieldError('phone'); }} />
              <FieldError errors={fieldErrors} field="phone" />
            </div>
            <div>
              <label className="label-field" htmlFor="city">Ville de résidence</label>
              <CitySelect id="city" value={city} onChange={setCity} />
            </div>
            <div className="hidden sm:block"></div> {/* Spacer */}
            <div>
              <label className="label-field" htmlFor="reg-password">Mot de passe *</label>
              <IconField icon="fa-lock" password><input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); clearFieldError('password'); }}
                placeholder="Minimum 8 caractères"
                className={inputClass('password')}
              /></IconField>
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
              <FieldError errors={fieldErrors} field="password" />
            </div>
            <div>
              <label className="label-field" htmlFor="password_confirm">Confirmer mot de passe *</label>
              <IconField icon="fa-lock" password><input
                id="password_confirm"
                type="password"
                value={passwordConfirm}
                onChange={(e) => { setPasswordConfirm(e.target.value); clearFieldError('password_confirmation'); }}
                placeholder="Ressaisir le mot de passe"
                className={inputClass('password_confirmation')}
              /></IconField>
              <FieldError errors={fieldErrors} field="password_confirmation" />
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => { setAcceptedTerms(e.target.checked); if (e.target.checked) clearFieldError('accepted_terms'); }}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-navy/20 text-bordeaux focus:ring-bordeaux"
                />
                <span className="text-xs text-navy/70 leading-relaxed">
                  J'accepte les <Link to="/guide" className="text-bordeaux font-semibold hover:underline">conditions d'utilisation</Link> et la{' '}
                  <Link to="/guide" className="text-bordeaux font-semibold hover:underline">politique de confidentialité</Link> de Desby.
                </span>
              </label>
              <FieldError errors={fieldErrors} field="accepted_terms" />
            </div>
          </div>
        )}

        {/* STEP 3: Professional details (Artisan only) */}
        {step === 3 && role === 'artisan' && (
          <div className="space-y-6">
            <div>
              <label className="label-field">Domaine(s) d'activité * (sélectionnez un ou plusieurs)</label>
              <div className={`grid grid-cols-2 gap-2.5 max-h-56 overflow-y-auto p-1 rounded-xl ${hasError('category_ids') ? 'ring-2 ring-red-500' : ''}`}>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCatToggle(cat.id)}
                    className={`px-3 py-2.5 text-left rounded-xl text-sm font-semibold border-2 flex items-center justify-between transition-all duration-300 active:scale-95 ${
                      selectedCats.includes(cat.id)
                        ? 'border-bordeaux bg-bordeaux text-white shadow-soft'
                        : 'border-vert-line bg-white text-navy hover:border-bordeaux/40 hover:-translate-y-0.5'
                    }`}
                  >
                    <span className="flex items-center">
                      {getCategoryIcon(cat.icon, "mr-2 text-sm")}
                      {cat.name}
                    </span>
                    {selectedCats.includes(cat.id) && <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }}><i className="fa-solid fa-check"></i></motion.span>}
                  </button>
                ))}
              </div>
              <FieldError errors={fieldErrors} field="category_ids" />
            </div>

            <div>
              <label className="label-field" htmlFor="experience">Années d'expérience professionnelle *</label>
              <IconField icon="fa-briefcase"><select
                id="experience"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="input-field"
              >
                <option value="0">Moins de 1 an</option>
                <option value="1">1 an</option>
                <option value="2">2 ans</option>
                <option value="3">3 ans</option>
                <option value="5">5 ans et plus</option>
                <option value="10">10 ans et plus</option>
              </select></IconField>
            </div>

            <div>
              <label className="label-field" htmlFor="bio">Description & Biographie</label>
              <textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Présentez vos services, votre professionnalisme..."
                rows="4"
                className="input-field"
              />
            </div>
          </div>
        )}

        </motion.div>
        </AnimatePresence>

        {/* Controls */}
        <div className="flex justify-between items-center pt-6 border-t border-vert-soft">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={submitting}
              className="btn-outline !py-2.5"
            >
              Retour
            </button>
          ) : (
            <div className="text-sm text-navy/60">
              Déjà un compte ?{' '}
              <Link to="/login" className="text-bordeaux font-bold hover:underline">
                Se connecter
              </Link>
            </div>
          )}

          <button
            type="button"
            ref={continueBtnRef}
            onClick={step === maxSteps ? handleRegister : handleNext}
            disabled={submitting || (step === maxSteps && !acceptedTerms)}
            className="btn-primary !px-8 !py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {step === maxSteps ? 'Finaliser l\'inscription' : 'Continuer'}
          </button>
        </div>
    </AuthShell>
  );
};

export default Register;
