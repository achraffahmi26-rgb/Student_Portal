import axios from 'axios';

// Backend origin is configurable for deployment; local dev keeps the
// historical default so the existing backend works unchanged.
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 8000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token && token !== 'demo-token') {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** True when the request never reached a server (backend down / offline). */
export const isBackendUnavailable = (error) => !error?.response;

/** Demo sessions never talk to the backend and use fictional data only. */
export const isDemoSession = () => localStorage.getItem('demo') === '1';

export const startDemoSession = (role, user) => {
  localStorage.setItem('demo', '1');
  localStorage.setItem('token', 'demo-token');
  localStorage.setItem('role', role);
  localStorage.setItem('user', JSON.stringify(user));
};

export const clearSession = () => {
  ['user', 'token', 'role', 'demo'].forEach((key) => localStorage.removeItem(key));
};

export const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}') || {};
  } catch {
    return {};
  }
};

export const initialsOf = (name, fallback = 'EM') => {
  if (!name) return fallback;
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return fallback;
  return parts.slice(0, 2).map((p) => p[0]).join('').toUpperCase();
};

export default apiClient;
