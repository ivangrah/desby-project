import React, { useState } from 'react';

// Habille un champ avec une icône à gauche ; `password` ajoute le bouton afficher / masquer
const IconField = ({ icon, password = false, children }) => {
  const [show, setShow] = useState(false);
  const child = password ? React.cloneElement(children, { type: show ? 'text' : 'password' }) : children;

  return (
    <div className="field-icon">
      <i className={`fi-ico fa-solid ${icon}`} aria-hidden="true"></i>
      {child}
      {password && (
        <button type="button" tabIndex={-1} onClick={() => setShow((s) => !s)} aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full text-navy/40 hover:text-bordeaux hover:bg-vert-soft transition-colors">
          <i className={`fa-solid ${show ? 'fa-eye-slash' : 'fa-eye'}`}></i>
        </button>
      )}
    </div>
  );
};

export default IconField;
