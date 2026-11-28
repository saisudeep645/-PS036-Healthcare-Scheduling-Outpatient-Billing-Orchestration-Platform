import axios from 'axios';

// Every call goes through the API Gateway (port 8080).
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8080';
const api = axios.create({ baseURL });

/** For public pages (hospital discovery): never sends a token, so an old/expired login can't break browsing. */
export const publicApi = axios.create({ baseURL });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('medicare_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const isLogin = err.config?.url?.includes('/api/auth/login');
    if (err.response?.status === 401 && !isLogin) {
      localStorage.removeItem('medicare_token');
      localStorage.removeItem('medicare_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const errMsg = (e) =>
  e.response?.data?.message || e.response?.data?.error || (e.code === 'ERR_NETWORK' ? 'Cannot reach the server. Is the API Gateway running on port 8080?' : e.message) || 'Something went wrong';

export default api;
