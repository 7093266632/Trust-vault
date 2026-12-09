import apiClient from './api';

export async function createShare({ documentId, recipientEmail, permission }) {
  const response = await apiClient.post('/shares', {
    documentId,
    recipientEmail,
    permission,
  });
  return response.data;
}

export async function updateSharePermission(shareId, permission) {
  const response = await apiClient.patch(`/shares/${shareId}`, { permission });
  return response.data;
}

export async function revokeShareAccess(shareId) {
  const response = await apiClient.delete(`/shares/${shareId}`);
  return response.data;
}

export async function fetchReceivedShares({
  page = 1,
  limit = 8,
  search = '',
  permission = 'ALL',
} = {}) {
  const params = { page, limit };
  if (search.trim()) {
    params.search = search.trim();
  }
  if (permission && permission !== 'ALL') {
    params.permission = permission.toLowerCase();
  }
  const response = await apiClient.get('/shares/received', { params });
  return response.data;
}

export async function fetchSentShares({ documentId, status } = {}) {
  const params = {};
  if (documentId) params.documentId = documentId;
  if (status && status !== 'ALL') params.status = status.toLowerCase();

  const response = await apiClient.get('/shares/sent', { params });
  return response.data;
}
