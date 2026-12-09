import { Router } from 'express';
import auditRoutes from './auditRoutes.js';
import authRoutes from './authRoutes.js';
import documentRoutes from './documentRoutes.js';
import healthRoutes from './healthRoutes.js';
import shareRoutes from './shareRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/documents', documentRoutes);
router.use('/shares', shareRoutes);
router.use('/audit-logs', auditRoutes);

router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    name: 'TrustVault API',
    phase: 'Phase 6 – Tamper-Evident Audit Trail',
    endpoints: {
      health: '/api/health',
      auth: {
        csrfToken: 'GET /api/auth/csrf-token',
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        logout: 'POST /api/auth/logout',
        me: 'GET /api/auth/me',
        forgotPassword: 'POST /api/auth/forgot-password',
        resetPassword: 'POST /api/auth/reset-password',
      },
      documents: {
        upload: 'POST /api/documents/upload',
        myDocuments: 'GET /api/documents/my-documents',
        summary: 'GET /api/documents/summary',
        details: 'GET /api/documents/:id',
        view: 'GET /api/documents/:id/view',
        download: 'GET /api/documents/:id/download',
        delete: 'DELETE /api/documents/:id',
        auditHistory: 'GET /api/documents/:id/audit-history',
      },
      shares: {
        create: 'POST /api/shares',
        received: 'GET /api/shares/received',
        sent: 'GET /api/shares/sent',
        updatePermission: 'PATCH /api/shares/:shareId',
        revoke: 'DELETE /api/shares/:shareId',
      },
      auditLogs: {
        list: 'GET /api/audit-logs',
        verify: 'GET /api/audit-logs/verify',
        details: 'GET /api/audit-logs/:id',
      },
    },
  });
});

export default router;
