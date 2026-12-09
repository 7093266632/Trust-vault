import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Mail,
  RefreshCw,
  Share2,
  ShieldOff,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatDateTime } from '../utils/formatters';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import StatusBadge from '../components/StatusBadge';
import DashboardLayout from '../layouts/DashboardLayout';
import { fetchMyDocuments } from '../services/documentService';
import {
  createShare,
  fetchSentShares,
  revokeShareAccess,
  updateSharePermission,
} from '../services/shareService';

export default function ShareDocumentPage() {
  const [searchParams] = useSearchParams();
  const preselectedDoc = searchParams.get('doc') || '';

  const [documents, setDocuments] = useState([]);
  const [shares, setShares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [documentId, setDocumentId] = useState(preselectedDoc);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [permission, setPermission] = useState('view');

  const [submitting, setSubmitting] = useState(false);
  const [busyShareId, setBusyShareId] = useState(null);
  const [confirmRevokeShare, setConfirmRevokeShare] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [docsRes, sharesRes] = await Promise.all([
        fetchMyDocuments({ limit: 50, sort: 'date-desc' }),
        fetchSentShares(),
      ]);
      const ownedDocs = docsRes.documents || [];
      setDocuments(ownedDocs);
      setShares(sharesRes.shares || []);

      setDocumentId((prev) => {
        if (preselectedDoc && ownedDocs.some((d) => d._id === preselectedDoc)) {
          return preselectedDoc;
        }
        if (prev && ownedDocs.some((d) => d._id === prev)) {
          return prev;
        }
        return ownedDocs[0]?._id || '';
      });
    } catch (err) {
      setLoadError(err.friendlyMessage || 'Unable to load sharing workspace.');
    } finally {
      setLoading(false);
    }
  }, [preselectedDoc]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleShare = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');

    if (!documentId) {
      setError('Please select a document to share.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail.trim())) {
      setError('Please enter a valid recipient email address.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await createShare({
        documentId,
        recipientEmail: recipientEmail.trim().toLowerCase(),
        permission,
      });
      setRecipientEmail('');
      setFeedback(
        data.message ||
          `Shared successfully with ${data.share?.recipient?.email || 'recipient'}.`
      );
      await loadData();
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to share document.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePermission = async (share) => {
    const nextPermission = share.permission === 'view' ? 'download' : 'view';
    setError('');
    setFeedback('');
    setBusyShareId(share._id);
    try {
      const data = await updateSharePermission(share._id, nextPermission);
      setFeedback(
        data.message || `Updated permission to ${nextPermission}.`
      );
      await loadData();
    } catch (err) {
      setError(err.friendlyMessage || 'Unable to update permission.');
    } finally {
      setBusyShareId(null);
    }
  };

  const handleRevokeConfirmed = async () => {
    if (!confirmRevokeShare) return;
    const shareId = confirmRevokeShare._id;
    if (busyShareId === shareId) return;

    setError('');
    setFeedback('');
    setBusyShareId(shareId);
    try {
      const data = await revokeShareAccess(shareId);
      setConfirmRevokeShare(null);
      setFeedback(data.message || 'Share access revoked immediately.');
      await loadData();
    } catch (err) {
      setConfirmRevokeShare(null);
      setError(err.friendlyMessage || 'Unable to revoke share access.');
    } finally {
      setBusyShareId(null);
    }
  };

  return (
    <DashboardLayout
      title="Share Document"
      subtitle="Grant registered TrustVault users View or Download access and manage active shares"
    >
      {loading ? (
        <LoadingState message="Loading your documents and sharing records..." />
      ) : loadError ? (
        <ErrorState
          title="Unable to load sharing data"
          message={loadError}
          onRetry={loadData}
        />
      ) : documents.length === 0 ? (
        <EmptyState
          title="No documents available to share"
          description="Upload a private document first before sharing it with another registered user."
          action={
            <Link to="/upload" className="tv-btn-primary">
              Upload Document
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Share Form */}
          <form
            onSubmit={handleShare}
            noValidate
            className="tv-card p-6 lg:col-span-5 space-y-5 h-fit"
          >
            <div>
              <h2 className="text-base font-bold text-navy-900">
                Create Share Grant
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Only registered users can receive shared documents. Permissions are enforced server-side.
              </p>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {feedback && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{feedback}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="shareDocSelect"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Select Document
              </label>
              <select
                id="shareDocSelect"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                className="tv-input"
              >
                {documents.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.originalName} ({doc.extension?.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="recipientEmail"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Recipient Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="recipientEmail"
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => {
                    setRecipientEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="registered.user@company.com"
                  className="tv-input pl-10"
                />
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-700">
                Permission Level
              </span>
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    value: 'view',
                    label: 'View',
                    icon: Eye,
                    desc: 'Preview only, no download',
                  },
                  {
                    value: 'download',
                    label: 'Download',
                    icon: Download,
                    desc: 'View & download file',
                  },
                ].map(({ value, label, icon: Icon, desc }) => {
                  const selected = permission === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setPermission(value)}
                      className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                        selected
                          ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${selected ? 'text-blue-600' : 'text-slate-500'}`}
                      />
                      <span className="mt-2 text-xs font-bold text-navy-900">
                        {label}
                      </span>
                      <span className="mt-0.5 text-[11px] text-slate-500">
                        {desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="tv-btn-primary w-full py-3"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sharing Document...
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  Share Document
                </>
              )}
            </button>
          </form>

          {/* Current Shared Users List */}
          <div className="tv-card p-6 lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-navy-900">
                  Current Sharing List
                </h2>
                <p className="text-xs text-slate-500">
                  Active and historical revoked shares for your owned documents
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                {shares.filter((s) => s.status === 'active').length} Active
              </span>
            </div>

            {shares.length === 0 ? (
              <EmptyState
                title="No share records yet"
                description="All your documents are currently private. Use the form to share a document."
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {shares.map((share) => {
                  const isBusy = busyShareId === share._id;
                  const isActive = share.status === 'active';
                  return (
                    <div
                      key={share._id}
                      className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1 min-w-0">
                        <p className="truncate text-sm font-semibold text-navy-900">
                          {share.recipient?.name || 'User'}{' '}
                          <span className="font-normal text-slate-500">
                            ({share.recipient?.email})
                          </span>
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          Document:{' '}
                          <span className="font-medium text-slate-700">
                            {share.document?.originalName}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Shared: {formatDateTime(share.createdAt)}
                          {share.revokedAt
                            ? ` · Revoked: ${formatDateTime(share.revokedAt)}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <StatusBadge label={share.permission} />
                        <StatusBadge label={share.status} />

                        {isActive && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleTogglePermission(share)}
                              title={`Switch to ${share.permission === 'view' ? 'Download' : 'View'}`}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
                              )}
                              {share.permission === 'view'
                                ? 'Make Download'
                                : 'Make View Only'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmRevokeShare(share)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                            >
                              <ShieldOff className="h-3.5 w-3.5" />
                              Revoke Access
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Revoke Access Confirmation Dialog */}
      {confirmRevokeShare && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="tv-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-rose-700">
              <ShieldOff className="h-5 w-5" />
              <h3 className="text-base font-bold text-navy-900">
                Revoke Document Access?
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Are you sure you want to immediately revoke{' '}
              <strong className="text-navy-900">
                {confirmRevokeShare.recipient?.email}
              </strong>
              &rsquo;s access to{' '}
              <strong className="text-navy-900">
                {confirmRevokeShare.document?.originalName}
              </strong>
              ? All subsequent view and download requests will be rejected by the server.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={busyShareId === confirmRevokeShare._id}
                onClick={() => setConfirmRevokeShare(null)}
                className="tv-btn-secondary py-2 px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyShareId === confirmRevokeShare._id}
                onClick={handleRevokeConfirmed}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {busyShareId === confirmRevokeShare._id ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Revoking...
                  </>
                ) : (
                  <>
                    <ShieldOff className="h-3.5 w-3.5" />
                    Confirm Revoke
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
