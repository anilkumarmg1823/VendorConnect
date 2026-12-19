import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      'An unexpected network error occurred';
    return Promise.reject({
      ...error,
      friendlyMessage: message,
      status: error?.response?.status,
      details: error?.response?.data?.details,
    });
  }
);

export function getErrorMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    if ('friendlyMessage' in err && typeof err.friendlyMessage === 'string') {
      return err.friendlyMessage;
    }
    if ('message' in err && typeof err.message === 'string') {
      return err.message;
    }
  }
  return 'Something went wrong. Please try again.';
}
