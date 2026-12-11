import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import AnimatedTopDock from '../components/AnimatedTopDock';
import BrandLogo from '../components/BrandLogo';
import HaloBackground from '../components/HaloBackground';

const AUTH_DOCK_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Login', to: '/login' },
  { label: 'Sign Up', to: '/signup' },
  { label: 'Forgot Password', to: '/forgot-password' },
];

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      <div className="hidden lg:flex flex-col justify-between tv-vault-hero-bg p-12 text-white relative overflow-hidden">
        <HaloBackground intensity={0.85} />
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-purple-600/20 blur-3xl" />

        <Link to="/" className="relative z-10 w-fit">
          <BrandLogo />
        </Link>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300">
            <ShieldCheck className="h-4 w-4" />
            Zero-Trust Document Architecture
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Your Documents. Your Control. Your Trust.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            TrustVault keeps every uploaded document private by default, isolates storage
            identifiers from client views, and records access decisions in an append-only audit
            trail.
          </p>

          <ul className="space-y-3 pt-2 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0" />
              Private-by-default ownership model
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-purple-400 shrink-0" />
              Granular View & Download sharing controls
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0" />
              Instant access revocation & audit visibility
            </li>
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
          <Lock className="h-3.5 w-3.5" />
          Phase 1 UI Foundation · Backend authentication arrives in Phase 2
        </div>
      </div>

      <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex justify-center">
            <AnimatedTopDock
              items={AUTH_DOCK_ITEMS}
              variant="light-glass"
              className="!flex"
            />
          </div>

          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <BrandLogo darkText />
            </Link>
            <Link
              to="/"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Back to Home
            </Link>
          </div>

          <div className="tv-card p-7 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-navy-900">
                {title}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
