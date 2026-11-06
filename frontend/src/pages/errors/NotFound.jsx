import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorScreen from '../../components/ErrorScreen';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <ErrorScreen
      code="404"
      icon="fa-screwdriver-wrench"
      title="Cette page est introuvable"
      message="Le lien est peut-être incorrect ou la page a été déplacée. Pas de panique : le technicien qu'il vous faut est sûrement ailleurs sur Desby."
      actions={
        <>
          <Link to="/" className="btn-primary"><i className="fa-solid fa-house"></i> Retour à l'accueil</Link>
          <Link to="/search" className="btn-outline"><i className="fa-solid fa-magnifying-glass"></i> Trouver un technicien</Link>
          <button onClick={() => navigate(-1)} className="btn-ghost">Page précédente</button>
        </>
      }
    />
  );
}
