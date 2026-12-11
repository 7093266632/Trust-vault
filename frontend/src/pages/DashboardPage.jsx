import {
  ArrowUpRight,
  FileText,
  FolderLock,
  Lock,
  ShieldCheck,
  UploadCloud,
  UserCog,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatBytes, formatDateTime } from '../utils/formatters';
import ConnectionStatusBadge from '../components/ConnectionStatusBadge';
import HaloBackground from '../components/HaloBackground';
import StatCard from '../components/StatCard';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import StatusBadge from '../components/StatusBadge';
import { useVault } from '../context/VaultContext';
import DashboardLayout from '../layouts/DashboardLayout';
import { fetchDashboardSummary } from '../services/documentService';

export default function DashboardPage() {
  const { user } = useVault();
  const [summary, setSummary] = useState({
    totalDocuments: 0,
    privateDocuments: 0,
    recentDocuments: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDashboardSummary();
      setSummary(
        data.summary || {
          totalDocuments: 0,
          privateDocuments: 0,
          recentDocuments: [],
        }
      );
    } catch (err) {
      setError(err.friendlyMessage || 'Unable to load dashboard summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  return (
    <DashboardLayout
      title="Security Overview"
      subtitle="Authenticated vault statistics and recent private uploads"
    >
      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl tv-vault-hero-bg p-6 sm:p-8 text-white shadow-xl border border-purple-500/20">
        <HaloBackground intensity={0.75} />
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-200">
              <Lock className="h-3.5 w-3.5" />
              Welcome back, {user.name}
            </span>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Your TrustVault Workspace is Ready
            </h2>
            <p className="max-w-2xl text-sm text-slate-300">
              {summary.privateDocuments} of {summary.totalDocuments} owned document
              {summary.totalDocuments === 1 ? '' : 's'} are stored privately under your
              authenticated session.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to="/upload" className="tv-btn-primary">
              <UploadCloud className="h-4 w-4" />
              Upload Document
            </Link>
            <Link
              to="/documents"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <FileText className="h-4 w-4" />
              My Documents
            </Link>
          </div>
        </div>
      </section>

      {/* Live Backend & Database Health Status */}
      <ConnectionStatusBadge />

      {loading ? (
        <LoadingState message="Loading your vault metrics from MongoDB Atlas..." />
      ) : error ? (
        <ErrorState
          title="Unable to load vault statistics"
          message={error}
          onRetry={loadSummary}
        />
      ) : (
        <>
          {/* Metric Cards */}
          <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              title="Total Documents Owned"
              value={summary.totalDocuments}
              subtitle="Active files stored in your private vault"
              icon={FileText}
              accent="navy"
            />
            <StatCard
              title="Private Documents"
              value={summary.privateDocuments}
              subtitle="Protected with owner-only server verification"
              icon={FolderLock}
              accent="blue"
            />
            <StatCard
              title="Recent Uploads"
              value={summary.recentDocuments.length}
              subtitle="Latest documents uploaded to MongoDB Atlas"
              icon={ShieldCheck}
              accent="purple"
            />
          </section>

          {/* Recently Uploaded Documents & Quick Actions */}
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="tv-card p-6 lg:col-span-8">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-base font-bold text-navy-900">
                    Recently Uploaded Documents
                  </h3>
                  <p className="text-xs text-slate-500">
                    Live MongoDB records owned by your account
                  </p>
                </div>
                <Link
                  to="/documents"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  View All
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {summary.recentDocuments.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No documents uploaded yet"
                    description="Upload your first PDF, Office file, text file, or image to store it privately."
                    action={
                      <Link to="/upload" className="tv-btn-primary">
                        <UploadCloud className="h-4 w-4" />
                        Upload Document
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {summary.recentDocuments.map((doc) => (
                    <div
                      key={doc._id}
                      className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-navy-900">
                            {doc.originalName}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            <span className="uppercase font-medium">{doc.extension}</span> ·{' '}
                            {formatBytes(doc.size)} · Uploaded {formatDateTime(doc.createdAt)}
                          </p>
                        </div>
                      </div>
                      <StatusBadge label={doc.isPrivate ? 'Private' : 'Shared'} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="tv-card p-6 lg:col-span-4 flex flex-col justify-between space-y-5">
              <div>
                <h3 className="text-base font-bold text-navy-900">Quick Actions</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Manage your private vault and account security.
                </p>

                <div className="mt-4 space-y-2.5">
                  <Link
                    to="/upload"
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm font-semibold text-slate-800 transition hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <span className="flex items-center gap-2.5">
                      <UploadCloud className="h-4 w-4 text-blue-600" />
                      Upload New Document
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-slate-400" />
                  </Link>
                  <Link
                    to="/documents"
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm font-semibold text-slate-800 transition hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <span className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-navy-900" />
                      Browse My Documents
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-slate-400" />
                  </Link>
                  <Link
                    to="/settings"
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm font-semibold text-slate-800 transition hover:border-purple-300 hover:bg-purple-50/40"
                  >
                    <span className="flex items-center gap-2.5">
                      <UserCog className="h-4 w-4 text-purple-600" />
                      Profile & Settings
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-slate-400" />
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200/80">
                <p className="text-xs font-semibold text-navy-900">Authenticated User</p>
                <p className="mt-1 text-xs text-slate-600">{user.email}</p>
                <p className="mt-0.5 text-[11px] text-slate-400 uppercase">
                  Role: {user.role}
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
