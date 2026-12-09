import crypto from 'crypto';
import fs from 'fs';
import mongoose from 'mongoose';
import path from 'path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const TEST_DB_NAME = `trustvault_phase5_test_${Date.now()}`;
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
const Document = (await import('../models/Document.js')).default;

const PDF_PAYLOAD = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n');

async function registerAndGetCsrf(app, { name, email, password }) {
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

describe('TrustVault Phase 5 – Immediate Revocation & Security Enforcement', () => {
  let app;
  let userA;
  let userB;
  let userC;
  let docViewOnlyId;
  let docDownloadId;
  let shareViewId;
  let shareDownloadId;
  const createdStoredFiles = [];

  beforeAll(async () => {
    const connected = await connectDatabase();
    if (!connected) {
      throw new Error(
        `Unable to connect to test database (${BASE_TEST_URI}). Start MongoDB or set TEST_MONGO_URI.`
      );
    }

    app = createApp();

    userA = await registerAndGetCsrf(app, {
      name: 'User A Owner',
      email: 'user.a@trustvault.test',
      password: 'Password123',
    });
    userB = await registerAndGetCsrf(app, {
      name: 'User B Recipient',
      email: 'user.b@trustvault.test',
      password: 'Password123',
    });
    userC = await registerAndGetCsrf(app, {
      name: 'User C Unauthorized',
      email: 'user.c@trustvault.test',
      password: 'Password123',
    });

    // User A uploads Document 1 (for View-only & Revocation tests)
    const up1 = await userA.agent
      .post('/api/documents/upload')
      .set('X-CSRF-Token', userA.csrfToken)
      .attach('file', PDF_PAYLOAD, {
        filename: 'confidential-view.pdf',
        contentType: 'application/pdf',
      });
    expect(up1.status).toBe(201);
    docViewOnlyId = up1.body.document._id;

    // User A uploads Document 2 (for Download & Deletion tests)
    const up2 = await userA.agent
      .post('/api/documents/upload')
      .set('X-CSRF-Token', userA.csrfToken)
      .attach('file', PDF_PAYLOAD, {
        filename: 'confidential-download.pdf',
        contentType: 'application/pdf',
      });
    expect(up2.status).toBe(201);
    docDownloadId = up2.body.document._id;

    const docsInDb = await Document.find({
      _id: { $in: [docViewOnlyId, docDownloadId] },
    }).select('+storedName');
    for (const d of docsInDb) {
      createdStoredFiles.push(path.join(PRIVATE_STORAGE_ROOT, d.storedName));
    }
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

  it('TEST 1 & TEST 8: User A shares with View permission; User B can view but cannot download', async () => {
    const shareRes = await userA.agent
      .post('/api/shares')
      .set('X-CSRF-Token', userA.csrfToken)
      .send({
        documentId: docViewOnlyId,
        recipientEmail: 'user.b@trustvault.test',
        permission: 'view',
      });
    expect(shareRes.status).toBe(201);
    shareViewId = shareRes.body.share._id;

    const viewRes = await userB.agent.get(`/api/documents/${docViewOnlyId}/view`);
    expect(viewRes.status).toBe(200);
    expect(viewRes.headers['x-content-type-options']).toBe('nosniff');
    expect(viewRes.headers['content-disposition']).toContain('inline');
    expect(viewRes.text).toContain('%PDF-1.4');

    const dlRes = await userB.agent.get(`/api/documents/${docViewOnlyId}/download`);
    expect(dlRes.status).toBe(403);
    expect(dlRes.text).not.toContain('%PDF-1.4');
  });

  it('TEST 7: Unauthorized User C cannot view or download', async () => {
    const viewC = await userC.agent.get(`/api/documents/${docViewOnlyId}/view`);
    expect(viewC.status).toBe(403);
    expect(viewC.text).not.toContain('%PDF-1.4');

    const dlC = await userC.agent.get(`/api/documents/${docViewOnlyId}/download`);
    expect(dlC.status).toBe(403);
    expect(dlC.text).not.toContain('%PDF-1.4');
  });

  it('TEST 10 & TEST 11: Recipient User B cannot re-share, change permissions, or revoke access', async () => {
    const reshareRes = await userB.agent
      .post('/api/shares')
      .set('X-CSRF-Token', userB.csrfToken)
      .send({
        documentId: docViewOnlyId,
        recipientEmail: 'user.c@trustvault.test',
        permission: 'view',
      });
    expect(reshareRes.status).toBe(403);

    const patchRes = await userB.agent
      .patch(`/api/shares/${shareViewId}`)
      .set('X-CSRF-Token', userB.csrfToken)
      .send({ permission: 'download' });
    expect(patchRes.status).toBe(403);

    const revokeRes = await userB.agent
      .delete(`/api/shares/${shareViewId}`)
      .set('X-CSRF-Token', userB.csrfToken);
    expect(revokeRes.status).toBe(403);
  });

  it('TEST 2, 3, 4, 5, 6: Owner revokes access; old doc ID, view, download, and share ID all fail', async () => {
    const revokeRes = await userA.agent
      .delete(`/api/shares/${shareViewId}`)
      .set('X-CSRF-Token', userA.csrfToken);
    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.share.status).toBe('revoked');
    expect(revokeRes.body.share.revokedAt).toBeTruthy();

    const oldView = await userB.agent.get(`/api/documents/${docViewOnlyId}/view`);
    expect(oldView.status).toBe(403);
    expect(oldView.text).not.toContain('%PDF-1.4');

    const oldDownload = await userB.agent.get(`/api/documents/${docViewOnlyId}/download`);
    expect(oldDownload.status).toBe(403);
    expect(oldDownload.text).not.toContain('%PDF-1.4');

    const oldMeta = await userB.agent.get(`/api/documents/${docViewOnlyId}`);
    expect(oldMeta.status).toBe(404);

    const oldSharePatch = await userB.agent
      .patch(`/api/shares/${shareViewId}`)
      .set('X-CSRF-Token', userB.csrfToken)
      .send({ permission: 'download' });
    expect(oldSharePatch.status).toBe(403);

    const receivedList = await userB.agent.get('/api/shares/received');
    expect(receivedList.status).toBe(200);
    expect(
      receivedList.body.shares.some((s) => s._id === shareViewId)
    ).toBe(false);
  });

  it('TEST 13: Revocation persists across a new Express app instance (simulated restart)', async () => {
    const restartedApp = createApp();
    const csrfRes = await request(restartedApp).get('/api/auth/csrf-token');
    const loginAgent = request.agent(restartedApp);
    const loginCsrfRes = await loginAgent.get('/api/auth/csrf-token');
    expect(csrfRes.status).toBe(200);

    const loginRes = await loginAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', loginCsrfRes.body.csrfToken)
      .send({
        email: 'user.b@trustvault.test',
        password: 'Password123',
      });
    expect(loginRes.status).toBe(200);

    const viewAfterRestart = await loginAgent.get(
      `/api/documents/${docViewOnlyId}/view`
    );
    expect(viewAfterRestart.status).toBe(403);
    expect(viewAfterRestart.text).not.toContain('%PDF-1.4');
  });

  it('TEST 9 & TEST 15: Download permission works, and deleted document denies all access', async () => {
    const shareRes = await userA.agent
      .post('/api/shares')
      .set('X-CSRF-Token', userA.csrfToken)
      .send({
        documentId: docDownloadId,
        recipientEmail: 'user.b@trustvault.test',
        permission: 'download',
      });
    expect(shareRes.status).toBe(201);
    shareDownloadId = shareRes.body.share._id;

    const dlRes = await userB.agent.get(`/api/documents/${docDownloadId}/download`);
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers['content-disposition']).toContain('attachment');
    expect(dlRes.text).toContain('%PDF-1.4');

    const delRes = await userA.agent
      .delete(`/api/documents/${docDownloadId}`)
      .set('X-CSRF-Token', userA.csrfToken);
    expect(delRes.status).toBe(200);

    const viewDeleted = await userB.agent.get(`/api/documents/${docDownloadId}/view`);
    expect(viewDeleted.status).toBe(404);
    expect(viewDeleted.text).not.toContain('%PDF-1.4');

    const dlDeleted = await userB.agent.get(`/api/documents/${docDownloadId}/download`);
    expect(dlDeleted.status).toBe(404);
    expect(dlDeleted.text).not.toContain('%PDF-1.4');
  });

  it('TEST 12 & TEST 14: Unauthenticated requests return 401 and private storage is not served publicly', async () => {
    const unauthView = await request(app).get(`/api/documents/${docViewOnlyId}/view`);
    expect(unauthView.status).toBe(401);

    const unauthDownload = await request(app).get(
      `/api/documents/${docViewOnlyId}/download`
    );
    expect(unauthDownload.status).toBe(401);

    const docRecord = await Document.findById(docViewOnlyId).select('+storedName');
    const directPublic = await request(app).get(
      `/uploads/private/${docRecord.storedName}`
    );
    expect(directPublic.status).toBe(404);
  });
});
