import {
  getAuditLogById,
  getAuditLogs,
  verifyAuditChain,
} from '../services/auditService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, action, actor, documentId, startDate, endDate } =
    req.query;

  const result = await getAuditLogs({
    requester: req.user,
    page,
    limit,
    action,
    actor,
    documentId,
    startDate,
    endDate,
  });

  res.status(200).json({
    success: true,
    ...result,
  });
});

export const getSingleAuditLog = asyncHandler(async (req, res) => {
  const log = await getAuditLogById({
    id: req.params.id,
    requester: req.user,
  });

  res.status(200).json({
    success: true,
    log,
  });
});

export const verifyAuditTrail = asyncHandler(async (_req, res) => {
  const verification = await verifyAuditChain();

  res.status(200).json({
    success: true,
    verification,
  });
});
