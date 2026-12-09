import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Loader2,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { formatBytes, formatDateTime } from '../utils/formatters';
import DocumentViewerModal from '../components/DocumentViewerModal';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import StatusBadge from '../components/StatusBadge';
import DashboardLayout from '../layouts/DashboardLayout';
import {
  downloadDocumentFile,
  fetchDocumentViewBlob,
} from '../services/documentService';
import { fetchReceivedShares } from '../services/shareService';

export default function SharedWithMePage() {
  const [shares, setShares] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 8,
    totalItems: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [permissionFilter, setPermissionFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [viewer, setViewer] = useState({
    isOpen: false,
    title: '',
    loading: false,
    error: '',
    blobUrl: null,
    mimeType: '',
    canDownload: false,
    documentId: null,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const loadReceived = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchReceivedShares({
        page,
        limit: 8,
        search: debouncedSearch,
        permission: permissionFilter,
      });
      setShares(data.shares || []);
      setPagination(
        data.pagination || {
          page: 1,
          limit: 8,
          totalItems: 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(err.friendlyMessage || 'Unable to load shared documents.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, permissionFilter]);

  useEffect(() => {
    loadReceived();
  }, [loadReceived]);

  const handleView = async (item) => {
    setActionError('');
    setViewer({
      isOpen: true,
      title: item.document.originalName,
      loading: true,
      error: '',
      blobUrl: null,
      mimeType: '',
      canDownload: item.permission === 'download',
      documentId: item.document._id,
    });
    try {
      const { blobUrl, mimeType } = await fetchDocumentViewBlob(item.document._id);
      setViewer((prev) => ({
        ...prev,
        loading: false,
        blobUrl,
        mimeType,
      }));
    } catch (err) {
      const msg = err.message || 'Unable to view document.';
      const isRevokedOrDenied =
        msg.toLowerCase().includes('permission') ||
        msg.toLowerCase().includes('denied') ||
        msg.toLowerCase().includes('not found');
      setViewer((prev) => ({
        ...prev,
        loading: false,
        error: isRevokedOrDenied
          ? 'Access Revoked or Denied: The document owner has revoked your access or the document is no longer available.'
          : msg,
      }));
      if (isRevokedOrDenied) {
        loadReceived();
      }
    }
  };

  const handleDownload = async (doc) => {
    setActionError('');
    setBusyId(doc._id);
    try {
      await downloadDocumentFile(doc._id, doc.originalName);
    } catch (err) {
      const msg = err.message || 'Unable to download document.';
      const isRevokedOrDenied =
        msg.toLowerCase().includes('permission') ||
        msg.toLowerCase().includes('denied') ||
        msg.toLowerCase().includes('not found');
      setActionError(
        isRevokedOrDenied
          ? 'Access Revoked or Denied: Your download permission was revoked or restricted by the owner.'
          : msg
      );
      if (isRevokedOrDenied) {
        loadReceived();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout
      title="Shared With Me"
      subtitle="Active documents shared with your account, enforced by server-side permissions"
    >
      <div className="tv-card p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by document name or owner..."
            className="tv-input pl-10"
          />
        </div>

        <select
          value={permissionFilter}
          onChange={(e) => {
            setPermissionFilter(e.target.value);
            setPage(1);
          }}
          className="tv-input sm:w-48"
          aria-label="Filter by permission level"
        >
          <option value="ALL">All Permissions</option>
          <option value="view">View Only</option>
          <option value="download">Download Allowed</option>
        </select>
      </div>

      {actionError && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <LoadingState message="Loading documents shared with you..." />
      ) : error ? (
        <ErrorState
          title="Unable to load shared documents"
          message={error}
          onRetry={loadReceived}
        />
      ) : shares.length === 0 ? (
        <EmptyState
          title="No shared documents found"
          description={
            debouncedSearch || permissionFilter !== 'ALL'
              ? 'Try clearing your search or permission filter.'
              : 'When teammates share documents with your email, they will appear here.'
          }
          action={
            debouncedSearch || permissionFilter !== 'ALL' ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setDebouncedSearch('');
                  setPermissionFilter('ALL');
                  setPage(1);
                }}
                className="tv-btn-secondary"
              >
                Reset Filters
              </button>
            ) : null
          }
        />
      ) : (
        <div className="tv-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Document Name</th>
                  <th className="px-4 py-3.5">Owner Name</th>
                  <th className="px-4 py-3.5">Type</th>
                  <th className="px-4 py-3.5">Permission Level</th>
                  <th className="px-4 py-3.5">Shared Date</th>
                  <th className="px-5 py-3.5 text-right">Available Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {shares.map((item) => {
                  const isBusy = busyId === item.document._id;
                  const canDownload = item.permission === 'download';
                  return (
                    <tr key={item._id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-semibold text-navy-900">
                              {item.document.originalName}
                            </p>
                            <p className="text-xs text-slate-400">
                              {formatBytes(item.document.size)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs font-medium text-slate-700">
                        {item.owner?.name}
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-700">
                          {item.document.extension}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge label={item.permission} />
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTime(item.sharedAt)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleView(item)}
                            className="tv-btn-secondary py-1.5 px-3 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>

                          {canDownload && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDownload(item.document)}
                              className="tv-btn-primary py-1.5 px-3 text-xs"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              Download
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-600">
              <span>
                Page <strong>{pagination.page}</strong> of{' '}
                <strong>{pagination.totalPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  className="tv-btn-secondary py-1.5 px-3 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setPage((prev) => Math.min(pagination.totalPages, prev + 1))
                  }
                  className="tv-btn-secondary py-1.5 px-3 text-xs"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <DocumentViewerModal
        isOpen={viewer.isOpen}
        title={viewer.title}
        loading={viewer.loading}
        error={viewer.error}
        blobUrl={viewer.blobUrl}
        mimeType={viewer.mimeType}
        canDownload={viewer.canDownload}
        onDownload={
          viewer.canDownload && viewer.documentId
            ? () =>
                handleDownload({
                  _id: viewer.documentId,
                  originalName: viewer.title,
                })
            : undefined
        }
        onClose={() => {
          if (viewer.blobUrl) window.URL.revokeObjectURL(viewer.blobUrl);
          setViewer((prev) => ({ ...prev, isOpen: false, blobUrl: null }));
        }}
      />
    </DashboardLayout>
  );
}
