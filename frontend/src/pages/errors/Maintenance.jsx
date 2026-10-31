import React from 'react';
import { Link } from 'react-router-dom';
import ErrorScreen from '../../components/ErrorScreen';
import { useStatus } from '../../context/StatusContext';

// Affichée à tous les non-administrateurs quand la plateforme est arrêtée
export default function Maintenance() {
  const { maintenance, refresh } = useStatus();
  return (
    <ErrorScreen
      code="503"
      icon="fa-screwdriver-wrench"
      tone="navy"
      title="Desby est en maintenance"
      message={maintenance.message || 'Nous revenons très vite.'}
      actions={
        <>
          <button onClick={refresh} className="btn-primary"><i className="fa-solid fa-rotate-right"></i> Réessayer</button>
          <Link to="/login" className="btn-ghost text-sm">Accès administrateur</Link>
        </>
      }
    >
      {maintenance.eta && (
        <div className="inline-flex items-center gap-2 bg-white rounded-full px-4 py-2 text-sm font-semibold shadow-soft">
          <i className="fa-regular fa-clock text-bordeaux"></i> Retour estimé : {maintenance.eta}
        </div>
      )}
    </ErrorScreen>
  );
}
