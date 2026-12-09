import {
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Filter,
  History,
  Loader2,
  Search,
  Share2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatBytes, formatDateTime } from '../utils/formatters';
import DocumentViewerModal from '../components/DocumentViewerModal';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import StatusBadge from '../components/StatusBadge';
import DashboardLayout from '../layouts/DashboardLayout';
import { fetchDocumentAuditHistory } from '../services/auditService';
import {
  deleteDocumentById,
  downloadDocumentFile,
  fetchDocumentDetails,
  fetchDocumentViewBlob,
  fetchMyDocuments,
} from '../services/documentService';

const FILE_TYPE_OPTIONS = [
  'ALL',
  'PDF',
  'DOC',
  'DOCX',
  'TXT',
  'PNG',
  'JPG',
  'JPEG',
  'XLS',
  'XLSX',
  'PPT',
  'PPTX',
];

export default function MyDocumentsPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 8,
    totalItems: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('date-desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [auditHistory, setAuditHistory] = useState([]);
  const [auditHistoryLoading, setAuditHistoryLoading] = useState(false);
  const [auditHistoryError, setAuditHistoryError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteDoc, setConfirmDeleteDoc] = useState(null);
  const [viewer, setViewer] = useState({
    isOpen: false,
    title: '',
    loading: false,
    error: '',
    blobUrl: null,
    mimeType: '',
    documentId: null,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchMyDocuments({
        page,
        limit: 8,
        search: debouncedSearch,
        fileType: typeFilter,
        sort: sortBy,
      });
      setDocuments(data.documents || []);
      setPagination(
        data.pagination || {
          page: 1,
          limit: 8,
          totalItems: 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load your documents.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, typeFilter, sortBy]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleInspect = async (docId) => {
    setActionError('');
    setDetailLoading(true);
    setAuditHistoryLoading(true);
    setAuditHistoryError('');
    try {
      const [detailRes, historyRes] = await Promise.all([
        fetchDocumentDetails(docId),
        fetchDocumentAuditHistory(docId).catch((err) => ({
          error: err.friendlyMessage || 'Unable to load document audit history.',
        })),
      ]);
      setSelectedDoc(detailRes.document);
      if (historyRes.error) {
        setAuditHistory([]);
        setAuditHistoryError(historyRes.error);
      } else {
        setAuditHistory(historyRes.logs || []);
      }
    } catch (err) {
      setActionError(err.friendlyMessage || 'Unable to load document details.');
    } finally {
      setDetailLoading(false);
      setAuditHistoryLoading(false);
    }
  };

  const handlePreview = async (doc) => {
    setActionError('');
    setViewer({
      isOpen: true,
      title: doc.originalName,
      loading: true,
      error: '',
      blobUrl: null,
      mimeType: '',
      documentId: doc._id,
    });
    try {
      const { blobUrl, mimeType } = await fetchDocumentViewBlob(doc._id);
      setViewer((prev) => ({
        ...prev,
        loading: false,
        blobUrl,
        mimeType,
      }));
    } catch (err) {
      setViewer((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Unable to preview document.',
      }));
    }
  };

  const handleDownload = async (doc) => {
    setActionError('');
    setBusyId(doc._id);
    try {
      await downloadDocumentFile(doc._id, doc.originalName);
    } catch (err) {
      setActionError(err.message || 'Unable to download document.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!confirmDeleteDoc) return;
    const targetId = confirmDeleteDoc._id;
    setActionError('');
    setBusyId(targetId);
    try {
      await deleteDocumentById(targetId);
      if (selectedDoc?._id === targetId) {
        setSelectedDoc(null);
      }
      setConfirmDeleteDoc(null);
      await loadDocuments();
    } catch (err) {
      setActionError(err.friendlyMessage || 'Unable to delete document.');
    } finally {
      setBusyId(null);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setTypeFilter('ALL');
    setSortBy('date-desc');
    setPage(1);
  };

  return (
    <DashboardLayout
      title="My Documents"
      subtitle="Authenticated private documents stored in your TrustVault account"
    >
      {/* Controls Bar */}
      <div className="tv-card p-4 space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by document name..."
              className="tv-input pl-10"
            />
          </div>

          <div className="relative md:col-span-3">
            <Filter className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="tv-input pl-9"
              aria-label="Filter by file type"
            >
              {FILE_TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>
                  {type === 'ALL' ? 'All File Types' : type}
                </option>
              ))}
            </select>
          </div>

          <div className="relative md:col-span-3">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="tv-input pl-9"
              aria-label="Sort documents"
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="name-asc">Name (A → Z)</option>
              <option value="name-desc">Name (Z → A)</option>
              <option value="size-desc">Largest Size</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-500">
            <span>
              Total: <strong className="text-navy-900">{pagination.totalItems}</strong>{' '}
              document{pagination.totalItems === 1 ? '' : 's'}
            </span>
            {(search || typeFilter !== 'ALL') && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-blue-600 hover:text-blue-700"
              >
                Reset filters
              </button>
            )}
          </div>

          <Link to="/upload" className="tv-btn-primary py-1.5 px-3 text-xs">
            <UploadCloud className="h-3.5 w-3.5" />
            Upload Document
          </Link>
        </div>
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

      {/* States & Document Table */}
      {loading ? (
        <LoadingState message="Loading your encrypted vault metadata..." />
      ) : error ? (
        <ErrorState
          title="Unable to load documents"
          message={error}
          onRetry={loadDocuments}
        />
      ) : documents.length === 0 ? (
        <EmptyState
          title={
            debouncedSearch || typeFilter !== 'ALL'
              ? 'No matching documents'
              : 'Your vault is empty'
          }
          description={
            debouncedSearch || typeFilter !== 'ALL'
              ? 'Try clearing your search or file type filter.'
              : 'Upload your first private document to see it listed here.'
          }
          action={
            debouncedSearch || typeFilter !== 'ALL' ? (
              <button type="button" onClick={resetFilters} className="tv-btn-secondary">
                Reset Filters
              </button>
            ) : (
              <Link to="/upload" className="tv-btn-primary">
                <UploadCloud className="h-4 w-4" />
                Upload First Document
              </Link>
            )
          }
        />
      ) : (
        <div className="tv-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Document Name</th>
                  <th className="px-4 py-3.5">File Type</th>
                  <th className="px-4 py-3.5">File Size</th>
                  <th className="px-4 py-3.5">Upload Date</th>
                  <th className="px-4 py-3.5">Privacy</th>
                  <th className="px-4 py-3.5">Sharing Status</th>
                  <th className="px-4 py-3.5">Owner</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {documents.map((doc) => {
                  const ownerLabel =
                    typeof doc.owner === 'object' && doc.owner?.name
                      ? doc.owner.name
                      : 'You';
                  const isBusy = busyId === doc._id;

                  return (
                    <tr key={doc._id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <FileText className="h-4 w-4" />
                          </div>
                          <p className="font-semibold text-navy-900 break-all">
                            {doc.originalName}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-700">
                          {doc.extension || 'FILE'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600 whitespace-nowrap">
                        {formatBytes(doc.size)}
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTime(doc.createdAt)}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge label={doc.isPrivate ? 'Private' : 'Shared'} />
                      </td>
                      <td className="px-4 py-4">
                        {doc.activeShareCount > 0 ? (
                          <div className="flex items-center gap-1.5">
                            <StatusBadge label="Shared" />
                            <span className="text-xs text-slate-500">
                              ({doc.activeShareCount})
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Not Shared</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs font-medium text-slate-700">
                        {ownerLabel}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={detailLoading || isBusy}
                            onClick={() => handleInspect(doc._id)}
                            title="View details"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => navigate(`/share?doc=${doc._id}`)}
                            title="Share document"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-purple-300 hover:bg-purple-50 hover:text-purple-600 disabled:opacity-50"
                          >
                            <Share2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDownload(doc)}
                            title="Download file"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteDoc(doc)}
                            title="Delete document"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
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

      {/* Document Details Panel */}
      {selectedDoc && (
        <div className="tv-card border-blue-200 bg-blue-50/40 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Document Details
              </p>
              <h3 className="text-base font-bold text-navy-900">
                {selectedDoc.originalName}
              </h3>
              <p className="text-xs text-slate-600">
                Type: <span className="uppercase font-semibold">{selectedDoc.extension}</span> ({selectedDoc.mimeType}) · Size:{' '}
                <span className="font-semibold">{formatBytes(selectedDoc.size)}</span> · Privacy:{' '}
                <span className="font-semibold">
                  {selectedDoc.isPrivate ? 'Private' : 'Shared'}
                </span>
              </p>
              <p className="text-xs text-slate-500">
                Uploaded: {formatDateTime(selectedDoc.createdAt)} · Document ID:{' '}
                <code className="font-mono">{selectedDoc._id}</code>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePreview(selectedDoc)}
                className="tv-btn-secondary py-1.5 px-3 text-xs"
              >
                <Eye className="h-3.5 w-3.5" />
                Preview
              </button>
              <button
                type="button"
                onClick={() => navigate(`/share?doc=${selectedDoc._id}`)}
                className="tv-btn-secondary py-1.5 px-3 text-xs"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
              <button
                type="button"
                onClick={() => handleDownload(selectedDoc)}
                className="tv-btn-primary py-1.5 px-3 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="tv-btn-secondary py-1.5 px-3 text-xs"
              >
                Close
              </button>
            </div>
          </div>

          {/* Document Audit History */}
          <div className="mt-5 border-t border-blue-200/70 pt-4 space-y-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-blue-600" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900">
                Audit History
              </h4>
            </div>

            {auditHistoryLoading ? (
              <p className="text-xs text-slate-500">Loading audit history...</p>
            ) : auditHistoryError ? (
              <p className="text-xs text-rose-700">{auditHistoryError}</p>
            ) : auditHistory.length === 0 ? (
              <p className="text-xs text-slate-500">
                No audit events recorded for this document yet.
              </p>
            ) : (
              <div className="divide-y divide-blue-100 rounded-xl border border-blue-200/60 bg-white">
                {auditHistory.map((entry) => (
                  <div
                    key={entry._id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-[11px] text-slate-400">
                        #{entry.sequenceNumber}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                        {entry.action}
                      </span>
                      <span className="truncate text-slate-600">
                        by {entry.actorEmail || entry.actorUserId?.email || 'Unknown'}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="tv-card w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-navy-900">
              Delete Document?
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Are you sure you want to delete{' '}
              <strong className="text-navy-900">{confirmDeleteDoc.originalName}</strong>?
              It will be marked deleted immediately and removed from private storage.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={busyId === confirmDeleteDoc._id}
                onClick={() => setConfirmDeleteDoc(null)}
                className="tv-btn-secondary py-2 px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmDeleteDoc._id}
                onClick={handleDeleteConfirmed}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {busyId === confirmDeleteDoc._id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
      <DocumentViewerModal
        isOpen={viewer.isOpen}
        title={viewer.title}
        loading={viewer.loading}
        error={viewer.error}
        blobUrl={viewer.blobUrl}
        mimeType={viewer.mimeType}
        canDownload
        onDownload={
          viewer.documentId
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
