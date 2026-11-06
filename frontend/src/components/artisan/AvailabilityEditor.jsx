import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api, { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const DAYS = [
  { n: 1, label: 'Lundi' }, { n: 2, label: 'Mardi' }, { n: 3, label: 'Mercredi' }, { n: 4, label: 'Jeudi' },
  { n: 5, label: 'Vendredi' }, { n: 6, label: 'Samedi' }, { n: 0, label: 'Dimanche' },
];

const defaults = () => DAYS.map((d) => ({ day_of_week: d.n, is_available: d.n >= 1 && d.n <= 5, start_time: '08:00', end_time: '17:00' }));

export default function AvailabilityEditor() {
  const toast = useToast();
  const [days, setDays] = useState(defaults());
  const [saving, setSaving] = useState(false);
  const [configured, setConfigured] = useState(false);

  useEffect(() => {
    api.get('/artisan/availabilities').then((res) => {
      const rows = res.data.availabilities;
      if (!rows.length) return;
      setConfigured(true);
      setDays(DAYS.map((d) => {
        const r = rows.find((x) => x.day_of_week === d.n);
        return r ? { day_of_week: d.n, is_available: !!r.is_available, start_time: r.start_time.slice(0, 5), end_time: r.end_time.slice(0, 5) } : { ...defaults().find((x) => x.day_of_week === d.n), is_available: false };
      }));
    }).catch(() => toast('Impossible de charger votre planning.', 'error'));
  }, []);

  const update = (n, patch) => setDays((ds) => ds.map((d) => (d.day_of_week === n ? { ...d, ...patch } : d)));

  const save = async () => {
    if (days.some((d) => d.is_available && d.end_time <= d.start_time)) return toast("L'heure de fin doit être après l'heure de début.", 'error');
    setSaving(true);
    try {
      await api.put('/artisan/availabilities', { days });
      setConfigured(true);
      toast('Planning enregistré. Les clients voient vos créneaux libres.');
    } catch (e) {
      toast(errorMessage(e, "Erreur d'enregistrement."), 'error');
    } finally { setSaving(false); }
  };

  const active = days.filter((d) => d.is_available).length;

  return (
    <div className="card max-w-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-heading text-xl font-bold">Mes disponibilités</h3>
          <p className="text-sm text-navy/55 mt-1">Les clients ne peuvent réserver que sur les créneaux de 2 h que vous ouvrez ici.</p>
        </div>
        <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-vert-soft text-vert self-start">{active} jour{active > 1 ? 's' : ''} ouvert{active > 1 ? 's' : ''}</span>
      </div>

      {!configured && (
        <div className="rounded-xl bg-sun-soft text-navy text-sm p-4 flex gap-3"><i className="fa-solid fa-circle-info mt-0.5"></i>Vous n'avez pas encore défini de planning : par défaut les clients peuvent réserver de 8 h à 18 h tous les jours.</div>
      )}

      <div className="space-y-2.5">
        {days.map((d) => (
          <motion.div key={d.day_of_week} layout className={`flex flex-wrap items-center gap-4 p-4 rounded-2xl border-2 transition-colors ${d.is_available ? 'border-vert-line bg-white' : 'border-transparent bg-vert-pale'}`}>
            <button
              type="button"
              onClick={() => update(d.day_of_week, { is_available: !d.is_available })}
              className={`relative h-7 w-12 rounded-full transition-colors duration-300 shrink-0 ${d.is_available ? 'bg-vert' : 'bg-navy/20'}`}
              aria-label={`Basculer ${DAYS.find((x) => x.n === d.day_of_week).label}`}
            >
              <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow ${d.is_available ? 'right-1' : 'left-1'}`} />
            </button>
            <span className={`w-24 font-semibold ${d.is_available ? '' : 'text-navy/40'}`}>{DAYS.find((x) => x.n === d.day_of_week).label}</span>
            {d.is_available ? (
              <div className="flex items-center gap-2 ml-auto">
                <input type="time" value={d.start_time} onChange={(e) => update(d.day_of_week, { start_time: e.target.value })} className="input-field !py-2 !w-auto" />
                <span className="text-navy/40">→</span>
                <input type="time" value={d.end_time} onChange={(e) => update(d.day_of_week, { end_time: e.target.value })} className="input-field !py-2 !w-auto" />
              </div>
            ) : <span className="ml-auto text-sm text-navy/35">Fermé</span>}
          </motion.div>
        ))}
      </div>

      <button onClick={save} disabled={saving} className="btn-primary !py-3">{saving ? 'Enregistrement…' : 'Enregistrer mon planning'}</button>
    </div>
  );
}
