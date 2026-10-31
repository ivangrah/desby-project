import api from './api';

const authService = {
  async register(userData) {
    const response = await api.post('/auth/register/', userData);
    return response.data;
  },

  async login(credentials) {
    const response = await api.post('/auth/login/', credentials);
    if (response.data.token) {
      localStorage.setItem('desby_token', response.data.token);
      localStorage.setItem('desby_user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  logout() {
    localStorage.removeItem('desby_token');
    localStorage.removeItem('desby_user');
  },

  getUser() {
    const user = localStorage.getItem('desby_user');
    return user ? JSON.parse(user) : null;
  },

  getToken() {
    return localStorage.getItem('desby_token');
  },

  isAuthenticated() {
    return !!localStorage.getItem('desby_token');
  },

  async getProfile() {
    const response = await api.get('/auth/profile/');
    return response.data;
  },

  async updateProfile(data) {
    const response = await api.put('/auth/profile/', data);
    return response.data;
  },
};

export default authService;
