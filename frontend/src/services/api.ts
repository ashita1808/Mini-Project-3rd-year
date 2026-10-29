import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Attach Authorization Bearer token from localStorage to every outgoing request
apiClient.interceptors.request.use(
  (config) => {
    const rawSession = localStorage.getItem('carebridge_session');
    if (rawSession) {
      try {
        const session = JSON.parse(rawSession);
        if (session?.token) {
          config.headers.Authorization = `Bearer ${session.token}`;
        }
      } catch (err) {
        console.error('Failed to parse stored session:', err);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercept unauthorized 401 responses and handle token expiration
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Check if not on login/register routes
      const currentPath = window.location.pathname;
      if (!currentPath.includes('/login') && !currentPath.includes('/register') && currentPath !== '/') {
        localStorage.removeItem('carebridge_session');
        window.dispatchEvent(new Event('carebridge_auth_expired'));
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
