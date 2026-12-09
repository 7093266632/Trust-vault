import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Document owner is required'],
      index: true,
    },
    originalName: {
      type: String,
      required: [true, 'Original file name is required'],
      trim: true,
      maxlength: [255, 'File name cannot exceed 255 characters'],
    },
    // Internal storage identifiers are excluded from standard API responses.
    storedName: {
      type: String,
      required: [true, 'Stored file identifier is required'],
      unique: true,
      trim: true,
      select: false,
    },
    mimeType: {
      type: String,
      required: [true, 'MIME type is required'],
      trim: true,
    },
    extension: {
      type: String,
      required: [true, 'File extension is required'],
      lowercase: true,
      trim: true,
      index: true,
    },
    size: {
      type: Number,
      required: [true, 'File size is required'],
      min: [1, 'Empty files are not allowed'],
    },
    storagePath: {
      type: String,
      required: [true, 'Storage path is required'],
      select: false,
    },
    storageDriver: {
      type: String,
      enum: ['local', 'object-storage'],
      default: 'local',
      select: false,
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'deleted'],
        message: 'Status must be active or deleted',
      },
      default: 'active',
      index: true,
    },
    // Documents are private by default; sharing requires explicit Share records (Phase 4).
    isPrivate: {
      type: Boolean,
      default: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    pendingStorageCleanup: {
      type: Boolean,
      default: false,
      select: false,
    },
    storageCleanupError: {
      type: String,
      default: null,
      select: false,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    versionKey: false,
    toJSON: {
      transform(_doc, ret) {
        delete ret.storagePath;
        delete ret.storedName;
        delete ret.storageDriver;
        delete ret.pendingStorageCleanup;
        delete ret.storageCleanupError;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.storagePath;
        delete ret.storedName;
        delete ret.storageDriver;
        delete ret.pendingStorageCleanup;
        delete ret.storageCleanupError;
        return ret;
      },
    },
  }
);

documentSchema.index({ owner: 1, status: 1, createdAt: -1 });
documentSchema.index({ owner: 1, status: 1, extension: 1 });
documentSchema.index({ pendingStorageCleanup: 1 });

documentSchema.methods.toSafeObject = function toSafeObject() {
  const ownerValue =
    this.owner && typeof this.owner === 'object' && this.owner._id
      ? {
          _id: this.owner._id.toString(),
          name: this.owner.name,
          email: this.owner.email,
        }
      : this.owner?.toString();

  return {
    _id: this._id.toString(),
    id: this._id.toString(),
    owner: ownerValue,
    originalName: this.originalName,
    mimeType: this.mimeType,
    extension: this.extension,
    size: this.size,
    status: this.status,
    isPrivate: this.isPrivate,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const Document = mongoose.model('Document', documentSchema);

export default Document;
