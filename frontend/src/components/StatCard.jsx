export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'blue',
}) {
  const accentStyles =
    accent === 'purple'
      ? 'from-purple-600 to-indigo-600'
      : accent === 'navy'
      ? 'from-navy-800 to-blue-700'
      : 'from-blue-600 to-purple-600';

  return (
    <div className="tv-card group p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-navy-900">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${accentStyles} text-white shadow-sm transition-transform duration-200 group-hover:scale-105`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
