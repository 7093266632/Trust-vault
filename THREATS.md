# TrustVault – Threat Model & Security Verification (`THREATS.md`)

This document outlines TrustVault's security architecture, trust boundaries, identified threats, implemented controls, residual limitations, and the automated tests in `backend/tests/` that verify each control.

---

## 1. Assets & Trust Boundaries

| Asset | Storage Location | Sensitivity |
| --- | --- | --- |
| User credentials (`password` bcrypt hash, `resetPasswordTokenHash`) | MongoDB `users` collection (`select: false`) | Critical |
| Server-side sessions & CSRF tokens | MongoDB `sessions` collection (`HttpOnly` cookie `trustvault.sid`) | Critical |
| Confidential uploaded documents | Private server storage (`backend/uploads/private/` or `UPLOAD_DIR`, outside web root) | Critical |
| Sharing grants & revocation history | MongoDB `shares` collection (`status: active \| revoked`) | High |
| Tamper-evident audit trail | MongoDB `auditlogs` collection (SHA-256 hash-chained) | High |

**Trust Boundaries:**
- **Untrusted Client Boundary:** React SPA (`frontend/`) and any direct HTTP client (`curl`, Postman). Frontend UI state, hidden buttons, user IDs, and MIME types from the browser are never trusted for authorization.
- **API & Session Boundary:** Express server (`backend/app.js`) with Helmet, strict CORS allowlist, `express-session` + `connect-mongo`, `X-CSRF-Token` verification, and `express-validator`.
- **Storage Boundary:** Private filesystem (`backend/services/fileStorageService.js`) accessed only after server-side database authorization; never mounted via `express.static`.

---

## 2. Hard Security Gates & Threat Matrix

### G1 – Server-Side Authorization (IDOR, Unauthenticated & Cross-User Access)
- **Threats:**
  - Unauthenticated requests to `/api/documents/*`, `/api/shares/*`, or `/api/audit-logs/*`.
  - Insecure Direct Object Reference (IDOR): User C guesses or replays User A's `documentId` or `shareId` on `GET /api/documents/:id`, `/view`, `/download`, or `DELETE /api/documents/:id`.
  - View-only recipient bypassing the hidden UI Download button by calling `GET /api/documents/:id/download` directly.
  - Disabled/inactive user (`isActive: false`) continuing to use an existing session cookie.
- **Controls:**
  - `requireAuth` ([authMiddleware.js](file:///e:/TrustVault/backend/middleware/authMiddleware.js)) verifies `req.session.userId` against MongoDB and rejects missing/inactive accounts with HTTP `401`.
  - Every document read/view/download/delete endpoint queries MongoDB `Document` and `Share` records fresh per request (`authorizeDocumentAccess`), enforcing `owner === req.user._id` or an `active` `Share` matching `(document, recipient)` with the required `permission` (`view` vs `download`).
- **Tests:**
  - [phase5.security.test.js](file:///e:/TrustVault/backend/tests/phase5.security.test.js): Unauthenticated `401`, User C unauthorized `403/404`, and View-only recipient blocked (`403`) on `GET /api/documents/:id/download`.
  - [phase7.integration.test.js](file:///e:/TrustVault/backend/tests/phase7.integration.test.js): Unauthenticated `401`, `recipientB` blocked (`403`) on `/download` while `view`-only, `outsiderC` blocked (`403`) on `/view` and `/audit-history`, and deactivated user rejected (`401`) on `/api/auth/me`.

### G2 – Immediate Access Revocation
- **Threats:**
  - Revoked recipient reuses a previously known `documentId`, `shareId`, `/view` URL, `/download` URL, or cached browser session to continue accessing a document.
  - Stale in-memory permission caches or long-lived signed URLs surviving revocation.
- **Controls:**
  - `DELETE /api/shares/:shareId` atomically sets `status: 'revoked'` and `revokedAt` in MongoDB before returning `200`, preserving historical records without physical deletion.
  - Zero in-memory authorization caching and zero public/signed URLs; every `/view` and `/download` request performs a fresh MongoDB lookup requiring `status: 'active'`.
  - Streaming file delivery checks share status before opening the read stream.
- **Tests:**
  - [phase5.security.test.js](file:///e:/TrustVault/backend/tests/phase5.security.test.js): Revokes `shareViewId` and `shareDownloadId`, then asserts immediate `403` denial when User B replays the old `documentId`, `/view`, `/download`, and `shareId`.
  - [phase7.integration.test.js](file:///e:/TrustVault/backend/tests/phase7.integration.test.js): Verifies `recipientB` receives `403` on `/view` immediately after `DELETE /api/shares/:shareId`.

### G4 – Owner-Only Control
- **Threats:**
  - Recipient (User B) attempts to re-share User A's document with User C, upgrade their own `view` permission to `download` (`PATCH /api/shares/:shareId`), revoke shares, or delete User A's document.
  - Client supplies a forged `owner` ID in request body.
- **Controls:**
  - Ownership is always derived from `req.user._id` (authenticated server-side session) and matched against `document.owner` / `share.owner` in MongoDB.
  - Self-sharing is blocked in both controller logic and `Share` Mongoose `pre('validate')` hook.
- **Tests:**
  - [phase5.security.test.js](file:///e:/TrustVault/backend/tests/phase5.security.test.js): Tests User B attempting to share User A's document, modify their own permission, revoke their own share, and delete User A's document — all rejected.
  - [phase6.audit.test.js](file:///e:/TrustVault/backend/tests/phase6.audit.test.js): Verifies `B` and `C` receive `403` on `GET /api/documents/:id/audit-history`.

### G5 – Tamper-Evident Audit Trail
- **Threats:**
  - Attacker or compromised client modifies, deletes, or forges audit entries via APIs or directly in MongoDB.
  - Ordinary users reading another user's audit history.
- **Controls:**
  - Append-only `AuditLog` model ([AuditLog.js](file:///e:/TrustVault/backend/models/AuditLog.js)) blocks `updateOne`, `updateMany`, `findOneAndUpdate`, `replaceOne`, `deleteOne`, `deleteMany`, and `findOneAndDelete` at the Mongoose layer; no `PATCH`/`PUT`/`DELETE` audit routes exist.
  - [auditService.js](file:///e:/TrustVault/backend/services/auditService.js) serializes concurrent writes, assigns monotonic `sequenceNumber`, computes SHA-256 `currentHash` over canonical JSON (`canonicalSerialize`), and chains `previousHash` from the prior record.
  - `GET /api/audit-logs/verify` recomputes every hash and checks sequence continuity, reporting the first tampered or missing record.
- **Tests:**
  - [phase6.audit.test.js](file:///e:/TrustVault/backend/tests/phase6.audit.test.js): Verifies all audit event types are recorded, `PATCH`/`DELETE` routes return `404`, Mongoose mutations throw `/append-only/i`, intact chain verifies cleanly, and direct MongoDB tampering (`metadata.tampered = true` on `sequenceNumber: 2`) is detected with `HASH_DIGEST_MISMATCH`.
  - [phase7.integration.test.js](file:///e:/TrustVault/backend/tests/phase7.integration.test.js): Runs `GET /api/audit-logs/verify` end-to-end.

### Additional Application Threats
- **Session Fixation & CSRF:** Login and registration call `req.session.regenerate()` and rotate `csrfToken`; state-changing requests (`POST`/`PATCH`/`DELETE`) require a timing-safe `X-CSRF-Token` header ([csrfMiddleware.js](file:///e:/TrustVault/backend/middleware/csrfMiddleware.js)). Tested in `phase7.integration.test.js` (`postSid !== preSid`).
- **Malicious Uploads & Path Traversal:** `uploadMiddleware.js` and `fileStorageService.js` enforce a 10 MB limit, allowlist extensions + MIME types + magic-byte signatures, generate 48-hex-char random `storedName`, and validate paths strictly inside `PRIVATE_STORAGE_ROOT`. Tested in `phase7.integration.test.js` (`malware.exe` rejected with `400`, `storagePath`/`storedName` omitted from API responses).
- **Brute Force & User Enumeration:** `loginRateLimiter` and `forgotPasswordRateLimiter`/`resetPasswordRateLimiter` throttle repeated attempts; login returns a generic `'Invalid email or password.'` regardless of whether the email exists. Tested in `phase7.integration.test.js`.

---

## 3. Residual Risks & Known Limitations

1. **Already-Delivered Bytes:** Once authorized file bytes have been streamed to a recipient's browser/client, revocation cannot recall bytes already received on the client device; revocation guarantees all subsequent requests are denied.
2. **Privileged Database Administrator (DBA):** SHA-256 hash chaining detects post-hoc modification or deletion of individual records, but a DBA with full MongoDB write access could rewrite the entire chain from `sequenceNumber: 1` unless hashes are periodically anchored externally (e.g., KMS-signed external log).
3. **Vercel Serverless `/tmp` Storage:** When deployed to Vercel serverless functions, `PRIVATE_STORAGE_ROOT` falls back to `/tmp/trustvault-uploads`, which is ephemeral across cold starts. Persistent file storage requires a persistent disk (e.g., Render disk) or private object storage (S3/R2).

---

## 4. Running the Security Test Suite

```powershell
cd e:\TrustVault\backend
npm test
```

> Requires a local MongoDB instance on `127.0.0.1:27017` or `TEST_MONGO_URI` pointing to an isolated test database (never run against production data).
