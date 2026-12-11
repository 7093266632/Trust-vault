# TrustVault – Secure Document Sharing Platform

TrustVault is a security-first MERN document sharing platform built with **React (Vite)**, **Tailwind CSS**, **Express.js**, and **MongoDB Atlas (Mongoose)**. Every uploaded file is private by default, stored outside the web root, governed by server-side `view` / `download` permissions with immediate revocation, and tracked in a SHA-256 hash-chained audit trail.

---

## 1. Main Features

- **Authentication & Server-Side Sessions:** Registration, login, logout, forgot/reset password, `bcryptjs` hashing, `express-session` + `connect-mongo` MongoDB session storage, session regeneration, CSRF protection, and login/reset rate limiting.
- **Private Document Vault:** Multipart upload (10 MB cap, extension + MIME + magic-byte signature validation), cryptographic stored filenames in `backend/uploads/private/`, pagination, search, type filtering, and safe deletion with reconciliation.
- **Controlled Sharing & Immediate Revocation:** Share documents with registered users (`view` or `download`), update permissions (`PATCH`), and atomically revoke access (`DELETE`) with real-time MongoDB authorization and mid-transfer stream guards.
- **Tamper-Evident Audit Trail:** Append-only `AuditLog` with monotonic `sequenceNumber`, canonical JSON serialization, SHA-256 hash chaining (`previousHash` → `currentHash`), integrity verification endpoint, and per-document audit history.

---

## 2. Technology Stack

- **Frontend:** React 18 (Vite), Tailwind CSS, React Router DOM, Axios, Lucide React
- **Backend:** Node.js, Express.js, Mongoose, Multer, `bcryptjs`, `express-session`, `connect-mongo`, `express-validator`, `helmet`, `express-rate-limit`
- **Database:** MongoDB Atlas
- **Testing:** Vitest, Supertest

---

## 3. Architecture Diagram

```mermaid
flowchart LR
  Client["React SPA (Vite + Tailwind)"] -->|"HTTPS + HttpOnly Cookie + X-CSRF-Token"| API["Express API (Helmet + CORS + RateLimit)"]
  API -->|"express-session / connect-mongo"| Sessions[("MongoDB: sessions")]
  API -->|"Mongoose ODM"| Users[("MongoDB: users")]
  API -->|"Mongoose ODM"| Docs[("MongoDB: documents")]
  API -->|"Mongoose ODM"| Shares[("MongoDB: shares")]
  API -->|"SHA-256 Hash Chain"| Audit[("MongoDB: auditlogs")]
  API -->|"Authorized Stream Only"| Storage["Private Storage (backend/uploads/private)"]
```

---

## 4. Frontend & Backend Architecture

- **Frontend (`frontend/src/`):**
  - `services/api.js` — Centralized Axios client (`withCredentials: true`, in-memory `X-CSRF-Token` management, `FormData` multipart support).
  - `context/VaultContext.jsx` — Server-verified session state (`GET /api/auth/me`) and live API/DB health diagnostics.
  - `routes/ProtectedRoute.jsx` & `routes/AppRoutes.jsx` — Public routes (`/`, `/signup`, `/login`, `/forgot-password`, `/reset-password`) and session-protected workspace routes (`/dashboard`, `/documents`, `/shared-with-me`, `/upload`, `/share`, `/audit-logs`, `/settings`).
  - `components/DocumentViewerModal.jsx` — Authenticated `blob:` inline previewer for `PDF`, `TXT`, `PNG`, `JPG`, `JPEG`.
- **Backend (`backend/`):**
  - `app.js` & `server.js` — Express factory (`createApp`) and graceful startup/shutdown (`bootstrap`).
  - `middleware/` — `authMiddleware.js` (`requireAuth`, `requireRole`, `requireOwnerOrAdmin`), `csrfMiddleware.js`, `rateLimitMiddleware.js`, `uploadMiddleware.js`, `validationMiddleware.js`, `errorHandler.js`.
  - `services/` — `authService.js`, `fileStorageService.js`, `auditService.js`, `healthService.js`.
  - `controllers/` & `routes/` — Modular handlers for health, auth, documents, shares, and audit logs.

---

## 5. MongoDB Models

- **`User` (`users`):** `name`, `email` (unique), `password` (`select: false`), `role` (`user` | `admin`), `isActive`, `resetPasswordTokenHash` (`select: false`), `resetPasswordExpires` (`select: false`), timestamps.
- **`Document` (`documents`):** `owner`, `originalName`, `storedName` (`select: false`), `mimeType`, `extension`, `size`, `storagePath` (`select: false`), `storageDriver`, `status` (`active` | `deleted`), `isPrivate` (default `true`), `deletedAt`, `pendingStorageCleanup`, timestamps.
- **`Share` (`shares`):** `document`, `owner`, `recipient`, `permission` (`view` | `download`), `status` (`active` | `revoked`), `revokedAt`, timestamps, partial unique index on `{ document, recipient }` for `status: 'active'`.
- **`AuditLog` (`auditlogs`):** `sequenceNumber` (unique), `actorUserId`, `actorEmail`, `action`, `documentId`, `targetUserId`, `timestamp`, `ipAddress`, `userAgent`, `metadata`, `previousHash`, `currentHash`, append-only Mongoose hooks.

---

## 6. Security Flows

- **Authentication & Session Flow:** `GET /api/auth/csrf-token` initializes a session-bound CSRF token. Registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) hash/verify passwords via `bcryptjs`, regenerate the session ID (`req.session.regenerate`) to block session fixation, and set an `httpOnly` cookie (`trustvault.sid`). Logout destroys the MongoDB session and clears the cookie. Password reset invalidates all existing sessions for that user.
- **Private Document Storage:** Uploaded files are written outside `frontend/public` into `backend/uploads/private/` (or `UPLOAD_DIR`) with 48-char random hex filenames. `uploads/` is never served statically.
- **Sharing & Immediate Revocation:** Every `/view` and `/download` request runs `authorizeDocumentAccess()` against live MongoDB `Document` and `Share` records. `view` permission blocks `/download` with `403`. `DELETE /api/shares/:shareId` atomically sets `status: 'revoked'` and `revokedAt` before responding; `createAuthorizationGuardStream` re-checks authorization during non-owner transfers.
- **Audit Logging & Hash Verification:** `logAuditEvent()` serializes writes, sanitizes metadata, links `previousHash`, and computes SHA-256 `currentHash` over canonical JSON. `GET /api/audit-logs/verify` validates sequence continuity, hash links, and recalculated digests.

---

## 7. API Endpoint Documentation

| Area | Endpoint | Auth | Description |
|------|----------|------|-------------|
| Health | `GET /api/health` | Public | Server & MongoDB connection status |
| Auth | `GET /api/auth/csrf-token` | Public | Issues session-bound CSRF token |
| Auth | `POST /api/auth/register` | CSRF | Register user (`role: 'user'`) |
| Auth | `POST /api/auth/login` | CSRF + RateLimit | Authenticate & regenerate session |
| Auth | `POST /api/auth/logout` | CSRF | Destroy session & clear cookie |
| Auth | `GET /api/auth/me` | `requireAuth` | Return active safe user profile |
| Auth | `POST /api/auth/forgot-password` | CSRF + RateLimit | Generate hashed single-use reset token |
| Auth | `POST /api/auth/reset-password` | CSRF + RateLimit | Reset password & invalidate sessions |
| Docs | `POST /api/documents/upload` | `requireAuth` + CSRF | Upload & validate single private file |
| Docs | `GET /api/documents/my-documents` | `requireAuth` | Paginated/filtered owned documents |
| Docs | `GET /api/documents/summary` | `requireAuth` | Dashboard counts & recent uploads |
| Docs | `GET /api/documents/:id` | `requireAuth` | Owner-only document metadata |
| Docs | `GET /api/documents/:id/view` | `requireAuth` | Authorized inline preview (`PDF/IMG/TXT`) |
| Docs | `GET /api/documents/:id/download` | `requireAuth` | Authorized attachment download |
| Docs | `DELETE /api/documents/:id` | `requireAuth` + CSRF | Owner-only soft delete + file unlink |
| Docs | `GET /api/documents/:id/audit-history` | `requireAuth` | Owner/admin document audit trail |
| Shares | `POST /api/shares` | `requireAuth` + CSRF | Owner creates `view`/`download` share |
| Shares | `GET /api/shares/received` | `requireAuth` | Active shares received by user |
| Shares | `GET /api/shares/sent` | `requireAuth` | Shares created by owner |
| Shares | `PATCH /api/shares/:shareId` | `requireAuth` + CSRF | Owner updates `view` ↔ `download` |
| Shares | `DELETE /api/shares/:shareId` | `requireAuth` + CSRF | Owner atomically revokes access |
| Audit | `GET /api/audit-logs` | `requireAuth` | Owner-scoped / admin-all audit logs |
| Audit | `GET /api/audit-logs/verify` | `requireAuth` | Verify SHA-256 hash chain |
| Audit | `GET /api/audit-logs/:id` | `requireAuth` | Inspect single authorized audit entry |

---

## 8. Environment Variables

Configure `backend/.env` from [backend/.env.example](backend/.env.example):

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
SESSION_SECRET=your_long_random_secret
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
UPLOAD_DIR=./uploads/private
PASSWORD_RESET_SECRET=your_optional_password_reset_secret
COOKIE_SAME_SITE=lax
STORAGE_DRIVER=local
```

Configure `frontend/.env` for production builds from [frontend/.env.example](frontend/.env.example):

```env
VITE_API_BASE_URL=https://your-backend-domain.com/api
```

---

## 9. Installation, Local Development, Tests & Production Deployment

### Local Development
```powershell
# Terminal 1 – Backend
cd backend
npm install
npm run dev

# Terminal 2 – Frontend
cd frontend
npm install
npm run dev
```

### Automated Tests (Isolated Test DB)
```powershell
cd backend
npm test
```
*(Uses a dedicated local/isolated test database via `TEST_MONGO_URI` or `127.0.0.1:27017`—never run against production Atlas.)*

### Production Build & Deployment
See [DEPLOYMENT.md](DEPLOYMENT.md) for full Render/Railway/Vercel/Netlify setup, persistent disk mounting for `UPLOAD_DIR`, and HTTPS cross-origin cookie configuration.

### Security Threat Model & AI Prompt Log
- [THREATS.md](THREATS.md) — Threat model, trust boundaries, G1/G2/G4/G5 controls, and test-to-threat verification mapping.
- [PROMPTS.md](PROMPTS.md) — Honest AI usage & manual verification log plus all 7 phase prompts.

---

## 10. Security Limitations

- **Already-Delivered Bytes:** HTTP cannot recall file bytes already transferred to a client before revocation occurs; `createAuthorizationGuardStream` aborts remaining unsent chunks during active transfers and blocks all subsequent requests.
- **Database Administrator Threat Model:** Hash chaining detects localized tampering, deletions, or sequence gaps, but cannot alone prevent a privileged MongoDB administrator from rewriting the entire chain from the genesis record. Use a restricted MongoDB role (`insert` + `find` only on `auditlogs`) and external hash anchoring for higher assurance.
- **Ephemeral Hosting Filesystems:** Local uploads in `backend/uploads/private/` require a mounted persistent volume (`UPLOAD_DIR`) or an external private object-storage driver in production.
