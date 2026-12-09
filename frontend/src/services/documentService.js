import apiClient from './api';

export async function uploadDocument(file, { onUploadProgress, signal } = {}) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post('/documents/upload', formData, {
    timeout: 60000,
    signal,
    onUploadProgress,
  });
  return response.data;
}

export async function fetchMyDocuments({
  page = 1,
  limit = 10,
  search = '',
  fileType = 'ALL',
  sort = 'date-desc',
} = {}) {
  const params = {
    page,
    limit,
    sort,
  };
  if (search.trim()) {
    params.search = search.trim();
  }
  if (fileType && fileType !== 'ALL') {
    params.fileType = fileType.toLowerCase();
  }

  const response = await apiClient.get('/documents/my-documents', { params });
  return response.data;
}

export async function fetchDashboardSummary() {
  const response = await apiClient.get('/documents/summary');
  return response.data;
}

export async function fetchDocumentDetails(id) {
  const response = await apiClient.get(`/documents/${id}`);
  return response.data;
}

export async function deleteDocumentById(id) {
  const response = await apiClient.delete(`/documents/${id}`);
  return response.data;
}

export async function fetchDocumentViewBlob(id) {
  try {
    const response = await apiClient.get(`/documents/${id}/view`, {
      responseType: 'blob',
      timeout: 60000,
    });
    const mimeType =
      response.headers?.['content-type'] ||
      response.data?.type ||
      'application/octet-stream';
    const blobUrl = window.URL.createObjectURL(response.data);
    return { blobUrl, mimeType };
  } catch (err) {
    if (err.response?.data instanceof Blob) {
      const text = await err.response.data.text().catch(() => '');
      try {
        const parsed = JSON.parse(text);
        throw new Error(parsed?.error?.message || 'Unable to preview document.');
      } catch (parseErr) {
        if (parseErr instanceof SyntaxError) {
          throw new Error(err.friendlyMessage || 'Unable to preview document.');
        }
        throw parseErr;
      }
    }
    throw new Error(err.friendlyMessage || 'Unable to preview document.');
  }
}

export async function downloadDocumentFile(id, fallbackFilename = 'document') {
  try {
    const response = await apiClient.get(`/documents/${id}/download`, {
      responseType: 'blob',
      timeout: 60000,
    });

    const disposition = response.headers?.['content-disposition'] || '';
    const utfMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const asciiMatch = disposition.match(/filename="([^"]+)"/i);
    const filename = utfMatch
      ? decodeURIComponent(utfMatch[1])
      : asciiMatch?.[1] || fallbackFilename;

    const blobUrl = window.URL.createObjectURL(response.data);
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.URL.revokeObjectURL(blobUrl);
    return filename;
  } catch (err) {
    if (err.response?.data instanceof Blob) {
      const text = await err.response.data.text().catch(() => '');
      try {
        const parsed = JSON.parse(text);
        throw new Error(parsed?.error?.message || 'Unable to download document.');
      } catch (parseErr) {
        if (parseErr instanceof SyntaxError) {
          throw new Error(err.friendlyMessage || 'Unable to download document.');
        }
        throw parseErr;
      }
    }
    throw new Error(err.friendlyMessage || 'Unable to download document.');
  }
}
