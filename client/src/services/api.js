import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'supportdesk_token';

const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(
        new CustomEvent('supportdesk:unauthorized', {
          detail: {
            message:
              error.response?.data?.message || 'Your session has expired. Please log in again.',
          },
        })
      );
    }

    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ECONNABORTED') return 'Request timed out. Please try again.';
  if (error?.message === 'Network Error') {
    return 'Unable to reach the server. Please check that the backend is running.';
  }
  return error?.message || fallback;
};

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
};

export const ticketAPI = {
  list: (params) => api.get('/tickets', { params }),
  getById: (id) => api.get(`/tickets/${id}`),
  create: (payload) => api.post('/tickets', payload),
  update: (id, payload) => api.put(`/tickets/${id}`, payload),
  remove: (id) => api.delete(`/tickets/${id}`),
  updateStatus: (id, status) => api.patch(`/tickets/${id}/status`, { status }),
  updatePriority: (id, priority) => api.patch(`/tickets/${id}/priority`, { priority }),
  getComments: (id) => api.get(`/tickets/${id}/comments`),
  addComment: (id, message) => api.post(`/tickets/${id}/comments`, { message }),
};

export const adminAPI = {
  analytics: () => api.get('/admin/analytics'),
  listTickets: (params) => api.get('/admin/tickets', { params }),
  listAdmins: () => api.get('/admin/admins'),
  assignTicket: (id, assignedTo) =>
    api.patch(`/admin/tickets/${id}/assign`, { assignedTo: assignedTo || null }),
};

export const TICKET_CATEGORIES = [
  'Technical Issue',
  'Account Issue',
  'Billing',
  'General Inquiry',
];

export const TICKET_PRIORITIES = ['low', 'medium', 'high'];

export const TICKET_STATUSES = ['open', 'in-progress', 'resolved'];

export default api;
