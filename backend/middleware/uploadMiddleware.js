import multer from 'multer';
import path from 'path';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const MAX_FILE_SIZE_BYTES = env.maxUploadBytes || 10 * 1024 * 1024;

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04]; // PK\x03\x04 (OOXML)
const ZIP_EMPTY_MAGIC = [0x50, 0x4b, 0x05, 0x06];
const OLE2_MAGIC = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]; // Legacy MS Office

function startsWithBytes(buffer, bytes) {
  if (!buffer || buffer.length < bytes.length) return false;
  for (let i = 0; i < bytes.length; i += 1) {
    if (buffer[i] !== bytes[i]) return false;
  }
  return true;
}

function isSafeTextBuffer(buffer) {
  if (!buffer || buffer.length === 0) return false;
  // Block executable / binary signatures disguised as .txt
  if (startsWithBytes(buffer, [0x4d, 0x5a])) return false; // MZ (Windows PE/EXE)
  if (startsWithBytes(buffer, [0x7f, 0x45, 0x4c, 0x46])) return false; // ELF
  if (startsWithBytes(buffer, [0x23, 0x21])) return false; // #! shebang script
  for (let i = 0; i < Math.min(buffer.length, 8192); i += 1) {
    if (buffer[i] === 0x00) return false; // NUL byte indicates binary
  }
  return true;
}

const ALLOWED_FILE_RULES = {
  pdf: {
    mimeTypes: new Set(['application/pdf']),
    verifySignature: (buf) => startsWithBytes(buf, PDF_MAGIC),
  },
  doc: {
    mimeTypes: new Set(['application/msword']),
    verifySignature: (buf) => startsWithBytes(buf, OLE2_MAGIC),
  },
  docx: {
    mimeTypes: new Set([
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]),
    verifySignature: (buf) =>
      startsWithBytes(buf, ZIP_MAGIC) || startsWithBytes(buf, ZIP_EMPTY_MAGIC),
  },
  txt: {
    mimeTypes: new Set(['text/plain']),
    verifySignature: isSafeTextBuffer,
  },
  png: {
    mimeTypes: new Set(['image/png']),
    verifySignature: (buf) => startsWithBytes(buf, PNG_MAGIC),
  },
  jpg: {
    mimeTypes: new Set(['image/jpeg', 'image/pjpeg']),
    verifySignature: (buf) => startsWithBytes(buf, JPEG_MAGIC),
  },
  jpeg: {
    mimeTypes: new Set(['image/jpeg', 'image/pjpeg']),
    verifySignature: (buf) => startsWithBytes(buf, JPEG_MAGIC),
  },
  xls: {
    mimeTypes: new Set(['application/vnd.ms-excel']),
    verifySignature: (buf) => startsWithBytes(buf, OLE2_MAGIC),
  },
  xlsx: {
    mimeTypes: new Set([
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ]),
    verifySignature: (buf) =>
      startsWithBytes(buf, ZIP_MAGIC) || startsWithBytes(buf, ZIP_EMPTY_MAGIC),
  },
  ppt: {
    mimeTypes: new Set(['application/vnd.ms-powerpoint']),
    verifySignature: (buf) => startsWithBytes(buf, OLE2_MAGIC),
  },
  pptx: {
    mimeTypes: new Set([
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ]),
    verifySignature: (buf) =>
      startsWithBytes(buf, ZIP_MAGIC) || startsWithBytes(buf, ZIP_EMPTY_MAGIC),
  },
};

export const ALLOWED_EXTENSIONS = Object.keys(ALLOWED_FILE_RULES);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

export function uploadSingleDocument(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new ApiError(
            413,
            'File exceeds the maximum allowed size of 10 MB.'
          )
        );
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(
          new ApiError(
            400,
            'Only one file may be uploaded per request under the "file" field.'
          )
        );
      }
      return next(new ApiError(400, err.message));
    }

    return next(err);
  });
}

export function sanitizeOriginalFilename(rawName) {
  const base = path.basename(String(rawName || '')).replace(/[\x00-\x1f\x7f]/g, '');
  return base.trim().slice(0, 255);
}

export function validateUploadedFile(req, _res, next) {
  const file = req.file;
  if (!file) {
    return next(new ApiError(400, 'Please select a file to upload.'));
  }

  if (!file.buffer || file.size === 0 || file.buffer.length === 0) {
    return next(new ApiError(400, 'Empty files cannot be uploaded.'));
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return next(
      new ApiError(413, 'File exceeds the maximum allowed size of 10 MB.')
    );
  }

  const sanitizedName = sanitizeOriginalFilename(file.originalname);
  if (!sanitizedName) {
    return next(new ApiError(400, 'Invalid file name.'));
  }

  const ext = path.extname(sanitizedName).toLowerCase().replace(/^\./, '');
  const rule = ALLOWED_FILE_RULES[ext];
  if (!rule) {
    return next(
      new ApiError(
        400,
        `Unsupported file type ".${ext || 'unknown'}". Allowed types: ${ALLOWED_EXTENSIONS.map((e) => e.toUpperCase()).join(', ')}.`
      )
    );
  }

  const normalizedMime = String(file.mimetype || '')
    .toLowerCase()
    .split(';')[0]
    .trim();

  if (!rule.mimeTypes.has(normalizedMime)) {
    return next(
      new ApiError(
        400,
        `MIME type "${normalizedMime || 'unknown'}" is not valid for .${ext} files.`
      )
    );
  }

  if (!rule.verifySignature(file.buffer)) {
    return next(
      new ApiError(
        400,
        `File content signature does not match a valid .${ext} document.`
      )
    );
  }

  req.validatedFile = {
    originalName: sanitizedName,
    extension: ext,
    mimeType: normalizedMime,
    size: file.size,
    buffer: file.buffer,
  };

  return next();
}
