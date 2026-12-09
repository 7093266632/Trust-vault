import { Router } from 'express';
import {
  createShare,
  getReceivedShares,
  getSentShares,
  revokeShare,
  updateSharePermission,
} from '../controllers/shareController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/', createShare);
router.get('/received', getReceivedShares);
router.get('/sent', getSentShares);
router.patch('/:shareId', updateSharePermission);
router.delete('/:shareId', revokeShare);

export default router;
