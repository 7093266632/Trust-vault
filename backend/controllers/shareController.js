import mongoose from 'mongoose';
import Document from '../models/Document.js';
import Share from '../models/Share.js';
import User from '../models/User.js';
import { logAuditEvent } from '../services/auditService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const ALLOWED_PERMISSIONS = new Set(['view', 'download']);

function ensureDbConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(
      503,
      'Sharing service unavailable: MongoDB Atlas is not connected.'
    );
  }
}

export const createShare = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const { documentId, recipientEmail, permission } = req.body;

  if (!documentId || !mongoose.Types.ObjectId.isValid(documentId)) {
    throw new ApiError(400, 'Please provide a valid document ID.');
  }

  const normalizedEmail = String(recipientEmail || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new ApiError(400, 'Please provide a valid recipient email address.');
  }

  const normalizedPermission = String(permission || '').trim().toLowerCase();
  if (!ALLOWED_PERMISSIONS.has(normalizedPermission)) {
    throw new ApiError(400, 'Permission must be either "view" or "download".');
  }

  const doc = await Document.findOne({ _id: documentId, status: 'active' });
  if (!doc) {
    throw new ApiError(404, 'Document not found.');
  }

  if (!doc.owner.equals(req.user._id)) {
    await logAuditEvent({
      actorUserId: req.user._id,
      actorEmail: req.user.email,
      action: 'DOCUMENT_ACCESS_DENIED',
      documentId: doc._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: { reason: 'non_owner_share_attempt' },
    });
    throw new ApiError(403, 'Only the document owner can share this document.');
  }

  const recipient = await User.findOne({
    email: normalizedEmail,
    isActive: true,
  });
  if (!recipient) {
    throw new ApiError(
      404,
      'Recipient account not found. Only registered TrustVault users can receive shared documents.'
    );
  }

  if (recipient._id.equals(req.user._id)) {
    throw new ApiError(400, 'You cannot share a document with yourself.');
  }

  const existingActive = await Share.findOne({
    document: doc._id,
    recipient: recipient._id,
    status: 'active',
  });
  if (existingActive) {
    throw new ApiError(
      409,
      'This user already has active access to this document.'
    );
  }

  const share = await Share.create({
    document: doc._id,
    owner: req.user._id,
    recipient: recipient._id,
    permission: normalizedPermission,
    status: 'active',
  });

  await share.populate([
    { path: 'document', select: 'originalName mimeType extension size status createdAt' },
    { path: 'recipient', select: 'name email' },
    { path: 'owner', select: 'name' },
  ]);

  await logAuditEvent({
    actorUserId: req.user._id,
    actorEmail: req.user.email,
    action: 'DOCUMENT_SHARED',
    documentId: doc._id,
    targetUserId: recipient._id,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
    metadata: {
      shareId: share._id.toString(),
      recipientEmail: recipient.email,
      permission: share.permission,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Document shared successfully.',
    share: share.toSafeObject(),
  });
});

export const updateSharePermission = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const { shareId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(shareId)) {
    throw new ApiError(404, 'Share record not found.');
  }

  const normalizedPermission = String(req.body?.permission || '')
    .trim()
    .toLowerCase();
  if (!ALLOWED_PERMISSIONS.has(normalizedPermission)) {
    throw new ApiError(400, 'Permission must be either "view" or "download".');
  }

  const existingShare = await Share.findById(shareId);
  if (!existingShare) {
    throw new ApiError(404, 'Share record not found.');
  }

  const doc = await Document.findOne({
    _id: existingShare.document,
    status: 'active',
  });
  if (!doc) {
    throw new ApiError(404, 'Associated document not found.');
  }

  if (
    !doc.owner.equals(req.user._id) ||
    !existingShare.owner.equals(req.user._id)
  ) {
    await logAuditEvent({
      actorUserId: req.user._id,
      actorEmail: req.user.email,
      action: 'DOCUMENT_ACCESS_DENIED',
      documentId: doc._id,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: {
        shareId: existingShare._id.toString(),
        reason: 'non_owner_permission_update',
      },
    });
    throw new ApiError(
      403,
      'Only the document owner can update sharing permissions.'
    );
  }

  const previousPermission = existingShare.permission;

  // Atomic update ensures only an active owner-owned share is modified.
  const updatedShare = await Share.findOneAndUpdate(
    {
      _id: shareId,
      owner: req.user._id,
      status: 'active',
    },
    { $set: { permission: normalizedPermission } },
    { new: true }
  );

  if (!updatedShare) {
    throw new ApiError(
      400,
      'Cannot change permissions on a revoked share. Create a new share instead.'
    );
  }

  await updatedShare.populate([
    { path: 'document', select: 'originalName mimeType extension size status createdAt' },
    { path: 'recipient', select: 'name email' },
    { path: 'owner', select: 'name' },
  ]);

  await logAuditEvent({
    actorUserId: req.user._id,
    actorEmail: req.user.email,
    action: 'PERMISSION_CHANGED',
    documentId: doc._id,
    targetUserId: existingShare.recipient,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
    metadata: {
      shareId: updatedShare._id.toString(),
      previousPermission,
      newPermission: updatedShare.permission,
    },
  });

  res.status(200).json({
    success: true,
    message: `Permission updated to ${updatedShare.permission}.`,
    share: updatedShare.toSafeObject(),
  });
});

export const revokeShare = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const { shareId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(shareId)) {
    throw new ApiError(404, 'Share record not found.');
  }

  const existingShare = await Share.findById(shareId);
  if (!existingShare) {
    throw new ApiError(404, 'Share record not found.');
  }

  const doc = await Document.findById(existingShare.document);
  const isOwner =
    existingShare.owner.equals(req.user._id) &&
    (!doc || doc.owner.equals(req.user._id));

  if (!isOwner) {
    await logAuditEvent({
      actorUserId: req.user._id,
      actorEmail: req.user.email,
      action: 'DOCUMENT_ACCESS_DENIED',
      documentId: existingShare.document,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      metadata: {
        shareId: existingShare._id.toString(),
        reason: 'non_owner_revoke_attempt',
      },
    });
    throw new ApiError(403, 'Only the document owner can revoke access.');
  }

  // Atomic revocation committed to MongoDB before returning success.
  const revokedShare = await Share.findOneAndUpdate(
    {
      _id: shareId,
      owner: req.user._id,
      status: 'active',
    },
    {
      $set: {
        status: 'revoked',
        revokedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!revokedShare) {
    throw new ApiError(400, 'Share access has already been revoked.');
  }

  await revokedShare.populate([
    { path: 'document', select: 'originalName mimeType extension size status createdAt' },
    { path: 'recipient', select: 'name email' },
    { path: 'owner', select: 'name' },
  ]);

  await logAuditEvent({
    actorUserId: req.user._id,
    actorEmail: req.user.email,
    action: 'SHARE_REVOKED',
    documentId: revokedShare.document?._id || existingShare.document,
    targetUserId:
      revokedShare.recipient?._id || existingShare.recipient || null,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
    metadata: {
      shareId: revokedShare._id.toString(),
      revokedAt: revokedShare.revokedAt?.toISOString(),
    },
  });

  res.status(200).json({
    success: true,
    message: 'Share access revoked immediately.',
    share: revokedShare.toSafeObject(),
  });
});

export const getReceivedShares = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
  );
  const search = String(req.query.search || '').trim().toLowerCase();
  const permissionFilter = String(req.query.permission || 'ALL')
    .trim()
    .toLowerCase();

  const baseQuery = {
    recipient: req.user._id,
    status: 'active',
  };
  if (ALLOWED_PERMISSIONS.has(permissionFilter)) {
    baseQuery.permission = permissionFilter;
  }

  const shares = await Share.find(baseQuery)
    .sort({ createdAt: -1 })
    .populate({
      path: 'document',
      match: { status: 'active' },
      select: 'originalName mimeType extension size createdAt',
    })
    .populate('owner', 'name');

  const filtered = shares
    .filter((share) => Boolean(share.document))
    .filter((share) => {
      if (!search) return true;
      const docName = (share.document?.originalName || '').toLowerCase();
      const ownerName = (share.owner?.name || '').toLowerCase();
      return docName.includes(search) || ownerName.includes(search);
    });

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * limit, safePage * limit);

  res.status(200).json({
    success: true,
    shares: paged.map((share) => ({
      _id: share._id.toString(),
      id: share._id.toString(),
      permission: share.permission,
      status: share.status,
      sharedAt: share.createdAt,
      owner: {
        _id: share.owner?._id?.toString() || null,
        name: share.owner?.name || 'Document Owner',
      },
      document: {
        _id: share.document._id.toString(),
        originalName: share.document.originalName,
        mimeType: share.document.mimeType,
        extension: share.document.extension,
        size: share.document.size,
        createdAt: share.document.createdAt,
      },
    })),
    pagination: {
      page: safePage,
      limit,
      totalItems,
      totalPages,
    },
  });
});

export const getSentShares = asyncHandler(async (req, res) => {
  ensureDbConnected();

  const { documentId, status } = req.query;
  const query = {
    owner: req.user._id,
  };

  if (documentId) {
    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      throw new ApiError(400, 'Invalid document ID filter.');
    }
    query.document = documentId;
  }

  if (status && ['active', 'revoked'].includes(String(status).toLowerCase())) {
    query.status = String(status).toLowerCase();
  }

  const shares = await Share.find(query)
    .sort({ createdAt: -1 })
    .populate('document', 'originalName mimeType extension size status createdAt')
    .populate('recipient', 'name email');

  res.status(200).json({
    success: true,
    shares: shares
      .filter((share) => share.document && share.document.status === 'active')
      .map((share) => share.toSafeObject()),
  });
});
