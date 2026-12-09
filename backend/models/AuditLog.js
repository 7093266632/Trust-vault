import mongoose from 'mongoose';

const AUDIT_ACTIONS = [
  'USER_REGISTERED',
  'USER_LOGIN',
  'USER_LOGIN_FAILED',
  'USER_LOGOUT',
  'DOCUMENT_UPLOADED',
  'DOCUMENT_VIEWED',
  'DOCUMENT_DOWNLOADED',
  'DOCUMENT_DELETED',
  'DOCUMENT_SHARED',
  'PERMISSION_CHANGED',
  'SHARE_REVOKED',
  'DOCUMENT_ACCESS_DENIED',
  'PASSWORD_RESET',
  'PASSWORD_RESET_REQUESTED',
];

const auditLogSchema = new mongoose.Schema(
  {
    sequenceNumber: {
      type: Number,
      required: [true, 'Sequence number is required'],
      min: [1, 'Sequence number must be at least 1'],
      immutable: true,
    },
    actorUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      immutable: true,
    },
    actorEmail: {
      type: String,
      default: null,
      trim: true,
      lowercase: true,
      immutable: true,
    },
    action: {
      type: String,
      required: [true, 'Audit action is required'],
      enum: {
        values: AUDIT_ACTIONS,
        message: 'Unsupported audit action',
      },
      immutable: true,
    },
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      default: null,
      immutable: true,
    },
    targetUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      immutable: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      required: true,
      immutable: true,
    },
    ipAddress: {
      type: String,
      default: null,
      immutable: true,
    },
    userAgent: {
      type: String,
      default: null,
      immutable: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
      immutable: true,
    },
    previousHash: {
      type: String,
      required: [true, 'Previous hash is required'],
      immutable: true,
    },
    currentHash: {
      type: String,
      required: [true, 'Current hash is required'],
      immutable: true,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    versionKey: false,
  }
);

auditLogSchema.index(
  { sequenceNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { sequenceNumber: { $type: 'number' } },
  }
);
auditLogSchema.index({ actorUserId: 1, timestamp: -1 });
auditLogSchema.index({ documentId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });
auditLogSchema.index({ timestamp: -1 });

// Append-only safeguard at the Mongoose layer: audit records must never be mutated or deleted via application APIs.
function blockAuditMutation(next) {
  return next(
    new Error('AuditLog records are append-only and cannot be modified or deleted')
  );
}

auditLogSchema.pre('updateOne', blockAuditMutation);
auditLogSchema.pre('updateMany', blockAuditMutation);
auditLogSchema.pre('findOneAndUpdate', blockAuditMutation);
auditLogSchema.pre('replaceOne', blockAuditMutation);
auditLogSchema.pre('findOneAndReplace', blockAuditMutation);
auditLogSchema.pre('deleteOne', blockAuditMutation);
auditLogSchema.pre('deleteMany', blockAuditMutation);
auditLogSchema.pre('findOneAndDelete', blockAuditMutation);

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export { AUDIT_ACTIONS };
export default AuditLog;
