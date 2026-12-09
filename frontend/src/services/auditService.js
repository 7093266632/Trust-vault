import apiClient from './api';

export async function fetchAuditLogs({
  page = 1,
  limit = 15,
  action = 'ALL',
  actor = '',
  documentId = '',
  startDate = '',
  endDate = '',
} = {}) {
  const params = { page, limit };
  if (action && action !== 'ALL') params.action = action;
  if (actor.trim()) params.actor = actor.trim();
  if (documentId.trim()) params.documentId = documentId.trim();
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await apiClient.get('/audit-logs', { params });
  return response.data;
}

export async function fetchAuditLogById(id) {
  const response = await apiClient.get(`/audit-logs/${id}`);
  return response.data;
}

export async function verifyAuditIntegrity() {
  const response = await apiClient.get('/audit-logs/verify');
  return response.data;
}

export async function fetchDocumentAuditHistory(
  documentId,
  { page = 1, limit = 20 } = {}
) {
  const response = await apiClient.get(
    `/documents/${documentId}/audit-history`,
    { params: { page, limit } }
  );
  return response.data;
}
