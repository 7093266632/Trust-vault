import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  History,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { formatDateTime } from '../utils/formatters';
import StatCard from '../components/StatCard';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import DashboardLayout from '../layouts/DashboardLayout';
import {
  fetchAuditLogById,
  fetchAuditLogs,
  verifyAuditIntegrity,
} from '../services/auditService';

const AUDIT_ACTION_OPTIONS = [
  'ALL',
  'USER_REGISTERED',
  'USER_LOGIN',
  'USER_LOGIN_FAILED',
  'USER_LOGOUT',
  'DOCUMENT_UPLOADED',
  'DOCUMENT_VIEWED',
  'DOCUMENT_DOWNLOADED',
  'DOCUMENT_DELETED',
  'DOCUMENT_SHARED',
  'PERMISSION_CHANGED',
  'SHARE_REVOKED',
  'DOCUMENT_ACCESS_DENIED',
  'PASSWORD_RESET',
  'PASSWORD_RESET_REQUESTED',
];

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState({
    totalEvents: 0,
    successfulActions: 0,
    deniedAttempts: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    totalItems: 0,
    totalPages: 1,
  });

  const [actorSearch, setActorSearch] = useState('');
  const [debouncedActor, setDebouncedActor] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [verifying, setVerifying] = useState(false);
  const [verification, setVerification] = useState({
    status: 'unavailable', // 'verified' | 'failed' | 'unavailable'
    message: 'Click "Verify Audit Integrity" to check the SHA-256 hash chain.',
    issue: null,
  });

  const [selectedLog, setSelectedLog] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedActor(actorSearch);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [actorSearch]);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAuditLogs({
        page,
        limit: 15,
        action: actionFilter,
        actor: debouncedActor,
        startDate,
        endDate,
      });
      setLogs(data.logs || []);
      setSummary(
        data.summary || {
          totalEvents: 0,
          successfulActions: 0,
          deniedAttempts: 0,
        }
      );
      setPagination(
        data.pagination || {
          page: 1,
          limit: 15,
          totalItems: 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(
        err.friendlyMessage ||
          'Audit service is unavailable. Please verify backend & MongoDB connectivity.'
      );
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, debouncedActor, startDate, endDate]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const handleVerifyIntegrity = async () => {
    setVerifying(true);
    try {
      const data = await verifyAuditIntegrity();
      const v = data.verification;
      setVerification({
        status: v.verified ? 'verified' : 'failed',
        message: v.message,
        issue: v.issue || null,
        totalRecords: v.totalRecords,
        lastSequenceNumber: v.lastSequenceNumber,
        headHash: v.headHash,
      });
    } catch (err) {
      setVerification({
        status: 'unavailable',
        message:
          err.friendlyMessage ||
          'Verification unavailable: unable to reach audit verification endpoint.',
        issue: null,
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleInspectLog = async (id) => {
    setDetailLoading(true);
    try {
      const data = await fetchAuditLogById(id);
      setSelectedLog(data.log);
    } catch (err) {
      setError(err.friendlyMessage || 'Unable to load audit record details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const resetFilters = () => {
    setActorSearch('');
    setDebouncedActor('');
    setActionFilter('ALL');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const verificationLabel =
    verification.status === 'verified'
      ? 'Integrity Verified'
      : verification.status === 'failed'
      ? 'Integrity Verification Failed'
      : 'Verification Unavailable';

  return (
    <DashboardLayout
      title="Audit Logs"
      subtitle="SHA-256 hash-chained append-only security event console"
    >
      {/* Summary Cards */}
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Audit Events"
          value={summary.totalEvents}
          subtitle="Scoped to your authorized visibility"
          icon={History}
          accent="navy"
        />
        <StatCard
          title="Successful Actions"
          value={summary.successfulActions}
          subtitle="Authenticated & authorized operations"
          icon={CheckCircle2}
          accent="blue"
        />
        <StatCard
          title="Denied Access Attempts"
          value={summary.deniedAttempts}
          subtitle="Blocked unauthorized or failed attempts"
          icon={ShieldAlert}
          accent="purple"
        />
        <div className="tv-card p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Verification Status
            </p>
            <div className="mt-2 flex items-center gap-2">
              {verification.status === 'verified' ? (
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
              ) : verification.status === 'failed' ? (
                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
              ) : (
                <History className="h-5 w-5 text-amber-500 shrink-0" />
              )}
              <span
                className={`text-sm font-bold ${
                  verification.status === 'verified'
                    ? 'text-emerald-700'
                    : verification.status === 'failed'
                    ? 'text-rose-700'
                    : 'text-slate-700'
                }`}
              >
                {verificationLabel}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
              {verification.message}
            </p>
          </div>
          <button
            type="button"
            disabled={verifying}
            onClick={handleVerifyIntegrity}
            className="tv-btn-primary mt-3 w-full py-2 text-xs"
          >
            {verifying ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Verifying Chain...
              </>
            ) : (
              <>
                <ShieldCheck className="h-3.5 w-3.5" />
                Verify Audit Integrity
              </>
            )}
          </button>
        </div>
      </section>

      {verification.status === 'failed' && verification.issue && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-900 space-y-1">
          <p className="font-bold">
            Hash-Chain Tampering Detected at Sequence #{verification.issue.sequenceNumber}
          </p>
          <p>
            Reason: <code>{verification.issue.reason}</code> · Record ID:{' '}
            <code>{verification.issue.recordId}</code>
          </p>
        </div>
      )}

      {/* Filter Bar */}
      <div className="tv-card p-4 space-y-3">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={actorSearch}
              onChange={(e) => setActorSearch(e.target.value)}
              placeholder="Search by actor email..."
              className="tv-input pl-10"
            />
          </div>

          <div className="relative md:col-span-3">
            <Filter className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="tv-input pl-9"
              aria-label="Filter by action type"
            >
              {AUDIT_ACTION_OPTIONS.map((act) => (
                <option key={act} value={act}>
                  {act === 'ALL' ? 'All Actions' : act}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              aria-label="Start date"
              className="tv-input text-xs"
            />
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              aria-label="End date"
              className="tv-input text-xs"
            />
          </div>

          <div className="md:col-span-1 flex justify-end">
            <button
              type="button"
              onClick={loadLogs}
              disabled={loading}
              title="Refresh audit logs"
              className="tv-btn-secondary w-full"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span>
            Showing <strong>{logs.length}</strong> of{' '}
            <strong>{pagination.totalItems}</strong> matching record(s)
          </span>
          {(actorSearch || actionFilter !== 'ALL' || startDate || endDate) && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-blue-600 hover:text-blue-700"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Table / States */}
      {loading ? (
        <LoadingState message="Loading tamper-evident audit records..." />
      ) : error ? (
        <ErrorState
          title="Audit Service Unavailable"
          message={error}
          onRetry={loadLogs}
        />
      ) : logs.length === 0 ? (
        <EmptyState
          title="No audit records found"
          description="No audit events matched your filters or your account does not own any audited documents yet."
          action={
            actorSearch || actionFilter !== 'ALL' || startDate || endDate ? (
              <button type="button" onClick={resetFilters} className="tv-btn-secondary">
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
                  <th className="px-4 py-3.5">Seq #</th>
                  <th className="px-4 py-3.5">Actor / User</th>
                  <th className="px-4 py-3.5">Action</th>
                  <th className="px-4 py-3.5">Document</th>
                  <th className="px-4 py-3.5">Date & Time</th>
                  <th className="px-4 py-3.5">IP Address</th>
                  <th className="px-4 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {logs.map((log) => {
                  const isDenied =
                    log.action === 'DOCUMENT_ACCESS_DENIED' ||
                    log.action === 'USER_LOGIN_FAILED';
                  return (
                    <tr key={log._id} className="transition hover:bg-slate-50/80">
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                        #{log.sequenceNumber}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-semibold text-navy-900">
                          {log.actorUserId?.name || 'System / Unauthenticated'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {log.actorEmail || log.actorUserId?.email || '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold ${
                            isDenied
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">
                        {log.documentId?.originalName || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                        {log.ipAddress || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={detailLoading}
                          onClick={() => handleInspectLog(log._id)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600"
                          title="Inspect audit record"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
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

      {/* Audit Record Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="tv-card w-full max-w-2xl p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Audit Record #{selectedLog.sequenceNumber}
                </p>
                <h3 className="text-base font-bold text-navy-900">
                  {selectedLog.action}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close detail"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-semibold text-slate-500">Actor</p>
                <p className="mt-1 font-semibold text-navy-900">
                  {selectedLog.actorEmail || selectedLog.actorUserId?.email || '—'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-semibold text-slate-500">Timestamp</p>
                <p className="mt-1 font-semibold text-navy-900">
                  {formatDateTime(selectedLog.timestamp)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-semibold text-slate-500">IP Address</p>
                <p className="mt-1 font-mono text-navy-900">
                  {selectedLog.ipAddress || '—'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="font-semibold text-slate-500">Document</p>
                <p className="mt-1 font-semibold text-navy-900">
                  {selectedLog.documentId?.originalName || '—'}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <p className="font-semibold text-slate-500">Previous SHA-256 Hash</p>
                <p className="mt-0.5 break-all rounded-lg bg-slate-100 p-2 font-mono text-[11px] text-slate-700">
                  {selectedLog.previousHash}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Current SHA-256 Hash</p>
                <p className="mt-0.5 break-all rounded-lg bg-slate-100 p-2 font-mono text-[11px] text-slate-700">
                  {selectedLog.currentHash}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Sanitized Metadata</p>
                <pre className="mt-0.5 overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-slate-100">
                  {JSON.stringify(selectedLog.metadata || {}, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
