import { CheckCircle2, KeyRound, LogOut, Mail, Shield, User } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ConnectionStatusBadge from '../components/ConnectionStatusBadge';
import PhaseNoticeBanner from '../components/PhaseNoticeBanner';
import { useVault } from '../context/VaultContext';
import DashboardLayout from '../layouts/DashboardLayout';

export default function ProfileSettingsPage() {
  const { user, logout, updateDemoUserProfile } = useVault();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user.name);
  const [organization, setOrganization] = useState(user.organization);
  const [defaultPrivate, setDefaultPrivate] = useState(true);
  const [auditAlerts, setAuditAlerts] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', {
        replace: true,
        state: { notice: 'You have been logged out successfully.' },
      });
    } finally {
      setLoggingOut(false);
    }
  };

  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSave = (e) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    updateDemoUserProfile({
      name: fullName.trim(),
      organization: organization.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <DashboardLayout
      title="Profile & Settings"
      subtitle="Manage account preferences, security UI controls, and API diagnostics"
    >
      <PhaseNoticeBanner
        title="Profile & Security Settings UI Foundation"
        message="Account updates here modify Phase 1 frontend state. Real credential management, password updates, and session termination are part of Phase 2."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile Summary */}
        <div className="tv-card p-6 lg:col-span-4 space-y-5 h-fit">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-xl font-bold text-white shadow-glow">
              {initials}
            </div>
            <div>
              <h2 className="text-lg font-bold text-navy-900">{user.name}</h2>
              <p className="text-xs text-slate-500">{user.email}</p>
              <span className="mt-1.5 inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                {user.role}
              </span>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Organization</span>
              <span className="font-semibold text-slate-800">{user.organization}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Default File Visibility</span>
              <span className="font-semibold text-emerald-700">Private</span>
            </div>
          </div>

          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" />
            {loggingOut ? 'Logging out...' : 'Logout'}
          </button>
        </div>

        {/* Settings Forms */}
        <div className="lg:col-span-8 space-y-6">
          <form onSubmit={handleSave} className="tv-card p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <User className="h-4 w-4 text-blue-600" />
              <h3 className="text-base font-bold text-navy-900">Account Settings</h3>
            </div>

            {savedNotice && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Workspace profile updated in Phase 1 session.
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profileName"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="profileName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="tv-input"
                />
              </div>

              <div>
                <label
                  htmlFor="profileEmail"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="profileEmail"
                    type="email"
                    value={user.email}
                    disabled
                    className="tv-input bg-slate-50 pl-10 text-slate-500 cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="profileOrg"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Organization
              </label>
              <input
                id="profileOrg"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="tv-input"
              />
            </div>

            <div className="flex justify-end">
              <button type="submit" className="tv-btn-primary">
                Save Profile Changes
              </button>
            </div>
          </form>

          {/* Security Settings UI */}
          <div className="tv-card p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Shield className="h-4 w-4 text-purple-600" />
              <h3 className="text-base font-bold text-navy-900">Security Settings UI</h3>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-navy-900">
                    Enforce Private-by-Default Uploads
                  </p>
                  <p className="text-xs text-slate-500">
                    Required baseline policy for all newly uploaded TrustVault assets.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={defaultPrivate}
                  onChange={(e) => setDefaultPrivate(e.target.checked)}
                  className="h-4 w-4 accent-blue-600"
                />
              </label>

              <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-navy-900">
                    Audit Notification Alerts
                  </p>
                  <p className="text-xs text-slate-500">
                    Surface alerts when external shares are accessed or revoked (Phase 2).
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={auditAlerts}
                  onChange={(e) => setAuditAlerts(e.target.checked)}
                  className="h-4 w-4 accent-purple-600"
                />
              </label>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-3">
                  <KeyRound className="h-5 w-5 text-slate-600" />
                  <div>
                    <p className="text-sm font-semibold text-navy-900">
                      Password & MFA Enforcement
                    </p>
                    <p className="text-xs text-slate-500">
                      Server-side password rotation and session controls arrive in Phase 2.
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                  Phase 2
                </span>
              </div>
            </div>
          </div>

          {/* Development Connection Status */}
          <div className="tv-card p-6 space-y-3">
            <h3 className="text-base font-bold text-navy-900">
              Backend & MongoDB Atlas Diagnostics
            </h3>
            <p className="text-xs text-slate-500">
              Live status fetched from <code className="font-semibold">GET /api/health</code>.
            </p>
            <ConnectionStatusBadge />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
