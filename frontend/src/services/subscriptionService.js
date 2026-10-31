import api from './api';

const subscriptionService = {
  async getPlans() {
    const response = await api.get('/subscriptions/plans/');
    return response.data;
  },

  async subscribe(planId) {
    const response = await api.post('/subscriptions/subscribe/', { plan_id: planId });
    return response.data;
  },

  async getCurrentSubscription() {
    const response = await api.get('/subscriptions/current/');
    return response.data;
  },

  async cancelSubscription() {
    const response = await api.post('/subscriptions/cancel/');
    return response.data;
  },
};

export default subscriptionService;
