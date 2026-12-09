import { Router } from 'express';
import {
  getSingleAuditLog,
  listAuditLogs,
  verifyAuditTrail,
} from '../controllers/auditController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', listAuditLogs);
router.get('/verify', verifyAuditTrail);
router.get('/:id', getSingleAuditLog);

export default router;
