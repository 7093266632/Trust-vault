import mongoose from 'mongoose';

const shareSchema = new mongoose.Schema(
  {
    document: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      required: [true, 'Target document is required'],
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Document owner is required'],
      index: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recipient user is required'],
      index: true,
    },
    permission: {
      type: String,
      enum: {
        values: ['view', 'download'],
        message: 'Permission must be either view or download',
      },
      default: 'view',
      required: true,
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'revoked'],
        message: 'Status must be either active or revoked',
      },
      default: 'active',
      index: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    versionKey: false,
  }
);

// Prevent duplicate active shares for the same document and recipient while preserving revoked history.
shareSchema.index(
  { document: 1, recipient: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'active' },
  }
);
shareSchema.index({ recipient: 1, status: 1, createdAt: -1 });
shareSchema.index({ owner: 1, status: 1, createdAt: -1 });

shareSchema.pre('validate', function preventSelfShare(next) {
  if (this.owner && this.recipient && this.owner.equals(this.recipient)) {
    return next(new Error('Document owner cannot share a document with themselves'));
  }
  if (this.status === 'revoked' && !this.revokedAt) {
    this.revokedAt = new Date();
  }
  return next();
});

shareSchema.methods.toSafeObject = function toSafeObject() {
  const formatUserRef = (ref, includeEmail = true) => {
    if (ref && typeof ref === 'object' && ref._id) {
      return {
        _id: ref._id.toString(),
        name: ref.name,
        ...(includeEmail && ref.email ? { email: ref.email } : {}),
      };
    }
    return ref?.toString() || null;
  };

  const formatDocRef = (ref) => {
    if (ref && typeof ref === 'object' && ref._id) {
      return {
        _id: ref._id.toString(),
        originalName: ref.originalName,
        mimeType: ref.mimeType,
        extension: ref.extension,
        size: ref.size,
        status: ref.status,
        createdAt: ref.createdAt,
      };
    }
    return ref?.toString() || null;
  };

  return {
    _id: this._id.toString(),
    id: this._id.toString(),
    document: formatDocRef(this.document),
    owner: formatUserRef(this.owner, false),
    recipient: formatUserRef(this.recipient, true),
    permission: this.permission,
    status: this.status,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
    revokedAt: this.revokedAt,
  };
};

const Share = mongoose.model('Share', shareSchema);

export default Share;
