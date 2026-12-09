import crypto from 'crypto';
import mongoose from 'mongoose';
import AuditLog from '../models/AuditLog.js';
import Document from '../models/Document.js';
import { ApiError } from '../utils/ApiError.js';

export const GENESIS_PREVIOUS_HASH = '0'.repeat(64);

const SENSITIVE_METADATA_KEYS = new Set([
  'password',
  'passwordhash',
  'confirmpassword',
  'token',
  'resettoken',
  'resetpasswordtokenhash',
  'csrftoken',
  'session',
  'sessionid',
  'cookie',
  'cookies',
  'authorization',
  'secret',
  'storagepath',
  'storedname',
  'buffer',
]);

// Serializes concurrent audit writes in-process so sequence allocation and hash chaining stay strictly linear.
let auditWriteTail = Promise.resolve();

function enqueueAuditWrite(task) {
  const run = auditWriteTail.then(task, task);
  auditWriteTail = run.catch(() => {});
  return run;
}

/**
 * Recursively removes sensitive keys and normalizes primitives for deterministic storage & hashing.
 */
export function sanitizeMetadata(value) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (mongoose.Types.ObjectId && value instanceof mongoose.Types.ObjectId) {
    return value.toString();
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeMetadata(item));
  }
  if (typeof value === 'object') {
    const clean = {};
    for (const key of Object.keys(value).sort()) {
      if (SENSITIVE_METADATA_KEYS.has(key.toLowerCase())) {
        continue;
      }
      const nextVal = sanitizeMetadata(value[key]);
      if (nextVal !== undefined) {
        clean[key] = nextVal;
      }
    }
    return clean;
  }
  if (typeof value === 'string') {
    return value.slice(0, 1000);
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  return String(value);
}

/**
 * Deterministic canonical JSON serialization (keys sorted recursively).
 */
export function canonicalSerialize(value) {
  if (value === null || value === undefined) return 'null';
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalSerialize(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value)
      .filter((k) => value[k] !== undefined)
      .sort();
    const entries = keys.map(
      (k) => `${JSON.stringify(k)}:${canonicalSerialize(value[k])}`
    );
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value);
}

export function computeAuditHash({
  sequenceNumber,
  actorUserId,
  action,
  documentId,
  targetUserId,
  timestamp,
  metadata,
  previousHash,
}) {
  const payload = {
    sequenceNumber,
    actorUserId: actorUserId ? actorUserId.toString() : null,
    action,
    documentId: documentId ? documentId.toString() : null,
    targetUserId: targetUserId ? targetUserId.toString() : null,
    timestamp:
      timestamp instanceof Date
        ? timestamp.toISOString()
        : new Date(timestamp).toISOString(),
    metadata: sanitizeMetadata(metadata || {}),
    previousHash,
  };

  const canonical = canonicalSerialize(payload);
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

async function isReplicaSetConnected() {
  try {
    const admin = mongoose.connection.db?.admin();
    if (!admin) return false;
    const hello = await admin.command({ hello: 1 });
    return Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    return false;
  }
}

/**
 * Appends a tamper-evident, SHA-256 hash-chained audit record to MongoDB.
 * Throws if persistence fails so security-sensitive operations never silently skip auditing.
 */
export async function logAuditEvent({
  actorUserId = null,
  actorId = null,
  actorEmail = null,
  action,
  documentId = null,
  targetUserId = null,
  ipAddress = null,
  userAgent = null,
  metadata = {},
}) {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(
      503,
      'Audit service unavailable: database is not connected.'
    );
  }

  const resolvedActorId = actorUserId || actorId || null;
  const { ip: metaIp, ...restMeta } = metadata || {};
  const resolvedIp = ipAddress || metaIp || null;
  const cleanMetadata = sanitizeMetadata(restMeta) || {};
  const timestamp = new Date();

  return enqueueAuditWrite(async () => {
    const useTransaction = await isReplicaSetConnected();
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      let session = null;
      try {
        if (useTransaction) {
          session = await mongoose.startSession();
          session.startTransaction();
        }

        const latestQuery = AuditLog.findOne({
          sequenceNumber: { $type: 'number' },
          currentHash: { $type: 'string' },
        })
          .sort({ sequenceNumber: -1 })
          .select('sequenceNumber currentHash')
          .lean();
        if (session) latestQuery.session(session);
        const latest = await latestQuery;

        const sequenceNumber =
          latest && Number.isInteger(latest.sequenceNumber)
            ? latest.sequenceNumber + 1
            : 1;
        const previousHash =
          latest && typeof latest.currentHash === 'string' && latest.currentHash
            ? latest.currentHash
            : GENESIS_PREVIOUS_HASH;

        const currentHash = computeAuditHash({
          sequenceNumber,
          actorUserId: resolvedActorId,
          action,
          documentId,
          targetUserId,
          timestamp,
          metadata: cleanMetadata,
          previousHash,
        });

        const docPayload = {
          sequenceNumber,
          actorUserId: resolvedActorId,
          actorEmail: actorEmail ? String(actorEmail).trim().toLowerCase() : null,
          action,
          documentId: documentId || null,
          targetUserId: targetUserId || null,
          timestamp,
          ipAddress: resolvedIp ? String(resolvedIp).slice(0, 128) : null,
          userAgent: userAgent ? String(userAgent).slice(0, 512) : null,
          metadata: cleanMetadata,
          previousHash,
          currentHash,
        };

        const created = session
          ? (await AuditLog.create([docPayload], { session }))[0]
          : await AuditLog.create(docPayload);

        if (session) {
          await session.commitTransaction();
        }
        return created;
      } catch (err) {
        if (session && session.inTransaction()) {
          await session.abortTransaction().catch(() => {});
        }
        if (err.code === 11000 && attempt < maxAttempts) {
          continue;
        }
        throw err;
      } finally {
        if (session) {
          await session.endSession().catch(() => {});
        }
      }
    }
  });
}

// Backward-compatible alias
export const recordAuditEvent = logAuditEvent;

/**
 * Verifies sequence continuity, previousHash links, and SHA-256 hash recalculation across all audit logs.
 */
export async function verifyAuditChain() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(
      503,
      'Audit verification unavailable: database is not connected.'
    );
  }

  const records = await AuditLog.find({
    sequenceNumber: { $type: 'number' },
  })
    .sort({ sequenceNumber: 1 })
    .lean();

  const totalRecords = records.length;
  if (totalRecords === 0) {
    return {
      verified: true,
      status: 'verified',
      totalRecords: 0,
      checkedRecords: 0,
      lastSequenceNumber: 0,
      headHash: GENESIS_PREVIOUS_HASH,
      message: 'Audit trail is empty; no records to verify.',
      issue: null,
    };
  }

  let expectedSeq = 1;
  let expectedPrevHash = GENESIS_PREVIOUS_HASH;

  for (let i = 0; i < records.length; i += 1) {
    const rec = records[i];

    if (rec.sequenceNumber !== expectedSeq) {
      return {
        verified: false,
        status: 'failed',
        totalRecords,
        checkedRecords: i + 1,
        message: `Sequence discontinuity detected at index ${i}: expected sequence #${expectedSeq} but found #${rec.sequenceNumber}.`,
        issue: {
          recordId: rec._id.toString(),
          sequenceNumber: rec.sequenceNumber,
          reason: 'SEQUENCE_MISMATCH',
          expected: expectedSeq,
          actual: rec.sequenceNumber,
        },
      };
    }

    if (rec.previousHash !== expectedPrevHash) {
      return {
        verified: false,
        status: 'failed',
        totalRecords,
        checkedRecords: i + 1,
        message: `Hash chain break at sequence #${rec.sequenceNumber}: previousHash does not match preceding record.`,
        issue: {
          recordId: rec._id.toString(),
          sequenceNumber: rec.sequenceNumber,
          reason: 'PREVIOUS_HASH_MISMATCH',
          expected: expectedPrevHash,
          actual: rec.previousHash,
        },
      };
    }

    const recomputedHash = computeAuditHash({
      sequenceNumber: rec.sequenceNumber,
      actorUserId: rec.actorUserId,
      action: rec.action,
      documentId: rec.documentId,
      targetUserId: rec.targetUserId,
      timestamp: rec.timestamp,
      metadata: rec.metadata,
      previousHash: rec.previousHash,
    });

    if (rec.currentHash !== recomputedHash) {
      return {
        verified: false,
        status: 'failed',
        totalRecords,
        checkedRecords: i + 1,
        message: `Tampering detected at sequence #${rec.sequenceNumber}: stored hash does not match recomputed SHA-256 digest.`,
        issue: {
          recordId: rec._id.toString(),
          sequenceNumber: rec.sequenceNumber,
          reason: 'HASH_DIGEST_MISMATCH',
          expected: recomputedHash,
          actual: rec.currentHash,
        },
      };
    }

    expectedSeq += 1;
    expectedPrevHash = rec.currentHash;
  }

  const tail = records[records.length - 1];
  return {
    verified: true,
    status: 'verified',
    totalRecords,
    checkedRecords: totalRecords,
    lastSequenceNumber: tail.sequenceNumber,
    headHash: tail.currentHash,
    message: `All ${totalRecords} audit record(s) passed sequence and SHA-256 hash-chain verification.`,
    issue: null,
  };
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const DENIED_ACTIONS = ['USER_LOGIN_FAILED', 'DOCUMENT_ACCESS_DENIED'];

/**
 * Returns paginated audit logs scoped to admin (all) or owner (owned documents only).
 */
export async function getAuditLogs({
  requester,
  page = 1,
  limit = 15,
  action = 'ALL',
  actor = '',
  documentId = '',
  startDate = '',
  endDate = '',
}) {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(503, 'Audit service unavailable: database not connected.');
  }

  const baseScope = {};
  if (requester.role !== 'admin') {
    const ownedDocs = await Document.find({ owner: requester._id })
      .select('_id')
      .lean();
    const ownedIds = ownedDocs.map((d) => d._id);
    if (ownedIds.length === 0) {
      return {
        logs: [],
        pagination: { page: 1, limit, totalItems: 0, totalPages: 1 },
        summary: { totalEvents: 0, successfulActions: 0, deniedAttempts: 0 },
      };
    }
    baseScope.documentId = { $in: ownedIds };
  }

  const query = { ...baseScope };

  if (action && action !== 'ALL') {
    query.action = action;
  }

  if (documentId) {
    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      throw new ApiError(400, 'Invalid document ID filter.');
    }
    if (baseScope.documentId) {
      const allowed = baseScope.documentId.$in.some(
        (id) => id.toString() === documentId
      );
      if (!allowed) {
        throw new ApiError(403, 'Access denied to audit logs for this document.');
      }
    }
    query.documentId = new mongoose.Types.ObjectId(documentId);
  }

  if (actor && actor.trim()) {
    const escaped = escapeRegex(actor.trim());
    query.actorEmail = { $regex: escaped, $options: 'i' };
  }

  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) {
      const start = new Date(startDate);
      if (!Number.isNaN(start.getTime())) query.timestamp.$gte = start;
    }
    if (endDate) {
      const end = new Date(endDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        query.timestamp.$lte = end;
      }
    }
    if (Object.keys(query.timestamp).length === 0) {
      delete query.timestamp;
    }
  }

  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 15));

  const [logs, totalItems, totalEvents, deniedAttempts] = await Promise.all([
    AuditLog.find(query)
      .sort({ timestamp: -1, sequenceNumber: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .populate('actorUserId', 'name email role')
      .populate('documentId', 'originalName extension status')
      .populate('targetUserId', 'name email')
      .lean(),
    AuditLog.countDocuments(query),
    AuditLog.countDocuments(baseScope),
    AuditLog.countDocuments({
      ...baseScope,
      action: { $in: DENIED_ACTIONS },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / safeLimit));

  return {
    logs,
    pagination: {
      page: Math.min(safePage, totalPages),
      limit: safeLimit,
      totalItems,
      totalPages,
    },
    summary: {
      totalEvents,
      successfulActions: Math.max(0, totalEvents - deniedAttempts),
      deniedAttempts,
    },
  };
}

export async function getAuditLogById({ id, requester }) {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(503, 'Audit service unavailable: database not connected.');
  }
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(404, 'Audit record not found.');
  }

  const log = await AuditLog.findById(id)
    .populate('actorUserId', 'name email role')
    .populate('documentId', 'originalName extension status owner')
    .populate('targetUserId', 'name email')
    .lean();

  if (!log) {
    throw new ApiError(404, 'Audit record not found.');
  }

  if (requester.role !== 'admin') {
    const docOwner = log.documentId?.owner?.toString();
    if (!docOwner || docOwner !== requester._id.toString()) {
      throw new ApiError(
        403,
        'Access denied: you are not authorized to view this audit record.'
      );
    }
  }

  return log;
}

export async function getDocumentAuditHistory({
  documentId,
  requester,
  page = 1,
  limit = 20,
}) {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(503, 'Audit service unavailable: database not connected.');
  }
  if (!mongoose.Types.ObjectId.isValid(documentId)) {
    throw new ApiError(404, 'Document not found.');
  }

  const doc = await Document.findById(documentId).select('owner originalName status');
  if (!doc) {
    throw new ApiError(404, 'Document not found.');
  }

  if (requester.role !== 'admin' && !doc.owner.equals(requester._id)) {
    throw new ApiError(
      403,
      'Access denied: only the document owner or an administrator can view document audit history.'
    );
  }

  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));

  const query = { documentId: doc._id };
  const [logs, totalItems] = await Promise.all([
    AuditLog.find(query)
      .sort({ timestamp: -1, sequenceNumber: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .populate('actorUserId', 'name email role')
      .populate('targetUserId', 'name email')
      .lean(),
    AuditLog.countDocuments(query),
  ]);

  return {
    document: {
      _id: doc._id.toString(),
      originalName: doc.originalName,
      status: doc.status,
    },
    logs,
    pagination: {
      page: safePage,
      limit: safeLimit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / safeLimit)),
    },
  };
}
