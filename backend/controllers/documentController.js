import mongoose from 'mongoose';
import { Transform } from 'stream';
import Document from '../models/Document.js';
import Share from '../models/Share.js';
import {
  getDocumentAuditHistory,
  logAuditEvent,
} from '../services/auditService.js';
import {
  deletePrivateFile,
  openPrivateReadStream,
  savePrivateFile,
} from '../services/fileStorageService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const SAFE_INLINE_PREVIEW_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/pjpeg',
  'text/plain',
]);

function ensureDbConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(
      503,
      'Document service unavailable: MongoDB Atlas is not connected.'
    );
  }
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function encodeContentDispositionFilename(filename, dispositionType = 'attachment') {
  const asciiFallback = String(filename || 'document')
    .replace(/[^\x20-\x7e]/g, '_')
    .replace(/["\\]/g, '_');
  const utf8Encoded = encodeURIComponent(String(filename || 'document')).replace(
    /['()*!]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `${dispositionType}; filename="${asciiFallback}"; filename*=UTF-8''${utf8Encoded}`;
}

/**
 * Authorizes view or download access directly against MongoDB Document + Share records.
 * Never caches decisions and never trusts client-supplied permissions.
 */
async function authorizeDocumentAccess({
  documentId,
  userId,
  actorEmail = null,
  requiredMode,
  includeStorage = false,
  ip = null,
  userAgent = null,
}) {
  if (!mongoose.Types.ObjectId.isValid(documentId)) {
    throw new ApiError(404, 'Document not found.');
  }

  let query = Document.findOne({ _id: documentId, status: 'active' });
  if (includeStorage) {
    query = query.select('+storagePath +storedName +storageDriver');
  }
  const doc = await query;

  if (!doc) {
    throw new ApiError(404, 'Document not found.');
  }

  const isOwner = doc.owner.equals(userId);
  if (isOwner) {
    return { doc, share: null, isOwner: true };
  }

  const activeShare = await Share.findOne({
    document: doc._id,
    recipient: userId,
    status: 'active',
  });

  if (!activeShare) {
    await logAuditEvent({
      actorUserId: userId,
      actorEmail,
      action: 'DOCUMENT_ACCESS_DENIED',
      documentId: doc._id,
      ipAddress: ip,
      userAgent,
      metadata: { mode: requiredMode, reason: 'no_active_share' },
    });
    throw new ApiError(403, 'Access denied: you do not have permission to access this document.');
  }

  if (requiredMode === 'download' && activeShare.permission !== 'download') {
    await logAuditEvent({
      actorUserId: userId,
      actorEmail,
      action: 'DOCUMENT_ACCESS_DENIED',
      documentId: doc._id,
      ipAddress: ip,
      userAgent,
      metadata: {
        mode: requiredMode,
        shareId: activeShare._id.toString(),
        reason: 'view_only_cannot_download',
      },
    });
    throw new ApiError(
      403,
      'Access denied: your share permission allows viewing only, not downloading.'
    );
  }

  if (
    requiredMode === 'view' &&
    !['view', 'download'].includes(activeShare.permission)
  ) {
    await logAuditEvent({
      actorUserId: userId,
      actorEmail,
      action: 'DOCUMENT_ACCESS_DENIED',
      documentId: doc._id,
      ipAddress: ip,
      userAgent,
      metadata: { mode: requiredMode, reason: 'invalid_permission' },
    });
    throw new ApiError(403, 'Access denied.');
  }

  return { doc, share: activeShare, isOwner: false };
}

/**
 * Periodically re-verifies authorization during long-running file transfers.
 * If access is revoked or the document is deleted mid-stream, aborts immediately.
 */
function createAuthorizationGuardStream({
  documentId,
  userId,
  requiredMode,
  isOwner,
  recheckBytes = 512 * 1024,
  recheckIntervalMs = 1000,
}) {
  let bytesSinceCheck = 0;
  let lastCheckAt = Date.now();

  return new Transform({
    async transform(chunk, _encoding, callback) {
      if (isOwner) {
        return callback(null, chunk);
      }

      bytesSinceCheck += chunk.length;
      const elapsed = Date.now() - lastCheckAt;
      if (bytesSinceCheck < recheckBytes && elapsed < recheckIntervalMs) {
        return callback(null, chunk);
      }

      bytesSinceCheck = 0;
      lastCheckAt = Date.now();

      try {
        await authorizeDocumentAccess({
          documentId,
          userId,
          requiredMode,
          includeStorage: false,
        });
        return callback(null, chunk);
      } catch (err) {
        return callback(err);
      }
    },
  });
}

function setNoCacheSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, private'
  );
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
}

export const uploadDocument = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const { originalName, extension, mimeType, size, buffer } = req.validatedFile;
  let storedFile = null;

  try {
    storedFile = await savePrivateFile({ buffer, extension });

    const doc = await Document.create({
      owner: req.user._id,
      originalName,
      storedName: storedFile.storedName,
      mimeType,
      extension,
      size,
      storagePath: storedFile.storagePath,
      storageDriver: storedFile.storageDriver,
      status: 'active',
      isPrivate: true,
    });

    await doc.populate('owner', 'name email');

    await logAuditEvent({
      actorUserId: req.user._id,
      actorEmail: req.user.email,
      action: 'DOCUMENT_UPLOADED',
      documentId: doc._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: {
        originalName: doc.originalName,
        extension: doc.extension,
        size: doc.size,
        isPrivate: doc.isPrivate,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Document uploaded and stored privately.',
      document: doc.toSafeObject(),
    });
  } catch (error) {
    // Clean up stored file if MongoDB metadata persistence fails.
    if (storedFile) {
      await deletePrivateFile(storedFile).catch((cleanupErr) => {
        console.error(
          `[Storage] Failed rollback cleanup for ${storedFile.storedName}: ${cleanupErr.message}`
        );
      });
    }
    throw error;
  }
});

export const getMyDocuments = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
  );
  const search = String(req.query.search || '').trim();
  const fileType = String(req.query.fileType || req.query.type || '')
    .trim()
    .toLowerCase()
    .replace(/^\./, '');
  const sortParam = String(req.query.sort || 'date-desc');

  const query = {
    owner: req.user._id,
    status: 'active',
  };

  if (search) {
    query.originalName = { $regex: escapeRegex(search), $options: 'i' };
  }

  if (fileType && fileType !== 'all') {
    query.extension = fileType;
  }

  const sortMap = {
    'date-desc': { createdAt: -1 },
    'date-asc': { createdAt: 1 },
    'name-asc': { originalName: 1 },
    'name-desc': { originalName: -1 },
    'size-desc': { size: -1 },
  };
  const sort = sortMap[sortParam] || sortMap['date-desc'];

  const [docs, totalItems] = await Promise.all([
    Document.find(query)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'name email'),
    Document.countDocuments(query),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  const docIds = docs.map((d) => d._id);
  const activeShareCounts = docIds.length
    ? await Share.aggregate([
        { $match: { document: { $in: docIds }, status: 'active' } },
        { $group: { _id: '$document', count: { $sum: 1 } } },
      ])
    : [];
  const countMap = new Map(
    activeShareCounts.map((entry) => [entry._id.toString(), entry.count])
  );

  res.status(200).json({
    success: true,
    documents: docs.map((doc) => ({
      ...doc.toSafeObject(),
      activeShareCount: countMap.get(doc._id.toString()) || 0,
    })),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
    },
  });
});

export const getDashboardSummary = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const baseFilter = {
    owner: req.user._id,
    status: 'active',
  };

  const [totalDocuments, privateDocuments, recentDocuments] = await Promise.all([
    Document.countDocuments(baseFilter),
    Document.countDocuments({ ...baseFilter, isPrivate: true }),
    Document.find(baseFilter)
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('owner', 'name email'),
  ]);

  res.status(200).json({
    success: true,
    summary: {
      totalDocuments,
      privateDocuments,
      recentDocuments: recentDocuments.map((doc) => doc.toSafeObject()),
    },
  });
});

export const getDocumentById = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'Document not found.');
  }

  const doc = await Document.findOne({
    _id: id,
    owner: req.user._id,
    status: 'active',
  }).populate('owner', 'name email');

  if (!doc) {
    throw new ApiError(404, 'Document not found.');
  }

  res.status(200).json({
    success: true,
    document: doc.toSafeObject(),
  });
});

export const viewDocument = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const { doc, share, isOwner } = await authorizeDocumentAccess({
    documentId: req.params.id,
    userId: req.user._id,
    actorEmail: req.user.email,
    requiredMode: 'view',
    includeStorage: true,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  const normalizedMime = String(doc.mimeType || '').toLowerCase();
  if (!SAFE_INLINE_PREVIEW_MIMES.has(normalizedMime)) {
    throw new ApiError(
      415,
      `Inline preview is not supported for .${doc.extension} files. Only PDF, PNG, JPG, JPEG, and TXT previews are supported.`
    );
  }

  const { stream, size } = await openPrivateReadStream({
    storagePath: doc.storagePath,
    storedName: doc.storedName,
  });

  setNoCacheSecurityHeaders(res);
  res.setHeader('Content-Security-Policy', 'sandbox');
  res.setHeader(
    'Content-Type',
    normalizedMime === 'text/plain' ? 'text/plain; charset=utf-8' : normalizedMime
  );
  res.setHeader('Content-Length', String(size));
  res.setHeader(
    'Content-Disposition',
    encodeContentDispositionFilename(doc.originalName, 'inline')
  );

  const guardStream = createAuthorizationGuardStream({
    documentId: doc._id,
    userId: req.user._id,
    requiredMode: 'view',
    isOwner,
  });

  const abortTransfer = (streamErr) => {
    stream.destroy();
    guardStream.destroy();
    if (!res.headersSent) {
      res.status(streamErr?.statusCode || 500).json({
        success: false,
        error: {
          message: streamErr?.message || 'Failed to stream document preview.',
          statusCode: streamErr?.statusCode || 500,
        },
      });
    } else {
      res.destroy(streamErr);
    }
  };

  stream.on('error', abortTransfer);
  guardStream.on('error', abortTransfer);

  await logAuditEvent({
    actorUserId: req.user._id,
    actorEmail: req.user.email,
    action: 'DOCUMENT_VIEWED',
    documentId: doc._id,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
    metadata: {
      accessType: isOwner ? 'owner' : 'shared',
      ...(share ? { shareId: share._id.toString(), permission: share.permission } : {}),
    },
  });

  stream.pipe(guardStream).pipe(res);
});

export const downloadDocument = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const { doc, share, isOwner } = await authorizeDocumentAccess({
    documentId: req.params.id,
    userId: req.user._id,
    actorEmail: req.user.email,
    requiredMode: 'download',
    includeStorage: true,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  const { stream, size } = await openPrivateReadStream({
    storagePath: doc.storagePath,
    storedName: doc.storedName,
  });

  setNoCacheSecurityHeaders(res);
  res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
  res.setHeader('Content-Length', String(size));
  res.setHeader(
    'Content-Disposition',
    encodeContentDispositionFilename(doc.originalName, 'attachment')
  );

  const guardStream = createAuthorizationGuardStream({
    documentId: doc._id,
    userId: req.user._id,
    requiredMode: 'download',
    isOwner,
  });

  const abortTransfer = (streamErr) => {
    stream.destroy();
    guardStream.destroy();
    if (!res.headersSent) {
      res.status(streamErr?.statusCode || 500).json({
        success: false,
        error: {
          message: streamErr?.message || 'Failed to stream document.',
          statusCode: streamErr?.statusCode || 500,
        },
      });
    } else {
      res.destroy(streamErr);
    }
  };

  stream.on('error', abortTransfer);
  guardStream.on('error', abortTransfer);

  await logAuditEvent({
    actorUserId: req.user._id,
    actorEmail: req.user.email,
    action: 'DOCUMENT_DOWNLOADED',
    documentId: doc._id,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
    metadata: {
      accessType: isOwner ? 'owner' : 'shared',
      ...(share ? { shareId: share._id.toString(), permission: share.permission } : {}),
    },
  });

  stream.pipe(guardStream).pipe(res);
});

export const deleteDocument = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'Document not found.');
  }

  const doc = await Document.findOne({
    _id: id,
    owner: req.user._id,
    status: 'active',
  }).select('+storagePath +storedName +storageDriver');

  if (!doc) {
    throw new ApiError(404, 'Document not found.');
  }

  // Mark deleted first so the document immediately becomes inaccessible.
  doc.status = 'deleted';
  doc.deletedAt = new Date();
  doc.pendingStorageCleanup = true;
  await doc.save();

  let storageCleaned = false;
  let cleanupError = null;
  try {
    await deletePrivateFile({
      storagePath: doc.storagePath,
      storedName: doc.storedName,
    });
    doc.pendingStorageCleanup = false;
    doc.storageCleanupError = null;
    await doc.save();
    storageCleaned = true;
  } catch (err) {
    cleanupError = err.message;
    doc.storageCleanupError = err.message;
    await doc.save();
    console.error(
      `[Storage] Physical deletion pending reconciliation for document ${doc._id}: ${err.message}`
    );
  }

  await logAuditEvent({
    actorUserId: req.user._id,
    actorEmail: req.user.email,
    action: 'DOCUMENT_DELETED',
    documentId: doc._id,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
    metadata: {
      originalName: doc.originalName,
      storageCleaned,
      ...(cleanupError ? { cleanupError } : {}),
    },
  });

  res.status(200).json({
    success: true,
    message: storageCleaned
      ? 'Document deleted permanently.'
      : 'Document deactivated and queued for storage cleanup reconciliation.',
    storageCleaned,
  });
});

export const getDocumentAuditLogHistory = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const { page, limit } = req.query;
  const result = await getDocumentAuditHistory({
    documentId: req.params.id,
    requester: req.user,
    page,
    limit,
  });

  res.status(200).json({
    success: true,
    ...result,
  });
});
