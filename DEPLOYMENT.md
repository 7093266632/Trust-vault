# TrustVault – Production Deployment Guide

This guide covers deploying the **TrustVault** backend (Express + MongoDB Atlas + `connect-mongo` sessions + private file storage) and frontend (React + Vite) to production.

---

## 1. MongoDB Atlas Production Setup

1. Create a dedicated production database name in your Atlas connection string (for example, `/trustvault` instead of `/test`):
   ```text
   mongodb+srv://<db_user>:<encoded_password>@<cluster>.mongodb.net/trustvault?retryWrites=true&w=majority
   ```
2. Under **Security → Database Access**, grant the user `readWrite` permissions on the `trustvault` database (least privilege).
3. Under **Security → Network Access**, allow your backend hosting provider's outbound IPs (or `0.0.0.0/0` only if your host uses dynamic outbound IPs).

---

## 2. Backend Deployment (Render / Railway / VPS)

- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`

### Required Backend Environment Variables

```env
NODE_ENV=production
PORT=5000
MONGO_URI=mongodb+srv://<db_user>:<encoded_password>@<cluster>.mongodb.net/trustvault?retryWrites=true&w=majority
CLIENT_URL=https://your-frontend-domain.vercel.app
SESSION_SECRET=<at-least-64-random-hex-characters>
COOKIE_SAME_SITE=none
STORAGE_DRIVER=local
PRIVATE_STORAGE_DIR=/var/data/trustvault/private
```

### Important Production Notes

1. **HTTPS & Cross-Origin Cookies:**
   - When the frontend (`https://your-app.vercel.app`) and backend (`https://api.your-app.onrender.com`) are on different domains, keep `COOKIE_SAME_SITE=none` and ensure HTTPS is enabled. `backend/server.js` enables `trust proxy` and `secure: true` cookies automatically when `NODE_ENV=production`.
   - If both frontend and backend share the exact same domain (e.g. behind Nginx reverse proxy), set `COOKIE_SAME_SITE=lax`.
   - `CLIENT_URL` supports comma-separated origins (e.g. `https://app.example.com,https://www.example.com`).
2. **Persistent Storage for Uploaded Files:**
   - Ephemeral container filesystems wipe local files on redeploy. Mount a **Persistent Disk** (e.g. `/var/data/trustvault/private`) and set `PRIVATE_STORAGE_DIR=/var/data/trustvault/private` so uploaded documents survive deployments.
3. **Strong `SESSION_SECRET`:**
   - Generate one locally with:
     ```bash
     node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
     ```
4. **Fail-Fast Guards:**
   - In `NODE_ENV=production`, `backend/server.js` refuses to start if MongoDB Atlas is not connected or if `SESSION_SECRET` is weak/missing.

---

## 3. Frontend Deployment (Vercel / Netlify)

- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** Already configured via [frontend/vercel.json](frontend/vercel.json) and [frontend/public/_redirects](frontend/public/_redirects).

### Required Frontend Environment Variable

```env
VITE_API_BASE_URL=https://your-backend-domain.com/api
```

*(Never put MongoDB credentials or `SESSION_SECRET` in frontend environment variables.)*

---

## 4. Pre-Deploy Local Verification

Run these commands in your local terminals before pushing:

```bash
# 1. Backend: install multer & verify startup
cd backend
npm install
npm start

# 2. Frontend: verify production build
cd frontend
npm install
npm run build
```

---

## 5. Post-Deploy Verification Checklist

1. `GET https://your-backend-domain.com/api/health` returns `200 OK` with `"database": { "status": "connected" }`.
2. Register a user at `/signup` → redirects to `/dashboard` and persists session across browser refresh.
3. Upload a PDF at `/upload` → appears in `/documents` and downloads cleanly via `GET /api/documents/:id/download`.
4. Confirm direct URL refresh on `/dashboard`, `/documents`, and `/reset-password` works without `404`.
5. Confirm `POST /api/auth/logout` clears `trustvault.sid` and subsequent `/api/auth/me` requests return `401`.
