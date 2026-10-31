import api from './api';

const artisanService = {
  async getAll(params = {}) {
    const response = await api.get('/artisans/', { params });
    return response.data;
  },

  async getById(id) {
    const response = await api.get(`/artisans/${id}/`);
    return response.data;
  },

  async search(filters) {
    const response = await api.get('/artisans/search/', { params: filters });
    return response.data;
  },

  async getFeatured() {
    const response = await api.get('/artisans/featured/');
    return response.data;
  },

  async getReviews(id) {
    const response = await api.get(`/artisans/${id}/reviews/`);
    return response.data;
  },

  async addReview(id, data) {
    const response = await api.post(`/artisans/${id}/reviews/`, data);
    return response.data;
  },

  async getPortfolio(id) {
    const response = await api.get(`/artisans/${id}/portfolio/`);
    return response.data;
  },

  async getAvailabilities(id) {
    const response = await api.get(`/artisans/${id}/availabilities/`);
    return response.data;
  },
};

export default artisanService;
