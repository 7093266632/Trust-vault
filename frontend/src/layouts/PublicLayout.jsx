import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import ConnectionStatusBadge from '../components/ConnectionStatusBadge';

export default function PublicLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Features', href: '/#features' },
    { label: 'Security', href: '/#security' },
    { label: 'How It Works', href: '/#how-it-works' },
    { label: 'Dashboard Preview', to: '/dashboard' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-navy-950/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="focus:outline-none">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            {navLinks.map((item) =>
              item.to ? (
                <Link
                  key={item.label}
                  to={item.to}
                  className="text-sm font-medium text-slate-300 transition hover:text-white"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  className="text-sm font-medium text-slate-300 transition hover:text-white"
                >
                  {item.label}
                </a>
              )
            )}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <ConnectionStatusBadge compact />
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
            >
              Login
            </Link>
            <Link to="/signup" className="tv-btn-primary">
              Get Started
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-xl border border-slate-700 p-2 text-slate-200 hover:bg-slate-800 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-800 bg-navy-900 px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {navLinks.map((item) =>
                item.to ? (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
                  >
                    {item.label}
                  </a>
                )
              )}
              <div className="pt-2 flex flex-col gap-2 border-t border-slate-800">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="tv-btn-primary text-center"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer id="contact" className="border-t border-slate-800 bg-navy-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo />
              <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
                Enterprise-grade document vault architecture built around private-by-default
                storage, explicit sharing scopes, immediate revocation, and append-only auditability.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Platform
              </h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <a href="/#about" className="hover:text-white transition">
                    About
                  </a>
                </li>
                <li>
                  <a href="/#features" className="hover:text-white transition">
                    Features
                  </a>
                </li>
                <li>
                  <a href="/#security" className="hover:text-white transition">
                    Privacy
                  </a>
                </li>
                <li>
                  <a href="/#contact" className="hover:text-white transition">
                    Contact
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Contact & Status
              </h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-400">
                <li>security@trustvault.example</li>
                <li>Phase 1 Architectural Foundation</li>
                <li className="pt-1">
                  <Link to="/dashboard" className="text-blue-400 hover:text-blue-300">
                    Open Workspace Preview →
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800/90 pt-6 text-xs text-slate-500 sm:flex-row">
            <p>© {new Date().getFullYear()} TrustVault. Secure Document Sharing Platform.</p>
            <p>MERN Phase 1 Foundation · Private by Default</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
