import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      if (token) {
        try {
          const response = await api.get('/auth/user');
          setUser(response.data.user);
        } catch (error) {
          // On ne déconnecte que si le jeton est refusé : une maintenance ou une coupure réseau n'est pas une déconnexion
          if (error.response?.status === 401 || error.response?.status === 403) {
            await logout();
          }
        }
      }
      setLoading(false);
    };
    fetchUser();
  }, [token]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password });
      const { access_token, user: userData } = response.data;
      localStorage.setItem('token', access_token);
      setToken(access_token);
      setUser(userData);
      return userData;
    } catch (error) {
      const errorData = error.response?.data;
      if (errorData?.errors) {
        throw errorData; // Passe { message, errors } pour le mapping par champ
      }
      throw { message: errorData?.message || (error.response ? 'Erreur de connexion serveur' : 'Serveur injoignable. Vérifiez votre connexion.'), maintenance: !!errorData?.maintenance };
    } finally {
      setLoading(false);
    }
  };

  // Connexion Google : renvoie soit l'utilisateur connecté, soit { needs_signup, profile }
  const googleLogin = async (payload) => {
    const response = await api.post('/auth/google', payload);
    if (response.data.needs_signup) return response.data;
    const { access_token, user: userData } = response.data;
    localStorage.setItem('token', access_token);
    setToken(access_token);
    setUser(userData);
    return { user: userData };
  };

  const register = async (formData) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/register', formData);
      const { access_token, user: userData } = response.data;
      localStorage.setItem('token', access_token);
      setToken(access_token);
      setUser(userData);
      return userData;
    } catch (error) {
      const errorData = error.response?.data;
      if (errorData?.errors) {
        throw errorData; // Passe { message, errors } pour le mapping par champ
      }
      throw { message: errorData?.message || "Erreur lors de l'inscription" };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Ignorer l'erreur si le token est déjà expiré côté serveur
    }
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const updateProfile = async (profileData) => {
    try {
      const response = await api.patch('/profile/update', profileData);
      setUser(response.data.user);
      return response.data.user;
    } catch (error) {
      throw error.response?.data || { message: "Erreur de mise à jour du profil" };
    }
  };

  const refreshUser = async () => {
    const response = await api.get('/auth/user');
    setUser(response.data.user);
    return response.data.user;
  };

  const value = {
    user,
    refreshUser,
    token,
    loading,
    login,
    register,
    googleLogin,
    logout,
    updateProfile,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
