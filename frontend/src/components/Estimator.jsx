import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const STEPS = ['category', 'urgency', 'result'];

export default function Estimator() {
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [step, setStep] = useState(0);
  const [categoryId, setCategoryId] = useState(null);
  const [urgent, setUrgent] = useState(false);
  const [city, setCity] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open && categories.length === 0) {
      api.get('/categories').then((r) => setCategories(r.data.categories || [])).catch(() => setCategories([]));
    }
  }, [open, categories.length]);

  const reset = () => {
    setStep(0); setCategoryId(null); setUrgent(false); setCity(''); setResult(null); setError(null);
  };

  const close = () => { setOpen(false); setTimeout(reset, 300); };

  const fetchEstimate = async () => {
    setLoading(true); setError(null);
    try {
      const r = await api.get('/estimate', { params: { category_id: categoryId, urgent, city: city.trim() || undefined } });
      setResult(r.data);
      setStep(2);
    } catch (e) {
      setError('Estimation indisponible pour le moment.');
    } finally { setLoading(false); }
  };

  const selectedCat = categories.find((c) => c.id === categoryId);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors duration-200 border border-white/20"
      >
        <i className="fa-solid fa-calculator"></i>
        Estimer le coût de mon intervention
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-navy/60 backdrop-blur-sm" onClick={close}>
          <div className="bg-white rounded-3xl shadow-elevated max-w-lg w-full p-6 sm:p-8 space-y-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-2xl font-bold text-navy">Estimateur instantané</h3>
              <button onClick={close} className="h-9 w-9 rounded-full hover:bg-bordeaux-soft flex items-center justify-center" aria-label="Fermer"><i className="fa-solid fa-xmark"></i></button>
            </div>

            {/* Progress */}
            <div className="flex gap-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i <= step ? 'bg-bordeaux' : 'bg-navy/10'}`}></div>
              ))}
            </div>

            {step === 0 && (
              <div className="space-y-4">
                <p className="text-sm text-navy/60">Quel type d'intervention ?</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 overflow-y-auto">
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => { setCategoryId(c.id); setStep(1); }}
                      className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border-2 text-sm font-semibold transition-all ${categoryId === c.id ? 'border-bordeaux bg-bordeaux-soft text-bordeaux' : 'border-navy/10 hover:border-bordeaux/40'}`}
                    >
                      <i className={`${c.icon} text-lg text-bordeaux`}></i>
                      <span className="text-xs">{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <p className="text-sm text-navy/60">C'est urgent ?</p>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setUrgent(false)} className={`p-4 rounded-2xl border-2 text-sm font-semibold transition-all ${!urgent ? 'border-bordeaux bg-bordeaux-soft text-bordeaux' : 'border-navy/10 hover:border-bordeaux/40'}`}>
                    <i className="fa-regular fa-calendar-check text-lg block mb-1"></i> Standard
                    <span className="block text-xs text-navy/50 mt-1">Sous 48h</span>
                  </button>
                  <button onClick={() => setUrgent(true)} className={`p-4 rounded-2xl border-2 text-sm font-semibold transition-all ${urgent ? 'border-bordeaux bg-bordeaux-soft text-bordeaux' : 'border-navy/10 hover:border-bordeaux/40'}`}>
                    <i className="fa-solid fa-bolt text-lg block mb-1"></i> Urgent
                    <span className="block text-xs text-navy/50 mt-1">Dans la journée</span>
                  </button>
                </div>
                <div>
                  <label className="label-field">Ville (facultatif)</label>
                  <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ex : Abidjan" className="input-field" />
                </div>
                <div className="flex gap-2 pt-2">
                  <button onClick={() => setStep(0)} className="btn-ghost !py-2.5 text-sm">Retour</button>
                  <button onClick={fetchEstimate} disabled={loading} className="btn-primary flex-1 !py-2.5 text-sm">
                    {loading ? <i className="fa-solid fa-spinner animate-spin"></i> : <i className="fa-solid fa-calculator"></i>} Estimer
                  </button>
                </div>
              </div>
            )}

            {step === 2 && result && (
              <div className="space-y-5 text-center">
                <div className="rounded-2xl bg-bordeaux-soft p-6">
                  <div className="text-[11px] font-bold uppercase tracking-widest text-bordeaux mb-2">{result.label} · {selectedCat?.name}</div>
                  <div className="font-heading text-4xl font-extrabold text-bordeaux">
                    {result.min.toLocaleString('fr-FR')} – {result.max.toLocaleString('fr-FR')} <span className="text-lg">{result.currency}</span>
                  </div>
                  <p className="text-xs text-navy/50 mt-2">Fourchette indicative basée sur {result.sample_size > 0 ? `${result.sample_size} technicien(s)` : 'les tarifs moyens'} de la plateforme.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button onClick={reset} className="btn-ghost !py-2.5 text-sm">Recommencer</button>
                  <Link to={`/search?category=${categoryId}`} onClick={close} className="btn-primary flex-1 !py-2.5 text-sm">
                    <i className="fa-solid fa-magnifying-glass"></i> Trouver un technicien
                  </Link>
                </div>
              </div>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        </div>
      )}
    </>
  );
}
