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
      {error?.message && (
        <details className="w-full max-w-md rounded-2xl border border-navy/10 bg-navy/[0.03] px-4 py-3 text-left">
          <summary className="cursor-pointer select-none text-xs font-semibold text-navy/50">Détail technique</summary>
          <p className="mt-2 break-words font-mono text-[11px] leading-snug text-red-600">{String(error.message)}</p>
        </details>
      )}
    </ErrorScreen>
  );
}
