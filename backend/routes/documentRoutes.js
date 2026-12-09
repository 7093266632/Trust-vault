import { Router } from 'express';
import {
  deleteDocument,
  downloadDocument,
  getDashboardSummary,
  getDocumentAuditLogHistory,
  getDocumentById,
  getMyDocuments,
  uploadDocument,
  viewDocument,
} from '../controllers/documentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  uploadSingleDocument,
  validateUploadedFile,
} from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post(
  '/upload',
  uploadSingleDocument,
  validateUploadedFile,
  uploadDocument
);
router.get('/my-documents', getMyDocuments);
router.get('/summary', getDashboardSummary);
router.get('/:id', getDocumentById);
router.get('/:id/view', viewDocument);
router.get('/:id/download', downloadDocument);
router.get('/:id/audit-history', getDocumentAuditLogHistory);
router.delete('/:id', deleteDocument);

export default router;
