import apiClient, { clearCsrfToken, setCsrfToken } from './api';

export async function fetchCsrfToken() {
  const response = await apiClient.get('/auth/csrf-token');
  if (response.data?.csrfToken) {
    setCsrfToken(response.data.csrfToken);
  }
  return response.data;
}

export async function registerUser({ name, email, password, confirmPassword }) {
  const response = await apiClient.post('/auth/register', {
    name,
    email,
    password,
    confirmPassword,
  });
  return response.data;
}

export async function loginUser({ email, password }) {
  const response = await apiClient.post('/auth/login', {
    email,
    password,
  });
  return response.data;
}

export async function logoutUser() {
  const response = await apiClient.post('/auth/logout');
  clearCsrfToken();
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/auth/me');
  return response.data;
}

export async function requestPasswordReset({ email }) {
  const response = await apiClient.post('/auth/forgot-password', { email });
  return response.data;
}

export async function resetPassword({ token, password, confirmPassword }) {
  const response = await apiClient.post('/auth/reset-password', {
    token,
    password,
    confirmPassword,
  });
  clearCsrfToken();
  return response.data;
}
