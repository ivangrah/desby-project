import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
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
    } else if (response.status === 422 && response.data?.upgrade) {
      emit('upgrade', { message: response.data.message });
    } else if (response.status >= 500) {
      emit('server', { status: response.status });
    }
    return Promise.reject(error);
  }
);

// Message lisible à partir d'une erreur Axios (validation Laravel incluse)
export const errorMessage = (error, fallback = 'Une erreur est survenue.') => {
  const data = error?.response?.data;
  if (data?.errors) return Object.values(data.errors)[0][0];
  return data?.message || (error?.response ? fallback : 'Connexion impossible. Vérifiez votre réseau.');
};

export default api;
