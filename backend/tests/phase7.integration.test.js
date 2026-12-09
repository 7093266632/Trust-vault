import crypto from 'crypto';
import fs from 'fs';
import mongoose from 'mongoose';
import path from 'path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const TEST_DB_NAME = `trustvault_phase7_e2e_${Date.now()}`;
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
const User = (await import('../models/User.js')).default;

const PDF_BYTES = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n');
const EXE_BYTES = Buffer.from('MZ\x90\x00\x03\x00\x00\x00');

async function createAccount(app, { name, email, password }) {
  const agent = request.agent(app);
  const csrfRes = await agent.get('/api/auth/csrf-token');
  expect(csrfRes.status).toBe(200);
  const preSid = csrfRes.headers['set-cookie']?.[0];

  const regRes = await agent
    .post('/api/auth/register')
    .set('X-CSRF-Token', csrfRes.body.csrfToken)
    .send({ name, email, password, confirmPassword: password });
  expect(regRes.status).toBe(201);
  expect(regRes.body.user.password).toBeUndefined();

  const postSid = regRes.headers['set-cookie']?.[0];
  expect(postSid).not.toBe(preSid); // Session fixation protection

  return {
    agent,
    csrfToken: regRes.body.csrfToken,
    user: regRes.body.user,
  };
}

describe('TrustVault Phase 7 – Complete End-to-End Integration & Security', () => {
  let app;
  let ownerA;
  let recipientB;
  let outsiderC;
  let ownerDocId;
  let shareId;
  const storedFiles = [];

  beforeAll(async () => {
    const ok = await connectDatabase();
    if (!ok) {
      throw new Error(`Test DB unavailable (${BASE_TEST_URI})`);
    }
    app = createApp();

    ownerA = await createAccount(app, {
      name: 'Owner A',
      email: 'e2e.owner@trustvault.test',
      password: 'Password123',
    });
    recipientB = await createAccount(app, {
      name: 'Recipient B',
      email: 'e2e.recipient@trustvault.test',
      password: 'Password123',
    });
    outsiderC = await createAccount(app, {
      name: 'Outsider C',
      email: 'e2e.outsider@trustvault.test',
      password: 'Password123',
    });
  }, 30000);

  afterAll(async () => {
    for (const p of storedFiles) {
      await fs.promises.unlink(p).catch(() => {});
    }
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase().catch(() => {});
      await mongoose.disconnect().catch(() => {});
    }
  });

  it('Auth & File Validation: rejects unauthenticated access, invalid login, and executable uploads', async () => {
    const unauth = await request(app).get('/api/documents/my-documents');
    expect(unauth.status).toBe(401);

    const csrfRes = await request(app).get('/api/auth/csrf-token');
    const cookie = csrfRes.headers['set-cookie'];
    const badLogin = await request(app)
      .post('/api/auth/login')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfRes.body.csrfToken)
      .send({ email: 'e2e.owner@trustvault.test', password: 'WrongPassword1' });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.message).toBe('Invalid email or password.');

    // Reject executable disguised or direct .exe
    const exeUpload = await ownerA.agent
      .post('/api/documents/upload')
      .set('X-CSRF-Token', ownerA.csrfToken)
      .attach('file', EXE_BYTES, {
        filename: 'malware.exe',
        contentType: 'application/x-msdownload',
      });
    expect(exeUpload.status).toBe(400);
  });

  it('Journey A, B & C: full lifecycle from upload -> dashboard -> share -> view/download -> revoke -> audit -> logout', async () => {
    // 1. Owner A uploads PDF
    const up = await ownerA.agent
      .post('/api/documents/upload')
      .set('X-CSRF-Token', ownerA.csrfToken)
      .attach('file', PDF_BYTES, {
        filename: 'e2e-policy.pdf',
        contentType: 'application/pdf',
      });
    expect(up.status).toBe(201);
    expect(up.body.document.isPrivate).toBe(true);
    expect(up.body.document.storagePath).toBeUndefined();
    expect(up.body.document.storedName).toBeUndefined();
    ownerDocId = up.body.document._id;

    const dbDoc = await Document.findById(ownerDocId).select('+storedName');
    storedFiles.push(path.join(PRIVATE_STORAGE_ROOT, dbDoc.storedName));

    // 2. Owner A checks dashboard summary & my-documents
    const summary = await ownerA.agent.get('/api/documents/summary');
    expect(summary.status).toBe(200);
    expect(summary.body.summary.totalDocuments).toBe(1);
    expect(summary.body.summary.privateDocuments).toBe(1);

    // 3. Owner A shares with Recipient B (view)
    const shareRes = await ownerA.agent
      .post('/api/shares')
      .set('X-CSRF-Token', ownerA.csrfToken)
      .send({
        documentId: ownerDocId,
        recipientEmail: 'e2e.recipient@trustvault.test',
        permission: 'view',
      });
    expect(shareRes.status).toBe(201);
    shareId = shareRes.body.share._id;

    // 4. Journey B: Recipient B sees Shared With Me, views, cannot download yet
    const received = await recipientB.agent.get('/api/shares/received');
    expect(received.status).toBe(200);
    expect(received.body.shares.length).toBe(1);

    const viewB = await recipientB.agent.get(`/api/documents/${ownerDocId}/view`);
    expect(viewB.status).toBe(200);
    expect(viewB.text).toContain('%PDF-1.4');

    const dlBlocked = await recipientB.agent.get(
      `/api/documents/${ownerDocId}/download`
    );
    expect(dlBlocked.status).toBe(403);

    // 5. Owner A upgrades to download -> Recipient B downloads
    const patchRes = await ownerA.agent
      .patch(`/api/shares/${shareId}`)
      .set('X-CSRF-Token', ownerA.csrfToken)
      .send({ permission: 'download' });
    expect(patchRes.status).toBe(200);

    const dlAllowed = await recipientB.agent.get(
      `/api/documents/${ownerDocId}/download`
    );
    expect(dlAllowed.status).toBe(200);
    expect(dlAllowed.text).toContain('%PDF-1.4');

    // 6. Owner A revokes Recipient B -> Recipient B immediately denied
    const revokeRes = await ownerA.agent
      .delete(`/api/shares/${shareId}`)
      .set('X-CSRF-Token', ownerA.csrfToken);
    expect(revokeRes.status).toBe(200);

    const viewAfterRevoke = await recipientB.agent.get(
      `/api/documents/${ownerDocId}/view`
    );
    expect(viewAfterRevoke.status).toBe(403);

    // 7. Journey C: Outsider C denied everywhere
    const cView = await outsiderC.agent.get(`/api/documents/${ownerDocId}/view`);
    expect(cView.status).toBe(403);
    const cAudit = await outsiderC.agent.get(
      `/api/documents/${ownerDocId}/audit-history`
    );
    expect(cAudit.status).toBe(403);

    // 8. Owner A verifies audit trail integrity
    const verify = await ownerA.agent.get('/api/audit-logs/verify');
    expect(verify.status).toBe(200);
    expect(verify.body.verification.verified).toBe(true);

    // 9. Inactive account rejection
    await User.updateOne(
      { _id: outsiderC.user.id },
      { $set: { isActive: false } }
    );
    const inactiveMe = await outsiderC.agent.get('/api/auth/me');
    expect(inactiveMe.status).toBe(401);

    // 10. Owner A logs out -> /api/auth/me returns 401
    const logoutRes = await ownerA.agent
      .post('/api/auth/logout')
      .set('X-CSRF-Token', ownerA.csrfToken);
    expect(logoutRes.status).toBe(200);

    const afterLogout = await ownerA.agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });
});
