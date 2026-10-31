import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const StatusContext = createContext({ maintenance: { enabled: false }, online: true, refresh: () => {} });

// Surveille l'état de la plateforme (maintenance) et la connexion, et réagit aux évènements de l'API
export const StatusProvider = ({ children }) => {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [maintenance, setMaintenance] = useState({ enabled: false, message: '', eta: '' });
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);

  const refresh = useCallback(async () => {
    try {
      const res = await api.get('/status');
      setMaintenance(res.data.maintenance);
    } catch (e) { /* géré par les intercepteurs */ }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 45000);
    return () => clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    const goOnline = () => { setOnline(true); toast('Connexion rétablie.', 'success'); refresh(); };
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => { window.removeEventListener('online', goOnline); window.removeEventListener('offline', goOffline); };
  }, [refresh, toast]);

  useEffect(() => {
    let lastNetworkToast = 0;
    const onApi = async (e) => {
      const { type, message, eta } = e.detail;
      if (type === 'maintenance') setMaintenance({ enabled: true, message, eta: eta || '' });
      if (type === 'upgrade') {
        const to = user?.role === 'artisan' ? '/artisan/dashboard/subscription' : '/dashboard/subscription';
        toast(message, 'info', { label: 'Voir les offres', onClick: () => navigate(to) });
      }
      if (type === 'unauthorized' && localStorage.getItem('token')) {
        await logout();
        toast('Votre session a expiré. Reconnectez-vous.', 'info');
        navigate('/login');
      }
      if (type === 'unverified') navigate('/verify-email');
      if (type === 'suspended') {
        await logout();
        toast(message || 'Votre compte est suspendu.', 'error');
        navigate('/login');
      }
      if ((type === 'network' || type === 'timeout') && Date.now() - lastNetworkToast > 8000) {
        lastNetworkToast = Date.now();
        toast(type === 'timeout' ? 'Le serveur met trop de temps à répondre.' : 'Connexion au serveur impossible. Réessayez dans un instant.', 'error');
      }
      if (type === 'server' && Date.now() - lastNetworkToast > 8000) {
        lastNetworkToast = Date.now();
        toast('Le serveur a rencontré une erreur. Nos équipes sont prévenues.', 'error');
      }
    };
    window.addEventListener('desby:api', onApi);
    return () => window.removeEventListener('desby:api', onApi);
  }, [logout, toast, navigate, user]);

  return <StatusContext.Provider value={{ maintenance, online, refresh }}>{children}</StatusContext.Provider>;
};

export const useStatus = () => useContext(StatusContext);
