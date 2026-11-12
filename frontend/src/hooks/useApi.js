import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { errorMessage } from '../services/api';

// Événements personnalisés émis par l'interceptor API
const EVENTS = {
  NETWORK: 'desby:api:network',
  TIMEOUT: 'desby:api:timeout',
  MAINTENANCE: 'desby:api:maintenance',
  UNAUTHORIZED: 'desby:api:unauthorized',
  KYC_REQUIRED: 'desby:api:kyc_required',
};

export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [skeletonKey, setSkeletonKey] = useState(0);

  // Reset state when a new call starts
  const resetState = useCallback(() => {
    setLoading(false);
    setError(null);
    setData(null);
    setSkeletonKey(prev => prev + 1); // force rafraîchissement Skeleton
  }, []);

  const request = useCallback(async (promiseFn, options = {}) => {
    const { showLoading = true, skeleton = false, onSuccess, onError, title } = options;

    resetState();

    if (showLoading) setLoading(true);

    try {
      const result = await promiseFn();
      setData(result);
      onSuccess?.(result);
      return result;
    } catch (err) {
      let message = errorMessage(err, "Une erreur est survenue.");

      // Déclencher des événements globaux si un dispatcher est disponible
      const dispatch = options.dispatch;
      if (dispatch) {
        if (!err.response && err.code === 'ECONNABORTED') {
          dispatch && dispatch({ type: EVENTS.NETWORK, payload: { title: title || 'Perte de connexion' } });
        } else if (!err.response) {
          dispatch && dispatch({ type: EVENTS.TIMEOUT, payload: { title: title || 'Délai dépassé' } });
        } else if (err.response?.status === 503 && err.response.data?.maintenance) {
          dispatch && dispatch({ type: EVENTS.MAINTENANCE, payload: { message: err.response.data.message, eta: err.response.data.eta } });
        } else if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
          dispatch && dispatch({ type: EVENTS.UNAUTHORIZED });
        } else if (err.response?.status === 403 && err.response.data?.kyc_required) {
          dispatch && dispatch({ type: EVENTS.KYC_REQUIRED, payload: { kyc_status: err.response.data.kyc_status } });
        }
      }

      const userMsg = errorMessage(err, title ? `${title} — ` : '') + (title ? title : '');
      setError(userMsg || message);
      onError?.(userMsg || message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const get = useCallback(async (url, config = {}) => {
    return request(
      () => api.get(url, config).then(r => r.data),
      { showLoading: config.showLoading ?? true, skeleton: config.skeleton ?? false }
    );
  }, []);

  const post = useCallback(async (url, body = {}, config = {}) => {
    return request(
      () => api.post(url, body, config).then(r => r.data),
      { showLoading: config.showLoading ?? true, skeleton: config.skeleton ?? false }
    );
  }, []);

  const put = useCallback(async (url, body = {}, config = {}) => {
    return request(
      () => api.put(url, body, config).then(r => r.data),
      { showLoading: config.showLoading ?? true, skeleton: config.skeleton ?? false }
    );
  }, []);

  const del = useCallback(async (url, config = {}) => {
    return request(
      () => api.del(url, config).then(r => r.data),
      { showLoading: config.showLoading ?? true, skeleton: config.skeleton ?? false }
    );
  }, []);

  return {
    loading,
    error,
    data,
    skeletonKey,
    get,
    post,
    put,
    del,
    refresh: () => setSkeletonKey(prev => prev + 1),
    clearError: () => setError(null),
    isLoading: loading,
  };
};

// Hook spécialisé pour les catégories (utilisé sur Landing)
export const useCategories = () => {
  const { get, skeletonKey, isLoading } = useApi();
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    get('/categories', { showLoading: true, skeleton: true }).then(
      (res) => setCategories(res?.categories || [])
    ).catch(() => setCategories([]));
  }, [get]);

  return { categories, isLoading, skeletonKey };
};

// Hook spécialisé pour les plans (Pricing)
export const usePlans = (audience = 'artisan', period = 'monthly') => {
  const { get, skeletonKey, isLoading } = useApi();
  const [plans, setPlans] = useState([]);

  useEffect(() => {
    get('/plans', { showLoading: true, skeleton: true, params: { audience, period } }).then(
      (res) => setPlans(res?.plans || [])
    ).catch(() => setPlans([]));
  }, [get, audience, period]);

  return { plans, isLoading, skeletonKey };
};

// Hook spécialisé pour les favoris
export const useFavorites = () => {
  const { get, post, skeletonKey } = useApi();
  const [favIds, setFavIds] = useState([]);

  useEffect(() => {
    get('/favorites/ids').then((r) => setFavIds(r?.ids || [])).catch(() => setFavIds([]));
  }, [get]);

  const toggle = (artisanId) => {
    setFavIds(prev => {
      const idx = prev.indexOf(artisanId);
      return idx === -1 ? [...prev, artisanId] : prev.filter(id => id !== artisanId);
    });
    post(`/favorites/${artisanId}/toggle`);
  };

  return { favIds, toggle, skeletonKey };
};