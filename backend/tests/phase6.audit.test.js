import crypto from 'crypto';
import fs from 'fs';
import mongoose from 'mongoose';
import path from 'path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const TEST_DB_NAME = `trustvault_phase6_test_${Date.now()}`;
const BASE_TEST_URI =
  process.env.TEST_MONGO_URI || `mongodb://127.0.0.1:27017/${TEST_DB_NAME}`;

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = BASE_TEST_URI;
process.env.SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.randomBytes(48).toString('hex');
process.env.LOGIN_RATE_LIMIT_MAX = '100';

const { connectDatabase } = await import('../config/db.js');
const { createApp } = await import('../app.js');
const { PRIVATE_STORAGE_ROOT } = await import('../services/fileStorageService.js');
const AuditLog = (await import('../models/AuditLog.js')).default;
const Document = (await import('../models/Document.js')).default;

const PDF_PAYLOAD = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n');

async function registerUser(app, { name, email, password }) {
  const agent = request.agent(app);
  const csrfRes = await agent.get('/api/auth/csrf-token');
  expect(csrfRes.status).toBe(200);
  let csrfToken = csrfRes.body.csrfToken;

  const regRes = await agent
    .post('/api/auth/register')
    .set('X-CSRF-Token', csrfToken)
    .send({
      name,
      email,
      password,
      confirmPassword: password,
    });

  expect(regRes.status).toBe(201);
  csrfToken = regRes.body.csrfToken || csrfToken;
  return { agent, csrfToken, user: regRes.body.user };
}

describe('TrustVault Phase 6 – Tamper-Evident Audit Trail', () => {
  let app;
  let userA;
  let userB;
  let userC;
  let docId;
  let shareId;
  const createdStoredFiles = [];

  beforeAll(async () => {
    const connected = await connectDatabase();
    if (!connected) {
      throw new Error(
        `Unable to connect to test database (${BASE_TEST_URI}).`
      );
    }

    app = createApp();

    userA = await registerUser(app, {
      name: 'User A Owner',
      email: 'audit.a@trustvault.test',
      password: 'Password123',
    });
    userB = await registerUser(app, {
      name: 'User B Recipient',
      email: 'audit.b@trustvault.test',
      password: 'Password123',
    });
    userC = await registerUser(app, {
      name: 'User C Unauthorized',
      email: 'audit.c@trustvault.test',
      password: 'Password123',
    });
  }, 30000);

  afterAll(async () => {
    for (const filePath of createdStoredFiles) {
      await fs.promises.unlink(filePath).catch(() => {});
    }
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase().catch(() => {});
      await mongoose.disconnect().catch(() => {});
    }
  });

  it('Scenarios 1–9: Records upload, share, view, permission change, download, revoke, denied access, and logout', async () => {
    // 1. Upload
    const upRes = await userA.agent
      .post('/api/documents/upload')
      .set('X-CSRF-Token', userA.csrfToken)
      .attach('file', PDF_PAYLOAD, {
        filename: 'audit-target.pdf',
        contentType: 'application/pdf',
      });
    expect(upRes.status).toBe(201);
    docId = upRes.body.document._id;

    const docInDb = await Document.findById(docId).select('+storedName');
    createdStoredFiles.push(path.join(PRIVATE_STORAGE_ROOT, docInDb.storedName));

    // 2. Share with view
    const shareRes = await userA.agent
      .post('/api/shares')
      .set('X-CSRF-Token', userA.csrfToken)
      .send({
        documentId: docId,
        recipientEmail: 'audit.b@trustvault.test',
        permission: 'view',
      });
    expect(shareRes.status).toBe(201);
    shareId = shareRes.body.share._id;

    // 3. User B views
    const viewRes = await userB.agent.get(`/api/documents/${docId}/view`);
    expect(viewRes.status).toBe(200);

    // 5. User A changes permission to download
    const permRes = await userA.agent
      .patch(`/api/shares/${shareId}`)
      .set('X-CSRF-Token', userA.csrfToken)
      .send({ permission: 'download' });
    expect(permRes.status).toBe(200);

    // 4. User B downloads
    const dlRes = await userB.agent.get(`/api/documents/${docId}/download`);
    expect(dlRes.status).toBe(200);

    // 6. User A revokes access
    const revokeRes = await userA.agent
      .delete(`/api/shares/${shareId}`)
      .set('X-CSRF-Token', userA.csrfToken);
    expect(revokeRes.status).toBe(200);

    // 7. User B denied after revocation
    const deniedB = await userB.agent.get(`/api/documents/${docId}/view`);
    expect(deniedB.status).toBe(403);

    // 8. User C denied unauthorized access
    const deniedC = await userC.agent.get(`/api/documents/${docId}/download`);
    expect(deniedC.status).toBe(403);

    // 9. User A logs out
    const logoutRes = await userA.agent
      .post('/api/auth/logout')
      .set('X-CSRF-Token', userA.csrfToken);
    expect(logoutRes.status).toBe(200);

    // Re-login User A for dashboard inspection
    const csrfRes = await userA.agent.get('/api/auth/csrf-token');
    userA.csrfToken = csrfRes.body.csrfToken;
    const loginRes = await userA.agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', userA.csrfToken)
      .send({
        email: 'audit.a@trustvault.test',
        password: 'Password123',
      });
    expect(loginRes.status).toBe(200);
    userA.csrfToken = loginRes.body.csrfToken;

    const historyRes = await userA.agent.get(
      `/api/documents/${docId}/audit-history`
    );
    expect(historyRes.status).toBe(200);
    const actions = historyRes.body.logs.map((l) => l.action);
    expect(actions).toContain('DOCUMENT_UPLOADED');
    expect(actions).toContain('DOCUMENT_SHARED');
    expect(actions).toContain('DOCUMENT_VIEWED');
    expect(actions).toContain('PERMISSION_CHANGED');
    expect(actions).toContain('DOCUMENT_DOWNLOADED');
    expect(actions).toContain('SHARE_REVOKED');
    expect(actions).toContain('DOCUMENT_ACCESS_DENIED');

    const logoutLogs = await AuditLog.find({
      actorUserId: userA.user.id,
      action: 'USER_LOGOUT',
    });
    expect(logoutLogs.length).toBeGreaterThanOrEqual(1);
  });

  it('Scenarios 10, 11, 14, 15: Dashboard filtering/pagination, authorization isolation, and append-only enforcement', async () => {
    // 10 & 11: User A queries audit dashboard with filter & pagination
    const page1 = await userA.agent.get(
      '/api/audit-logs?page=1&limit=3&action=DOCUMENT_ACCESS_DENIED'
    );
    expect(page1.status).toBe(200);
    expect(page1.body.logs.length).toBe(2);
    expect(page1.body.pagination.totalItems).toBe(2);

    // 14: Ordinary users B and C cannot read User A's audit records or document history
    const listB = await userB.agent.get('/api/audit-logs');
    expect(listB.status).toBe(200);
    expect(listB.body.logs.length).toBe(0);

    const historyB = await userB.agent.get(
      `/api/documents/${docId}/audit-history`
    );
    expect(historyB.status).toBe(403);

    const historyC = await userC.agent.get(
      `/api/documents/${docId}/audit-history`
    );
    expect(historyC.status).toBe(403);

    // 15: No API can update or delete audit records
    const targetLogId = page1.body.logs[0]._id;
    const patchAttempt = await userA.agent
      .patch(`/api/audit-logs/${targetLogId}`)
      .set('X-CSRF-Token', userA.csrfToken)
      .send({ action: 'USER_LOGIN' });
    expect(patchAttempt.status).toBe(404);

    const deleteAttempt = await userA.agent
      .delete(`/api/audit-logs/${targetLogId}`)
      .set('X-CSRF-Token', userA.csrfToken);
    expect(deleteAttempt.status).toBe(404);

    await expect(
      AuditLog.updateOne({ _id: targetLogId }, { $set: { action: 'USER_LOGIN' } })
    ).rejects.toThrow(/append-only/i);
    await expect(AuditLog.deleteOne({ _id: targetLogId })).rejects.toThrow(
      /append-only/i
    );
  });

  it('Scenarios 12 & 13: Hash-chain verification passes on valid logs and detects tampering', async () => {
    // 12: Unchanged chain verifies cleanly
    const verifyOk = await userA.agent.get('/api/audit-logs/verify');
    expect(verifyOk.status).toBe(200);
    expect(verifyOk.body.verification.verified).toBe(true);
    expect(verifyOk.body.verification.status).toBe('verified');

    // 13: Deliberately tamper with a record directly in MongoDB collection
    const collection = mongoose.connection.db.collection('auditlogs');
    await collection.updateOne(
      { sequenceNumber: 2 },
      { $set: { 'metadata.tampered': true } }
    );

    const verifyTampered = await userA.agent.get('/api/audit-logs/verify');
    expect(verifyTampered.status).toBe(200);
    expect(verifyTampered.body.verification.verified).toBe(false);
    expect(verifyTampered.body.verification.status).toBe('failed');
    expect(verifyTampered.body.verification.issue.sequenceNumber).toBe(2);
    expect(verifyTampered.body.verification.issue.reason).toBe(
      'HASH_DIGEST_MISMATCH'
    );
  });
});
