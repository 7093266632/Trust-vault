import {
  CheckCircle2,
  Download,
  Eye,
  Lock,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react';

const STYLES = {
  Private: {
    classes: 'border-slate-200 bg-slate-100 text-slate-700',
    icon: Lock,
  },
  Shared: {
    classes: 'border-blue-200 bg-blue-50 text-blue-700',
    icon: Users,
  },
  View: {
    classes: 'border-purple-200 bg-purple-50 text-purple-700',
    icon: Eye,
  },
  Download: {
    classes: 'border-blue-200 bg-blue-50 text-blue-700',
    icon: Download,
  },
  Active: {
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    icon: CheckCircle2,
  },
  Success: {
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    icon: CheckCircle2,
  },
  Revoked: {
    classes: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: XCircle,
  },
  Blocked: {
    classes: 'border-rose-200 bg-rose-50 text-rose-700',
    icon: ShieldAlert,
  },
};

export default function StatusBadge({ label }) {
  const raw = String(label || '');
  const normalized = raw
    ? raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase()
    : '';
  const config = STYLES[raw] || STYLES[normalized] || {
    classes: 'border-slate-200 bg-slate-100 text-slate-700',
    icon: null,
  };
  const Icon = config.icon;
  const displayText = STYLES[normalized] ? normalized : raw;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.classes}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {displayText}
    </span>
  );
}
