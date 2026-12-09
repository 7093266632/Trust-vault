import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { requestPasswordReset } from '../services/authService';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const data = await requestPasswordReset({
        email: email.trim().toLowerCase(),
      });
      setResult(data);
    } catch (err) {
      setError(
        err.friendlyMessage || 'Unable to process password reset request right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your account email to generate a single-use recovery link."
    >
      <div className="space-y-5">
        {result ? (
          <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
            <div className="flex items-center gap-2.5 font-semibold">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              Reset Request Processed
            </div>
            <p className="text-xs leading-relaxed text-emerald-800">
              {result.message}
            </p>

            {result.devResetPreview?.token && (
              <div className="rounded-xl border border-blue-200 bg-white p-3.5 text-xs text-slate-700 space-y-2">
                <p className="font-semibold text-navy-900">
                  Development Mode Reset Link (hidden in production)
                </p>
                <p className="text-[11px] text-slate-500">
                  Email delivery is not configured in development; use this single-use link to test password reset:
                </p>
                <Link
                  to={`/reset-password?token=${result.devResetPreview.token}`}
                  className="tv-btn-primary w-full py-2 text-xs"
                >
                  Open Reset Password Page
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setResult(null);
                setEmail('');
              }}
              className="tv-btn-secondary w-full"
            >
              Try Another Email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="resetEmail"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Account Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="resetEmail"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="elena.vance@trustvault.io"
                  className={`tv-input pl-10 ${error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
                />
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
                  Sending Instructions...
                </>
              ) : (
                'Send Reset Instructions'
              )}
            </button>
          </form>
        )}

        <Link
          to="/login"
          className="inline-flex w-full items-center justify-center gap-2 text-xs font-semibold text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Login
        </Link>
      </div>
    </AuthLayout>
  );
}
