import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to requests if stored
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('voltix_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear token if invalid
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        // Only remove if expired token error
        console.warn('Unauthorized request, token may be expired.');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
