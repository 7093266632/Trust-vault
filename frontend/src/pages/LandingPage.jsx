import {
  ArrowRight,
  CheckCircle2,
  Eye,
  FileCheck2,
  FileLock2,
  History,
  KeyRound,
  Lock,
  Share2,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import ConnectionStatusBadge from '../components/ConnectionStatusBadge';
import HaloBackground from '../components/HaloBackground';
import SecurityBentoGrid from '../components/SecurityBentoGrid';
import PublicLayout from '../layouts/PublicLayout';

const FEATURES = [
  {
    icon: Lock,
    title: 'Private by Default',
    description:
      'Every uploaded document starts strictly private to its owner. Nothing becomes accessible until you explicitly authorize a recipient.',
  },
  {
    icon: Share2,
    title: 'Scoped Sharing Controls',
    description:
      'Grant tailored View-only or Download permissions per recipient and inspect active shares from one unified governance console.',
  },
  {
    icon: History,
    title: 'Append-Only Audit Trail',
    description:
      'Track uploads, views, downloads, share grants, and revocations with immutable timestamped audit events designed for compliance.',
  },
  {
    icon: FileCheck2,
    title: 'Centralized Vault Workspace',
    description:
      'Search, filter, and organize confidential agreements, financial filings, and internal policies with zero clutter.',
  },
];

const SECURITY_PRINCIPLES = [
  {
    icon: KeyRound,
    title: 'Server-Side Authorization Ready',
    description:
      'Architecture separates UI state from backend enforcement so every document request is validated server-side in Phase 2.',
  },
  {
    icon: ShieldAlert,
    title: 'Instant Revocation Design',
    description:
      'Share records track active vs. revoked state with explicit revocation timestamps so revoked recipients lose access immediately.',
  },
  {
    icon: FileLock2,
    title: 'Internal Storage Isolation',
    description:
      'Storage paths are excluded from standard API projections so internal filesystem locations are never exposed to clients.',
  },
  {
    icon: Eye,
    title: 'Least-Privilege Visibility',
    description:
      'Distinguishes View and Download scopes clearly at both the data model and workspace interface levels.',
  },
];

const STEPS = [
  {
    step: '01',
    icon: UploadCloud,
    title: 'Upload to Your Private Vault',
    description:
      'Select confidential files with metadata inspection. Every asset defaults to Private ownership upon intake.',
  },
  {
    step: '02',
    icon: Share2,
    title: 'Assign Recipient & Permission',
    description:
      'Choose a specific recipient email and select either View or Download access—nothing broader than required.',
  },
  {
    step: '03',
    icon: ShieldCheck,
    title: 'Monitor & Revoke Anytime',
    description:
      'Review document activity in the audit console and revoke external or internal access with a single click.',
  },
];

export default function LandingPage() {
  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden tv-vault-hero-bg text-white">
        <HaloBackground intensity={1} />

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold text-blue-300">
                <ShieldCheck className="h-4 w-4" />
                Enterprise Secure Document Sharing Platform
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
                Your Documents. Your Control. Your Trust.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                TrustVault is a security-first document sharing workspace designed for teams that
                cannot afford accidental exposure. Keep sensitive files private by default, grant
                granular View or Download permissions, and maintain an auditable record of every
                interaction.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/signup" className="tv-btn-primary px-6 py-3 text-base">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-navy-900 px-6 py-3 text-base font-semibold text-white transition hover:border-slate-500 hover:bg-navy-800"
                >
                  Login
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-400" />
                  Private-by-default files
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-purple-400" />
                  View & Download permission tiers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-blue-400" />
                  Append-only audit architecture
                </span>
              </div>
            </div>

            {/* Hero Right Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-800 bg-navy-900/90 p-6 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                      Vault Control Snapshot
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      Phase 1 Architecture Foundation
                    </p>
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                    Private Default
                  </span>
                </div>

                <div className="mt-5 space-y-3">
                  {[
                    {
                      name: 'Q4_Zero_Trust_Review.pdf',
                      badge: 'Private',
                      accent: 'bg-slate-800 text-slate-300',
                    },
                    {
                      name: 'SOC2_Compliance_Checklist.xlsx',
                      badge: 'Download · 2 Users',
                      accent: 'bg-blue-500/20 text-blue-300',
                    },
                    {
                      name: 'Incident_Response_Playbook.docx',
                      badge: 'View Only · 1 User',
                      accent: 'bg-purple-500/20 text-purple-300',
                    },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-navy-950/70 px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileLock2 className="h-4 w-4 shrink-0 text-blue-400" />
                        <span className="truncate text-xs font-medium text-slate-200">
                          {item.name}
                        </span>
                      </div>
                      <span
                        className={`ml-2 shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${item.accent}`}
                      >
                        {item.badge}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-xl bg-white p-1">
                  <ConnectionStatusBadge />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About / Features Section */}
      <section id="features" className="bg-white py-20">
        <div id="about" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Platform Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              Built for Controlled, Auditable Document Exchange
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every workflow inside TrustVault is structured to eliminate ambiguity between document
              owners, authorized recipients, and compliance reviewers.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="tv-card p-6 transition-all duration-200 hover:-translate-y-1 hover:border-blue-200"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-sm">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-navy-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Features Section */}
      <section id="security" className="bg-navy-950 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-bold uppercase tracking-widest text-purple-400">
                Security Architecture
              </span>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Security Foundations Engineered from Day One
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                TrustVault is structured so UI controls never substitute for backend validation. In
                Phase 1, our database schemas and API contracts establish strict ownership,
                hidden storage paths, and append-only audit modeling ahead of Phase 2 enforcement.
              </p>
              <div className="pt-2">
                <Link to="/audit-logs" className="tv-btn-primary">
                  Inspect Audit Console UI
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid gap-5 sm:grid-cols-2">
              {SECURITY_PRINCIPLES.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-slate-800 bg-navy-900/90 p-6 transition hover:border-blue-500/40"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-14">
            <SecurityBentoGrid />
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-purple-600">
              How It Works
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              Three Clear Steps to Secure Collaboration
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {STEPS.map(({ step, icon: Icon, title, description }) => (
              <div key={step} className="tv-card relative p-7">
                <span className="text-xs font-extrabold tracking-widest text-blue-600">
                  STEP {step}
                </span>
                <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-bold text-navy-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 rounded-3xl bg-gradient-to-r from-navy-900 via-navy-950 to-indigo-950 p-8 sm:p-10 text-white shadow-xl flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h3 className="text-2xl font-bold">Ready to explore the TrustVault workspace?</h3>
              <p className="mt-1.5 text-sm text-slate-300">
                Create an account preview or sign in to inspect the dashboard, vault, sharing, and
                audit log foundation.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/signup" className="tv-btn-primary">
                Get Started
              </Link>
              <Link
                to="/dashboard"
                className="rounded-xl border border-slate-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Dashboard Preview
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
