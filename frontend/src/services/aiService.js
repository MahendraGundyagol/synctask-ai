import { apiRequest } from './api';

export const aiService = {
  generateDescription(payload) {
    return apiRequest('/ai/generate-description', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  breakdownTask(payload) {
    return apiRequest('/ai/breakdown-task', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getInsights() {
    return apiRequest('/ai/insights');
  },
};
