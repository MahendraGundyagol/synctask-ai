import { apiRequest } from './api';

export const taskService = {
  list(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value));
      }
    });
    const qs = query.toString();
    return apiRequest(`/tasks${qs ? `?${qs}` : ''}`);
  },

  create(payload) {
    return apiRequest('/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(id, payload) {
    return apiRequest(`/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  remove(id) {
    return apiRequest(`/tasks/${id}`, {
      method: 'DELETE',
    });
  },
};
