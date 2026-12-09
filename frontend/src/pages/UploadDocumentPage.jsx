import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Lock,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatBytes } from '../utils/formatters';
import DashboardLayout from '../layouts/DashboardLayout';
import { uploadDocument } from '../services/documentService';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'txt',
  'png',
  'jpg',
  'jpeg',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
];

export default function UploadDocumentPage() {
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [uploadedRecord, setUploadedRecord] = useState(null);

  const inferExtension = (file) => {
    const parts = file.name.split('.');
    if (parts.length > 1) {
      return parts.pop().toLowerCase();
    }
    return '';
  };

  const validateFileClient = (file) => {
    if (!file) return 'Please select a file before uploading.';
    if (file.size === 0) return 'Empty files (0 bytes) cannot be uploaded.';
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return 'File exceeds the 10 MB maximum upload limit.';
    }
    const ext = inferExtension(file);
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return `Unsupported file extension ".${ext || 'unknown'}". Allowed: ${ALLOWED_EXTENSIONS.map((e) => e.toUpperCase()).join(', ')}.`;
    }
    return '';
  };

  const handleFilePicked = (file) => {
    if (!file || uploading) return;
    setUploadedRecord(null);
    setProgress(0);

    const validationError = validateFileClient(file);
    if (validationError) {
      setSelectedFile(null);
      setError(validationError);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setError('');
    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (uploading) return;
    const file = e.dataTransfer.files?.[0];
    handleFilePicked(file);
  };

  const resetSelection = () => {
    setSelectedFile(null);
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setUploading(false);
    setProgress(0);
    setError('Upload cancelled.');
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (uploading) return;

    const validationError = validateFileClient(selectedFile);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setUploadedRecord(null);
    setUploading(true);
    setProgress(0);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await uploadDocument(selectedFile, {
        signal: controller.signal,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const pct = Math.min(
              100,
              Math.round((progressEvent.loaded * 100) / progressEvent.total)
            );
            setProgress(pct);
          }
        },
      });

      setProgress(100);
      setUploadedRecord(response.document);
      resetSelection();
    } catch (err) {
      if (err.code === 'ERR_CANCELED' || err.name === 'CanceledError') {
        setError('Upload cancelled.');
      } else {
        setError(
          err.friendlyMessage ||
            'Upload failed. Please verify the file and try again.'
        );
      }
      setProgress(0);
    } finally {
      abortControllerRef.current = null;
      setUploading(false);
    }
  };

  const fileExtLabel = selectedFile
    ? inferExtension(selectedFile).toUpperCase() || 'FILE'
    : '';

  return (
    <DashboardLayout
      title="Upload Document"
      subtitle="Upload confidential documents into private server-side vault storage"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleUpload} className="tv-card p-6 sm:p-8 lg:col-span-8 space-y-6">
          {/* Drag and Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!uploading) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
              isDragging
                ? 'border-blue-500 bg-blue-50/70'
                : 'border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-slate-50'
            }`}
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-glow">
              <UploadCloud className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-base font-bold text-navy-900">
              Drag and drop your document here
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Allowed: PDF, DOC, DOCX, TXT, PNG, JPG, JPEG, XLS, XLSX, PPT, PPTX · Max 10 MB
            </p>

            <input
              ref={fileInputRef}
              type="file"
              disabled={uploading}
              accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.xls,.xlsx,.ppt,.pptx"
              className="hidden"
              onChange={(e) => handleFilePicked(e.target.files?.[0])}
            />

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="tv-btn-secondary mt-5"
            >
              <FileUp className="h-4 w-4 text-blue-600" />
              Browse Files
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {selectedFile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-xs">
              <div className="space-y-1 min-w-0">
                <p className="truncate font-semibold text-navy-900">
                  Selected File: {selectedFile.name}
                </p>
                <p className="text-slate-600">
                  Type: <span className="font-semibold">{fileExtLabel}</span> (
                  {selectedFile.type || 'unknown'}) · Size:{' '}
                  <span className="font-semibold">{formatBytes(selectedFile.size)}</span>
                </p>
              </div>
              {!uploading && (
                <button
                  type="button"
                  onClick={resetSelection}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          )}

          {/* Upload Progress Bar */}
          {uploading && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700">
                  Uploading & verifying file signature...
                </span>
                <span className="text-blue-600">{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {uploadedRecord && (
            <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold">
                    Uploaded &ldquo;{uploadedRecord.originalName}&rdquo; privately
                  </p>
                  <p className="text-xs text-emerald-800">
                    Size: {formatBytes(uploadedRecord.size)} · Status: Private · Saved in MongoDB Atlas
                  </p>
                </div>
              </div>
              <Link to="/documents" className="tv-btn-secondary py-1.5 px-3 text-xs shrink-0">
                View My Documents
              </Link>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3">
            {uploading && (
              <button
                type="button"
                onClick={handleCancelUpload}
                className="tv-btn-secondary border-rose-200 text-rose-700 hover:bg-rose-50"
              >
                Cancel Upload
              </button>
            )}
            <button
              type="submit"
              disabled={uploading || !selectedFile}
              className="tv-btn-primary px-6 py-3"
            >
              <UploadCloud className="h-4 w-4" />
              {uploading ? 'Uploading...' : 'Upload Document'}
            </button>
          </div>
        </form>

        {/* Security Sidebar Panel */}
        <div className="tv-card p-6 lg:col-span-4 space-y-5 h-fit">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-navy-900">Private Vault Storage</h3>
              <p className="text-xs text-slate-500">Server-side enforced</p>
            </div>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-navy-900 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              Private by Default
            </p>
            <p className="mt-1.5">
              Uploaded files are validated by extension, MIME type, and binary signature, saved
              outside the public web root with cryptographic filenames, and assigned exclusively to
              your authenticated session.
            </p>
          </div>

          <ul className="space-y-2.5 text-xs text-slate-600">
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              Maximum 10 MB per upload, 1 file per request
            </li>
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-purple-600" />
              Empty files, executables, and scripts rejected
            </li>
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              No public URLs or filesystem path exposure
            </li>
          </ul>
        </div>
      </div>
    </DashboardLayout>
  );
}
