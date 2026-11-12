import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Accept': 'application/json',
  },
  timeout: 20000,
});

// Les composants globaux (maintenance, session expirée, panne réseau) écoutent cet évènement
const emit = (type, detail = {}) => window.dispatchEvent(new CustomEvent('desby:api', { detail: { type, ...detail } }));

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response, config } = error;

    if (!response) {
      // Pas de réponse : coupure réseau, serveur arrêté ou délai dépassé
      if (error.code === 'ECONNABORTED') emit('timeout');
      else emit('network');
    } else if (response.status === 503 && response.data?.maintenance) {
      emit('maintenance', { message: response.data.message, eta: response.data.eta });
    } else if (response.status === 401 && !config?.url?.includes('/auth/login')) {
      emit('unauthorized');
    } else if (response.status === 403 && response.data?.unverified) {
      emit('unverified');
    } else if (response.status === 403 && response.data?.suspended) {
      emit('suspended', { message: response.data.message });
    } else if (response.status === 403 && response.data?.kyc_required) {
      emit('kyc_required', { kyc_status: response.data.kyc_status });
    } else if (response.status === 422 && response.data?.upgrade) {
      emit('upgrade', { message: response.data.message });
    } else if (response.status === 403 && response.data?.upgrade) {
      emit('upgrade', { message: response.data.message });
    } else if (response.status >= 500) {
      emit('server', { status: response.status });
    }
    return Promise.reject(error);
  }
);

// Message technique ? (chemin de fichier, classe PHP, trace SQL…) Ne doit jamais
// atteindre l'utilisateur : on retombe sur le message générique.
const TECHNICAL = new RegExp([
  '(\\w+\\\\)+\\w+::',                 // Namespace\\Class::method
  'Illuminate\\\\',                    // namespace Illuminate\\
  'Symfony\\\\',                       // namespace Symfony\\
  'Argument #\\d+',                    // Argument #3
  'on line \\d+',                      // on line 400
  '\\bApp\\\\',                        // App\\Models\\…
  'SQLSTATE\\[',                       // SQLSTATE[…
  '\\/(?:home|var|usr|etc|opt|srv|var\\/www)(\\/|$)', // chemins serveur
  // Erreurs navigateur / réseau en anglais
  'Network Error',
  'Failed to fetch',
  'socket hang up',
  'Max retries exceeded',
  'timeout( of \\d+ms)?',
  'ECONNREFUSED',
  'ERR_INTERNET_DISCONNECTED',
  'Request failed with status code \\d+',
].join('|'), 'i');

// Message lisible à partir d'une erreur Axios (validation Laravel incluse)
export const errorMessage = (error, fallback = 'Une erreur est survenue.') => {
  const data = error?.response?.data;
  const msg = data?.errors ? Object.values(data.errors)[0][0] : data?.message;
  if (msg && !TECHNICAL.test(msg)) return msg;
  if (error?.response) return fallback;
  return 'Connexion impossible. Vérifiez votre réseau.';
};

export default api;
