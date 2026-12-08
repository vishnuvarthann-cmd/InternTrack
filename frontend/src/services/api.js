import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('interntrack_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('interntrack_token');
      if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/verify')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
