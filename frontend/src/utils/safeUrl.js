// Liens issus de l'API : on n'accepte que http(s). Un lien « javascript: » ou « data: » est ignoré (défense contre les XSS stockés).
export const safeUrl = (url) => {
  try {
    const u = new URL(url, window.location.origin);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
};

// Le guichet de paiement doit être en HTTPS (ou en http sur localhost pour les tests)
export const safeCheckoutUrl = (url) => {
  try {
    const u = new URL(url);
    const local = ['localhost', '127.0.0.1'].includes(u.hostname);
    return u.protocol === 'https:' || (local && u.protocol === 'http:') ? u.href : null;
  } catch {
    return null;
  }
};
