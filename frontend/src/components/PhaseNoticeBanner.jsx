import { Info, ShieldAlert } from 'lucide-react';

export default function PhaseNoticeBanner({
  title = 'Phase 1 UI Foundation',
  message,
  variant = 'info',
}) {
  const isWarning = variant === 'security';

  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm ${
        isWarning
          ? 'border-purple-200 bg-purple-50/80 text-purple-950'
          : 'border-blue-200 bg-blue-50/80 text-slate-800'
      }`}
    >
      <div
        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
          isWarning
            ? 'bg-purple-600 text-white'
            : 'bg-blue-600 text-white'
        }`}
      >
        {isWarning ? (
          <ShieldAlert className="h-4 w-4" />
        ) : (
          <Info className="h-4 w-4" />
        )}
      </div>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
          {message}
        </p>
      </div>
    </div>
  );
}
