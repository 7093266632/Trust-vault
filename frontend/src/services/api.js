import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD
    ? 'https://trust-vault2.onrender.com/api'
    : '/api');

const STATE_CHANGING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

// Stored strictly in memory (never in localStorage or sessionStorage).
let inMemoryCsrfToken = null;
let csrfPromise = null;

export function setCsrfToken(token) {
  inMemoryCsrfToken = token || null;
}

export function clearCsrfToken() {
  inMemoryCsrfToken = null;
}

export async function ensureCsrfToken(forceRefresh = false) {
  if (inMemoryCsrfToken && !forceRefresh) {
    return inMemoryCsrfToken;
  }

  if (!csrfPromise) {
    csrfPromise = axios
      .get(`${API_BASE_URL}/auth/csrf-token`, {
        withCredentials: true,
        timeout: 8000,
      })
      .then((res) => {
        const token = res.data?.csrfToken || null;
        inMemoryCsrfToken = token;
        return token;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }

  return csrfPromise;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  config.headers = config.headers || {};

  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  const method = (config.method || 'get').toLowerCase();
  if (STATE_CHANGING_METHODS.has(method)) {
    const token = await ensureCsrfToken();
    if (token) {
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    if (response.data?.csrfToken) {
      setCsrfToken(response.data.csrfToken);
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const errorMessage = error.response?.data?.error?.message || '';

    if (
      status === 403 &&
      errorMessage.toLowerCase().includes('csrf') &&
      originalRequest &&
      !originalRequest._csrfRetried
    ) {
      originalRequest._csrfRetried = true;
      const freshToken = await ensureCsrfToken(true);
      if (freshToken) {
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers['X-CSRF-Token'] = freshToken;
        return apiClient(originalRequest);
      }
    }

    const apiErr = error.response?.data?.error;
    const detailMsg = Array.isArray(apiErr?.details) && apiErr.details.length > 0
      ? apiErr.details.map((d) => `${d.field}: ${d.message}`).join(', ')
      : '';
    const isDevProxyDown =
      import.meta.env.DEV &&
      error.response?.status >= 500 &&
      !apiErr?.message;
    const friendlyMessage = isDevProxyDown
      ? 'Cannot reach the local backend API on port 5000. Run "npm run dev" in the backend folder and try again.'
      : detailMsg ||
        apiErr?.message ||
        error.message ||
        'Unable to reach the TrustVault backend API';

    return Promise.reject({
      ...error,
      friendlyMessage,
    });
  }
);

export { API_BASE_URL };
export default apiClient;
