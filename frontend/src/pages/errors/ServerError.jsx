import React from 'react';
import { Link } from 'react-router-dom';
import ErrorScreen from '../../components/ErrorScreen';

// Page d'erreur inattendue (utilisée par l'ErrorBoundary)
export default function ServerError({ error, onRetry }) {
  return (
    <ErrorScreen
      code="500"
      icon="fa-bolt"
      title="Oups, quelque chose s'est mal passé"
      message="Une erreur inattendue s'est produite. Vos données sont en sécurité : rechargez la page ou revenez à l'accueil."
      actions={
        <>
          <button onClick={() => (onRetry ? onRetry() : window.location.reload())} className="btn-primary"><i className="fa-solid fa-rotate-right"></i> Recharger la page</button>
          <Link to="/" onClick={onRetry} className="btn-outline">Retour à l'accueil</Link>
        </>
      }
    >
      {import.meta.env.DEV && error && (
        <pre className="text-left text-xs bg-white rounded-xl p-4 overflow-auto max-h-40 text-red-600">{String(error?.stack || error)}</pre>
      )}
    </ErrorScreen>
  );
}
