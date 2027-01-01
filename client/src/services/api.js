import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('foodbridge_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    error.friendlyMessage =
      error.response?.data?.message ||
      error.message ||
      'Something went wrong. Please try again.';
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (payload) => api.post('/auth/reset-password', payload),
  me: () => api.get('/auth/me'),
  resubmitVerification: (payload) => api.patch('/auth/ngo/verification', payload),
};

export const eventAPI = {
  list: (params) => api.get('/events', { params }),
  create: (payload) => api.post('/events', payload),
  update: (id, payload) => api.patch(`/events/${id}`, payload),
  remove: (id) => api.delete(`/events/${id}`),
};

export const donationAPI = {
  list: (params) => api.get('/donations', { params }),
  get: (id) => api.get(`/donations/${id}`),
  create: (payload) => api.post('/donations', payload),
  update: (id, payload) => api.patch(`/donations/${id}`, payload),
  cancel: (id, reason) => api.patch(`/donations/${id}/cancel`, { reason }),
};

export const requestAPI = {
  list: (params) => api.get('/requests', { params }),
  create: (payload) => api.post('/requests', payload),
  approve: (id) => api.patch(`/requests/${id}/approve`),
  reject: (id, reason) => api.patch(`/requests/${id}/reject`, { reason }),
  markCollected: (id) => api.patch(`/requests/${id}/collected`),
  confirmComplete: (id) => api.patch(`/requests/${id}/complete`),
  cancel: (id, reason) => api.patch(`/requests/${id}/cancel`, { reason }),
};

export const pickupAPI = {
  list: (params) => api.get('/pickups', { params }),
  schedule: (payload) => api.post('/pickups', payload),
  markCollected: (id) => api.patch(`/pickups/${id}/collected`),
  confirmHandover: (id) => api.patch(`/pickups/${id}/handover`),
  confirmDistribution: (id, payload) => api.patch(`/pickups/${id}/distribute`, payload),
};

export const notificationAPI = {
  list: (params) => api.get('/notifications', { params }),
  checkExpiry: (windowMinutes = 120) =>
    api.post('/notifications/check-expiry', { windowMinutes }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const uploadAPI = {
  foodImage: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return api.post('/uploads/food-image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  ngoDocument: (file) => {
    const fd = new FormData();
    fd.append('document', file);
    return api.post('/uploads/ngo-document', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const adminAPI = {
  getUsers: (params) => api.get('/admin/users', { params }),
  getNgos: (params) => api.get('/admin/ngos', { params }),
  verifyNgo: (id, payload) => api.patch(`/admin/ngos/${id}/verify`, payload),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
};

export const dashboardAPI = {
  getImpact: () => api.get('/dashboard/impact'),
};
