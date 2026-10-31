import React from 'react';
import { Link } from 'react-router-dom';
import ErrorScreen from '../../components/ErrorScreen';

export default function Forbidden() {
  return (
    <ErrorScreen
      code="403"
      icon="fa-lock"
      tone="navy"
      title="Accès non autorisé"
      message="Votre compte n'a pas les droits nécessaires pour consulter cette page."
      actions={
        <>
          <Link to="/" className="btn-primary"><i className="fa-solid fa-house"></i> Retour à l'accueil</Link>
          <Link to="/login" className="btn-outline">Changer de compte</Link>
        </>
      }
    />
  );
}
