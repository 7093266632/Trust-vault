import { Download, FileText, Loader2, ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';

export default function DocumentViewerModal({
  isOpen,
  title,
  loading,
  error,
  blobUrl,
  mimeType,
  canDownload = false,
  onDownload,
  onClose,
}) {
  useEffect(() => {
    return () => {
      if (blobUrl) {
        window.URL.revokeObjectURL(blobUrl);
      }
    };
  }, [blobUrl]);

  if (!isOpen) return null;

  const isImage = mimeType?.startsWith('image/');
  const isPdfOrText =
    mimeType?.includes('pdf') || mimeType?.startsWith('text/plain');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm">
      <div className="tv-card flex h-[85vh] w-full max-w-5xl flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-navy-900">
                {title || 'Document Preview'}
              </h3>
              <p className="flex items-center gap-1 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Authenticated stream preview ·{' '}
                {canDownload ? 'View & Download' : 'View-Only Access'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canDownload && onDownload && (
              <button
                type="button"
                onClick={onDownload}
                className="tv-btn-primary py-1.5 px-3 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 overflow-auto bg-slate-100 p-4 flex items-center justify-center">
          {loading ? (
            <div className="flex flex-col items-center gap-3 text-slate-600">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <p className="text-xs font-medium">
                Authorizing and loading secure preview...
              </p>
            </div>
          ) : error ? (
            <div className="max-w-md rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-xs text-rose-800 space-y-2">
              <p className="font-bold text-sm">Preview Unavailable</p>
              <p>{error}</p>
            </div>
          ) : !blobUrl ? null : isImage ? (
            <img
              src={blobUrl}
              alt={title}
              className="max-h-full max-w-full rounded-xl object-contain shadow-md"
            />
          ) : isPdfOrText ? (
            <iframe
              src={blobUrl}
              title={title}
              className="h-full w-full rounded-xl border border-slate-200 bg-white"
            />
          ) : (
            <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-600">
              Inline preview is not supported for this format.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
