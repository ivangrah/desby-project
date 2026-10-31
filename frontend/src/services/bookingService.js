import api from './api';

const bookingService = {
  async create(bookingData) {
    const response = await api.post('/bookings/', bookingData);
    return response.data;
  },

  async getMyBookings(params = {}) {
    const response = await api.get('/bookings/', { params });
    return response.data;
  },

  async getById(id) {
    const response = await api.get(`/bookings/${id}/`);
    return response.data;
  },

  async updateStatus(id, status) {
    const response = await api.patch(`/bookings/${id}/`, { status });
    return response.data;
  },

  async cancel(id) {
    const response = await api.patch(`/bookings/${id}/`, { status: 'cancelled' });
    return response.data;
  },

  async getArtisanBookings(params = {}) {
    const response = await api.get('/bookings/artisan/', { params });
    return response.data;
  },
};

export default bookingService;
