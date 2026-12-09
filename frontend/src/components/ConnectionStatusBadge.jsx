import { Database, RefreshCw, Server } from 'lucide-react';
import { useVault } from '../context/VaultContext';

export default function ConnectionStatusBadge({ compact = false }) {
  const {
    healthState: { health, loading, error, refreshHealth },
  } = useVault();

  const serverOnline = Boolean(health?.server?.status === 'online');
  const dbStatus = health?.database?.status || 'disconnected';
  const dbConnected = dbStatus === 'connected';

  if (compact) {
    return (
      <button
        type="button"
        onClick={refreshHealth}
        title={
          error
            ? `Backend offline: ${error}`
            : `API: ${serverOnline ? 'Online' : 'Offline'} | DB: ${dbStatus}`
        }
        className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-slate-50"
      >
        <span
          className={`h-2 w-2 rounded-full ${
            loading
              ? 'animate-pulse bg-amber-400'
              : error
              ? 'bg-rose-500'
              : dbConnected
              ? 'bg-emerald-500'
              : 'bg-amber-500'
          }`}
        />
        <span className="hidden sm:inline">
          {loading
            ? 'Checking API...'
            : error
            ? 'API Offline'
            : dbConnected
            ? 'API & Atlas Connected'
            : 'API Online · Atlas Pending'}
        </span>
        <RefreshCw
          className={`h-3 w-3 text-slate-400 ${loading ? 'animate-spin' : ''}`}
        />
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Server className="h-4 w-4 text-blue-600" />
          <span className="font-semibold text-slate-700">Backend API:</span>
          {loading ? (
            <span className="text-amber-600 font-medium">Checking...</span>
          ) : error ? (
            <span className="text-rose-600 font-semibold">Unreachable</span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Online (:{health?.server?.port || 5000})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-purple-600" />
          <span className="font-semibold text-slate-700">MongoDB Atlas:</span>
          {loading ? (
            <span className="text-amber-600 font-medium">Checking...</span>
          ) : error ? (
            <span className="text-slate-500">Unknown</span>
          ) : dbConnected ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Connected ({health?.database?.databaseName || 'Atlas'})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              {health?.database?.configured ? dbStatus : 'Not Configured (.env)'}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={refreshHealth}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        Refresh
      </button>
    </div>
  );
}
