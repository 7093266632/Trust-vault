# TrustVault – AI Prompts & Engineering Log (`PROMPTS.md`)

This document records how AI assistance was used to build **TrustVault – Secure Document Sharing Platform** across Phases 1–7, including manual verification, security fixes made beyond the initial generated code, and the exact 7 phase prompts used.

---

## AI Usage & Manual Verification Summary

- **Iterative 7-Phase Workflow:** The project was built incrementally rather than from a single one-shot prompt: Foundation (Phase 1) → Auth & Sessions (Phase 2) → Private Upload/Storage (Phase 3) → Sharing & Permissions (Phase 4) → Immediate Revocation & Security Hardening (Phase 5) → SHA-256 Hash-Chained Audit Trail (Phase 6) → E2E Integration, Testing & Deployment (Phase 7).
- **What Required Manual Inspection & Fixes:**
  1. **Cross-Origin Deployment (Render + Vercel):** Added `app.set('trust proxy', 1)`, `SameSite=none` + `Secure` cookies in production, and an explicit CORS allowlist in `backend/app.js` for the deployed Render and Vercel origins.
  2. **CSRF + Session Fixation:** Verified `req.session.regenerate()` on login/register and `X-CSRF-Token` rotation in `backend/middleware/csrfMiddleware.js` and `frontend/src/services/api.js`.
  3. **Mongoose 9 Hook Compatibility:** Ensured `Share` and `AuditLog` schema middleware hooks avoid deprecated callback signatures.
  4. **Serverless & Private Storage Guardrails:** Added `backend/api/index.js` and `os.tmpdir()` fallback in `backend/services/fileStorageService.js` for Vercel serverless compatibility while keeping `backend/uploads/private/` outside `express.static`.
  5. **Automated Security Verification:** Verified authorization boundaries (`G1`, `G2`, `G4`, `G5`) with Vitest + Supertest suites in `backend/tests/phase5.security.test.js`, `phase6.audit.test.js`, and `phase7.integration.test.js`.

---

## Table of Contents

- [Phase 1 – Project Foundation & Architecture](#phase-1--project-foundation--architecture)
- [Phase 2 – Authentication & Server-Side Session Management](#phase-2--authentication--server-side-session-management)
- [Phase 3 – Secure Document Upload & Private Storage](#phase-3--secure-document-upload--private-storage)
- [Phase 4 – Secure Document Sharing & Permission Management](#phase-4--secure-document-sharing--permission-management)
- [Phase 5 – Immediate Access Revocation & Advanced Security Enforcement](#phase-5--immediate-access-revocation--advanced-security-enforcement)
- [Phase 6 – Tamper-Evident Audit Trail](#phase-6--tamper-evident-audit-trail)
- [Phase 7 – Final Integration, Security Testing & Deployment](#phase-7--final-integration-security-testing--deployment)

---

## Phase 1 – Project Foundation & Architecture

```markdown
# PROJECT: TrustVault – Secure Document Sharing Platform

Act as a senior full-stack MERN developer and software architect.

I want you to create a complete, professional, responsive web application named **TrustVault – Secure Document Sharing Platform**.

## 1. Technology Stack

Use only the following technology stack:

**Frontend:**
- React.js (Vite)
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React icons

**Backend:**
- Node.js
- Express.js
- REST API architecture
- Mongoose

**Database:**
- MongoDB Atlas
- Mongoose connection

**Development tools:**
- VS Code
- npm
- Git

## 2. Project Structure

Create a clean frontend and backend folder structure.

trustvault/
- frontend/
  - src/
    - assets/
    - components/
    - pages/
    - layouts/
    - routes/
    - services/
    - context/
    - hooks/
    - App.jsx
    - main.jsx
    - index.css
  - public/
  - package.json
  - vite.config.js
- backend/
  - config/
  - controllers/
  - models/
  - routes/
  - middleware/
  - services/
  - utils/
  - uploads/
  - server.js
  - package.json
  - .env
  - .env.example
- README.md
- .gitignore

Keep frontend and backend independent and properly organized.

## 3. Website Design

Build a modern, premium-looking SaaS dashboard.

Design requirements:
- Professional dark navy and white theme.
- Blue and purple accent colors.
- Clean typography.
- Modern cards with rounded corners.
- Responsive sidebar navigation.
- Professional buttons and icons.
- Smooth hover effects and transitions.
- Responsive design for desktop, tablet and mobile.
- Consistent spacing and reusable components.

The application should look like a real enterprise security product.

## 4. Website Pages

Create the complete frontend with the following pages.

### A. Landing Page
- TrustVault logo and navigation bar.
- Hero section with heading:
  "Your Documents. Your Control. Your Trust."
- Description of secure document sharing.
- Get Started button.
- Login button.
- Features section.
- Security features section.
- How It Works section.
- Footer with About, Features, Privacy and Contact.

### B. Authentication Pages
Create:
- Sign Up page
- Login page
- Forgot Password page (UI foundation)

Sign-up fields:
- Full Name
- Email
- Password
- Confirm Password

Login fields:
- Email
- Password

Create professional form validation UI.

### C. Dashboard
Create a complete dashboard layout with:
- Sidebar navigation.
- Top navigation bar.
- User profile section.
- Welcome message.
- Total Documents card.
- Shared Documents card.
- Received Documents card.
- Recent Activities section.
- Quick Action buttons.

### D. My Documents Page
Create a document listing interface.

Include:
- Document name.
- File type.
- Upload date.
- Document owner.
- Sharing status.
- Actions column.

Add search, filters and sorting UI.

### E. Shared With Me Page
Display documents shared by other users.

Include:
- Document name.
- Shared by.
- Permission level (View or Download).
- Shared date.
- Available action.

### F. Upload Document Page
Create an upload interface with:
- Drag-and-drop upload area.
- File selection button.
- Document name.
- File type and size display.
- Upload button.
- Upload progress UI.

Documents must be private by default.

### G. Share Document Page
Create a sharing interface with:
- Select document.
- Enter recipient email.
- Select permission: View or Download.
- Share button.
- Current shared users list.
- Revoke access button.

This is the UI foundation. Actual secure sharing enforcement will be implemented in a later phase.

### H. Audit Logs Page
Create an audit log interface with:
- User/actor.
- Action.
- Document name.
- Date and time.
- Activity status.
- Search and filtering.

Include sample UI data clearly separated from real audit records.

### I. Profile and Settings Page
Include:
- User profile information.
- Email.
- Account settings.
- Security settings UI.
- Logout button.

## 5. Backend Foundation

Create the Express.js backend.

Requirements:
- Configure Express server.
- Configure CORS.
- Configure JSON middleware.
- Configure environment variables using dotenv.
- Connect MongoDB Atlas using Mongoose.
- Create modular routes, controllers and models folders.
- Create a centralized error-handling middleware.
- Create a health-check API endpoint.

Health-check endpoint:

GET /api/health

It should return server status and database connection status.

Create initial Mongoose models for:

1. User
   - name
   - email
   - password
   - role
   - createdAt

2. Document
   - owner
   - originalName
   - storedName
   - mimeType
   - size
   - storagePath
   - createdAt

3. Share
   - document
   - owner
   - recipient
   - permission (view/download)
   - status
   - createdAt
   - revokedAt

4. AuditLog
   - actor
   - action
   - document
   - timestamp
   - metadata

Create suitable Mongoose schemas, references, validation and timestamps.

Do not store MongoDB passwords or secrets directly in source code.

Use environment variables:

PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
CLIENT_URL=http://localhost:5173
SESSION_SECRET=your_secure_random_secret

Create .env.example with placeholder values.

## 6. Frontend and Backend Integration

- Configure Axios with a centralized API base URL.
- Configure React Router.
- Create reusable layouts and components.
- Create a centralized API service folder.
- Connect the frontend health-check request to the backend.
- Show backend/database connection status in the development interface.
- Add loading, error and empty states.

## 7. Important Security Foundation

TrustVault is a security-focused application.

Keep these requirements in mind while creating the architecture:

- Documents must be private by default.
- Never expose internal storage paths to ordinary users.
- Never treat frontend UI restrictions as authorization.
- All document access must eventually be validated by the backend.
- Sharing permissions must be checked on every request.
- Revoked permissions must immediately stop working.
- Audit logs must be append-only through application APIs.
- Only document owners or authorized admins can manage sharing.

Do not implement fake security or claim these guarantees are complete in Phase 1.

## 8. Sample Data

You may use clearly labeled frontend mock data to demonstrate:
- Dashboard statistics.
- Recent activity.
- Document lists.
- Shared documents.
- Audit log entries.

Never insert fake audit records into the real audit database.

## 9. Expected Deliverables

Complete all the following in Phase 1:

1. Create the complete TrustVault project.
2. Set up frontend using React and Tailwind CSS.
3. Set up backend using Express.js.
4. Configure MongoDB Atlas with Mongoose.
5. Create all required frontend pages.
6. Create reusable components and layouts.
7. Create initial backend models.
8. Configure frontend-backend integration.
9. Configure environment variables.
10. Create README.md with installation and execution instructions.
11. Ensure both frontend and backend run without errors.

## 10. Execution Instructions

After creating the project:

- Install all required dependencies.
- Verify the folder structure.
- Check frontend compilation.
- Check backend startup.
- Verify MongoDB Atlas connection when valid credentials are provided.
- Test GET /api/health.
- Fix all errors before declaring Phase 1 complete.

Commands should be documented separately for frontend and backend.

## IMPORTANT INSTRUCTIONS

- Implement ONLY Phase 1.
- Do not skip any of the requested website pages.
- Do not start Phase 2 or implement advanced authentication and authorization yet.
- Do not leave major pages as blank placeholders.
- Use reusable, maintainable code.
- Do not claim that an API or database feature works unless it has actually been implemented and tested.
- First inspect the created project structure, then implement the application.
- At the end, provide a summary of created files, completed features, setup instructions, and any remaining configuration required.

The final result should be a complete, professional TrustVault website foundation ready for Phase 2 development.
```

---

## Phase 2 – Authentication & Server-Side Session Management

```markdown
IMPORTANT: First inspect my existing frontend and backend code. Do not recreate the project, delete existing files, or change the existing folder structure unnecessarily.

### 1. TECHNOLOGY STACK

Use the existing technologies:

Frontend:
- React.js with Vite
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React

Backend:
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose

Authentication and security:
- bcryptjs for password hashing
- express-session for server-side sessions
- connect-mongo for MongoDB session storage
- express-validator for input validation
- Helmet for HTTP security headers
- Cookie-based authentication

### 2. USER REGISTRATION

Implement a fully functional registration system.

Registration fields:
- Full Name
- Email
- Password
- Confirm Password

Requirements:
- Validate all input fields.
- Check whether the email already exists.
- Normalize email addresses.
- Hash passwords using bcryptjs before storing them.
- Never store plain-text passwords.
- Never return password hashes in API responses.
- Assign the default role as "user".
- Save registered users in MongoDB Atlas.
- Display appropriate success and error messages.

API:

POST /api/auth/register

Expected behavior:
- Create a new user.
- Validate user information.
- Hash password.
- Save the user in MongoDB.
- Return a safe user response.

### 3. USER LOGIN

Implement a real login system.

Login fields:
- Email
- Password

Requirements:
- Validate email and password.
- Find the user in MongoDB.
- Compare the submitted password with the bcrypt hash.
- Reject incorrect credentials.
- Prevent user enumeration by using a generic invalid-credentials message.
- Regenerate the session after successful authentication.
- Store the authenticated user's ID in the server-side session.
- Return user information without exposing sensitive fields.
- Record successful and failed login attempts in the audit system when available.

API:

POST /api/auth/login

### 4. SERVER-SIDE SESSION MANAGEMENT

Implement secure session management using express-session and connect-mongo.

Requirements:
- Store sessions in MongoDB Atlas.
- Do not use MemoryStore in production.
- Use a strong SESSION_SECRET from environment variables.
- Enable HTTP-only cookies.
- Enable Secure cookies in production with HTTPS.
- Configure SameSite appropriately for the deployment environment.
- Configure session expiration.
- Regenerate sessions after successful login.
- Destroy the session during logout.
- Clear the session cookie after logout.
- Do not store authentication tokens in localStorage.
- Protect against session fixation.

Configure credentials properly in CORS and Axios.

### 5. AUTHENTICATION MIDDLEWARE

Create:

backend/middleware/authMiddleware.js

Implement:
- Authentication verification.
- Session validation.
- Retrieve the logged-in user from MongoDB.
- Reject unauthenticated API requests with HTTP 401.
- Attach the authenticated user to the request object.
- Ensure deleted or disabled accounts cannot continue using old sessions.

Also create role-based middleware for future owner/admin authorization.

### 6. LOGOUT FUNCTIONALITY

Implement:

POST /api/auth/logout

Requirements:
- Destroy the current server-side session.
- Clear the authentication cookie.
- Reject requests using the destroyed session.
- Redirect the user to the login or landing page.
- Display a logout success message.

### 7. GET CURRENT USER

Implement:

GET /api/auth/me

Requirements:
- Verify the current session on the server.
- Return the authenticated user's safe profile information.
- Return HTTP 401 if no valid session exists.

Example safe response:

{
  "success": true,
  "user": {
    "id": "user_id",
    "name": "Demo User",
    "email": "demo@example.com",
    "role": "user"
  }
}

### 8. FORGOT PASSWORD AND RESET PASSWORD

Create the backend foundation and frontend UI.

Requirements:
- Forgot Password page.
- Email input.
- Generate a cryptographically secure, single-use reset token.
- Store only a hash of the reset token.
- Set a short expiration time.
- Validate the token on password reset.
- Hash the new password using bcryptjs.
- Invalidate existing sessions after password reset.

Do not display reset tokens in production responses. Use a safe development-only email/testing approach if email delivery is not configured.

### 9. FRONTEND IMPLEMENTATION

Integrate the existing React pages.

Registration page:
- Connect form to registration API.
- Add validation.
- Add password visibility toggle.
- Add loading state.
- Display success/error notifications.
- Redirect after successful registration.

Login page:
- Connect form to login API.
- Add password visibility toggle.
- Add validation.
- Add loading state.
- Display meaningful error messages.
- Redirect to dashboard after successful login.

Forgot Password page:
- Connect to forgot-password API.
- Display success and error messages.

Reset Password page:
- Validate reset token.
- Allow users to enter and confirm a new password.
- Connect to reset-password API.

### 10. PROTECTED ROUTES

Create or update:

frontend/src/routes/ProtectedRoute.jsx

Requirements:
- Check authentication using GET /api/auth/me.
- Allow authenticated users to access the dashboard.
- Redirect unauthenticated users to login.
- Show loading UI while checking the session.
- Prevent users from accessing protected pages without a valid session.

Protect these pages:
- Dashboard
- My Documents
- Shared With Me
- Upload Document
- Share Document
- Audit Logs
- Profile and Settings

Public pages:
- Landing Page
- Login
- Sign Up
- Forgot Password
- Reset Password

Do not rely only on frontend route protection. All protected backend endpoints must also use authentication middleware.

### 11. USER MODEL UPDATES

Inspect the existing User model and update it without losing existing functionality.

Required fields:

- name
- email
- password
- role
- isActive
- resetPasswordTokenHash
- resetPasswordExpires
- createdAt
- updatedAt

Add:
- Unique email index.
- Required field validation.
- Proper field types.
- Safe JSON serialization that excludes password and reset token hashes.

Never create duplicate User models.

### 12. API ROUTES

Create or update:

backend/routes/authRoutes.js

Required endpoints:

POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET /api/auth/me
POST /api/auth/forgot-password
POST /api/auth/reset-password

Keep route logic in controllers and use reusable middleware.

### 13. SECURITY REQUIREMENTS

Follow these rules carefully:

1. Never store plain-text passwords.
2. Never expose passwords or password hashes through APIs.
3. Never store authentication credentials in localStorage.
4. Never trust user IDs supplied by the frontend for authentication.
5. Use server-side session verification.
6. Prevent session fixation.
7. Configure secure cookies.
8. Validate and sanitize all input.
9. Use generic login error messages.
10. Apply rate limiting to login and password-reset endpoints.
11. Protect against brute-force attempts.
12. Configure CORS for the trusted frontend origin.
13. Never expose MongoDB credentials.
14. Ensure logout invalidates the server-side session.
15. Invalidate sessions after password reset.

For cookie-based authentication, implement CSRF protection for state-changing requests using an appropriate token-based CSRF mechanism. Ensure CORS and cookie settings are compatible with the intended deployment.

### 14. ENVIRONMENT VARIABLES

Update backend .env.example:

PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
CLIENT_URL=http://localhost:5173
SESSION_SECRET=your_long_random_secret
NODE_ENV=development

Add other required configuration variables only when needed.

Do not hardcode secrets.

### 15. TESTING

Test all authentication operations.

Test cases:

1. Register a new user.
2. Register with an existing email.
3. Register with invalid information.
4. Login with correct credentials.
5. Login with incorrect credentials.
6. Access dashboard without login.
7. Access protected backend API without login.
8. Access dashboard after login.
9. Refresh browser and verify session persistence.
10. Logout and verify session destruction.
11. Try accessing protected APIs after logout.
12. Test expired sessions.
13. Test password reset.
14. Test invalid and expired reset tokens.
15. Test CSRF protection.
16. Test login rate limiting.

Verify MongoDB Atlas stores users and sessions correctly.

### 16. FINAL EXECUTION REQUIREMENTS

After implementation:

- Install missing dependencies.
- Check frontend compilation.
- Check backend startup.
- Verify MongoDB Atlas connectivity.
- Test all authentication APIs.
- Fix errors.
- Verify existing Phase 1 pages still work.
- Verify frontend and backend integration.

Do not implement Phase 3 or document upload functionality yet.

At completion, provide:
1. Files created.
2. Files modified.
3. Dependencies installed.
4. API endpoints implemented.
5. Security features completed.
6. Testing results.
7. Environment variables required.
8. Commands to run the application.
9. Any remaining issues.
```

---

## Phase 3 – Secure Document Upload & Private Storage

```markdown
1. TECHNOLOGY STACK

Use the existing technology stack:

Frontend:
- React.js with Vite
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React

Backend:
- Node.js
- Express.js
- Mongoose
- Multer for multipart upload handling

Database:
- MongoDB Atlas

Security:
- Existing authentication middleware
- Existing server-side session management
- File validation
- Private file storage
- Server-side ownership verification

## 2. DOCUMENT UPLOAD FUNCTIONALITY

Implement a fully functional document upload system.

Users must be able to:

1. Log in to TrustVault.
2. Navigate to the Upload Document page.
3. Select a document from their computer.
4. Upload the document.
5. Save its metadata in MongoDB Atlas.
6. View the uploaded document in My Documents.

Requirements:

- Only authenticated users can upload files.
- Every uploaded document must belong to the currently authenticated user.
- Get the owner ID from the authenticated server-side session.
- Never trust an owner ID supplied by the frontend.
- Documents must be private by default.
- Do not automatically share uploaded documents with anyone.

## 3. PRIVATE FILE STORAGE

Use private server-side local storage for development.

Create:

backend/uploads/private/

Requirements:

- Store uploaded files outside the frontend public folder.
- Never expose the uploads directory using express.static.
- Never generate public file URLs.
- Generate unique random storage filenames using cryptographically secure random values.
- Preserve the original filename only as metadata.
- Prevent filename collisions.
- Prevent path traversal attacks.
- Store only the internal storage identifier/path in the database.
- Do not expose internal filesystem paths in API responses.

Make storage configurable so that production storage can later be migrated to a private object-storage service.

## 4. FILE VALIDATION

Implement strict file validation.

Allowed file types:

- PDF
- DOC
- DOCX
- TXT
- PNG
- JPG
- JPEG
- XLS
- XLSX
- PPT
- PPTX

Requirements:

- Validate file extensions.
- Validate MIME types.
- Inspect file signatures where practical.
- Do not trust browser-provided MIME types alone.
- Reject unsupported file types.
- Reject empty files.
- Configure a maximum file size of 10 MB.
- Limit upload processing to one file per request.
- Return meaningful error messages.

Never allow executable files, scripts, or arbitrary file types.

## 5. DOCUMENT DATABASE MODEL

Inspect the existing Document model and update it without creating duplicate models.

Required fields:

- owner: ObjectId reference to User
- originalName
- storedName
- mimeType
- size
- storagePath or storageKey
- extension
- status
- isPrivate
- createdAt
- updatedAt

Requirements:

- owner is mandatory.
- isPrivate must default to true.
- status should indicate active or deleted.
- Add appropriate indexes.
- Use timestamps.
- Validate required fields.

Do not store the actual document binary in MongoDB.

Do not expose storagePath or storedName to ordinary frontend responses.

## 6. BACKEND UPLOAD API

Create or update:

backend/routes/documentRoutes.js

backend/controllers/documentController.js

backend/services/fileStorageService.js

backend/middleware/uploadMiddleware.js

Implement:

POST /api/documents/upload

Requirements:

- Use existing authentication middleware.
- Use Multer for multipart/form-data.
- Validate file size and type.
- Generate a unique storage filename.
- Store the file in private storage.
- Save document metadata in MongoDB Atlas.
- Assign ownership from req.user.
- Set isPrivate to true.
- Return a safe document response.
- Clean up the stored file if the database operation fails.

Return appropriate HTTP status codes.

## 7. MY DOCUMENTS API

Implement:

GET /api/documents/my-documents

Requirements:

- Require authentication.
- Return only documents owned by the currently authenticated user.
- Never accept the owner ID from the frontend as the authority.
- Exclude deleted documents.
- Support pagination.
- Support search by original filename.
- Support filtering by file type.
- Return document metadata only.
- Never expose internal storage paths.

Example response:

{
  "success": true,
  "documents": [
    {
      "_id": "document_id",
      "originalName": "report.pdf",
      "mimeType": "application/pdf",
      "size": 204800,
      "isPrivate": true,
      "createdAt": "2026-12-09T10:00:00.000Z"
    }
  ]
}

## 8. DOCUMENT DETAILS API

Implement:

GET /api/documents/:id

Requirements:

- Require authentication.
- Validate document ID.
- Allow only the document owner to access document metadata in this phase.
- Return HTTP 404 for documents that do not belong to the user, to avoid revealing their existence.
- Do not return storage paths or private filesystem details.

Sharing permissions will be implemented in Phase 4.

## 9. DOCUMENT DELETION

Implement:

DELETE /api/documents/:id

Requirements:

- Only the document owner can delete their document.
- Verify ownership on the server.
- Never trust document ownership from frontend input.
- Reject requests for another user's document.
- Use safe deletion logic.
- Mark document as deleted and ensure it can no longer be accessed.
- Remove the private stored file safely.
- Handle filesystem and database errors.
- Never allow path traversal during deletion.

If physical deletion fails, retain a safe retry/reconciliation mechanism rather than falsely reporting complete removal.

## 10. SECURE FILE ACCESS FOUNDATION

Do not expose files through static URLs.

Create a secure document delivery service foundation.

In Phase 3:

- Only authenticated owners can access their own files.
- Verify ownership on every file access request.
- Resolve storage paths from trusted database records.
- Never accept a filesystem path from the client.
- Use safe response headers.
- Set X-Content-Type-Options: nosniff.
- Use Content-Disposition: attachment for downloads in this phase.
- Prevent unauthorized direct access.

Implement:

GET /api/documents/:id/download

For Phase 3, only the owner can download the document.

The view and download permissions for shared users will be implemented in Phase 4.

## 11. FRONTEND UPLOAD PAGE

Update the existing Upload Document page.

Design a professional upload interface containing:

- Drag-and-drop upload area.
- Browse Files button.
- Selected filename.
- File type.
- File size.
- Upload progress bar.
- Upload button.
- Cancel upload option.
- Success notification.
- Error notification.

Requirements:

- Connect to the real backend upload API.
- Use Axios multipart/form-data.
- Include session cookies.
- Display upload progress.
- Disable duplicate submissions.
- Validate files before upload for better user experience.
- Treat backend validation as authoritative.
- Reset the upload form after success.

Do not use mock upload functionality.

## 12. MY DOCUMENTS PAGE

Update the existing My Documents page to display real MongoDB records.

Show:

- Document name.
- File type.
- File size.
- Upload date.
- Privacy status.
- Owner.
- Actions.

Actions:

- View details.
- Download.
- Delete.

Requirements:

- Load documents from the real API.
- Show loading state.
- Show empty state.
- Show error state.
- Add search.
- Add file-type filters.
- Add pagination.
- Refresh document list after upload and deletion.

Do not use mock document records.

## 13. DASHBOARD INTEGRATION

Update the existing Dashboard.

Display actual data:

- Total documents owned.
- Private documents.
- Recently uploaded documents.
- Recent upload dates.

Use MongoDB data through authenticated backend APIs.

Do not use hardcoded statistics.

## 14. SECURITY REQUIREMENTS

These requirements are mandatory:

1. Authentication is required for uploads.
2. Ownership is assigned server-side.
3. All documents are private by default.
4. Storage is outside the public web directory.
5. No public file URLs.
6. No direct filesystem path exposure.
7. File type validation on the backend.
8. File size validation on the backend.
9. Unique random storage filenames.
10. Server-side ownership verification for every document operation.
11. Prevent IDOR vulnerabilities.
12. Prevent path traversal.
13. Prevent unauthorized file downloads.
14. Do not trust frontend permission checks.
15. Do not trust document IDs as proof of ownership.

## 15. AUDIT LOG INTEGRATION

Inspect the existing AuditLog model.

Prepare the document upload system for the audit functionality in Phase 6.

Record successful document upload and deletion actions if the existing audit infrastructure supports it.

Audit entries must be created by the backend, not by the frontend.

Do not create fake audit records.

Do not implement the complete tamper-evident audit architecture yet.

## 16. TESTING REQUIREMENTS

Test the following:

TEST 1:
User A logs in and uploads a PDF.
Expected: Document is stored privately and appears in User A's documents.

TEST 2:
User B logs in and requests User A's document ID.
Expected: HTTP 404 or 403. No document metadata or file is disclosed.

TEST 3:
User B tries to download User A's document.
Expected: Access denied.

TEST 4:
Unauthenticated user attempts to upload a file.
Expected: HTTP 401.

TEST 5:
User uploads an executable or unsupported file.
Expected: Upload rejected.

TEST 6:
User uploads a file larger than 10 MB.
Expected: Upload rejected.

TEST 7:
User uploads a valid DOCX or PDF.
Expected: Upload succeeds.

TEST 8:
User A attempts to delete User B's document.
Expected: Request rejected.

TEST 9:
User deletes their own document.
Expected: Document is marked deleted and its file is no longer accessible.

TEST 10:
User tries to access a document through a guessed URL or direct storage path.
Expected: No unauthorized access.

TEST 11:
Verify that uploaded documents are not accessible through the frontend public directory.

TEST 12:
Verify that database failure during upload does not leave an untracked stored file.

## 17. FINAL VERIFICATION

After implementation:

- Install missing dependencies.
- Verify MongoDB Atlas connection.
- Start frontend and backend.
- Test all upload APIs.
- Test ownership restrictions using two separate user accounts.
- Verify private file storage.
- Check browser console.
- Check backend logs.
- Fix all implementation errors.
- Confirm that Phase 1 and Phase 2 continue working.

Do not start Phase 4.

## FINAL DELIVERABLES

At the end, provide:

1. Files created.
2. Files modified.
3. Dependencies installed.
4. MongoDB model changes.
5. APIs implemented.
6. Upload and storage workflow.
7. Security measures implemented.
8. Test cases and actual results.
9. Commands to run the application.
10. Remaining issues, if any.

IMPORTANT:
Implement real working document upload and private storage, not just UI designs.

Complete ONLY Phase 3 of TrustVault.
:::
```

---

## Phase 4 – Secure Document Sharing & Permission Management

```markdown
TRUSTVAULT – PHASE 4 IMPLEMENTATION
Secure Document Sharing and Permission Management
Act as a senior MERN stack developer, backend architect, and application security engineer.
I have already completed:
Phase 1: Complete project creation and website foundation.
Phase 2: Authentication and server-side session management.
Phase 3: Secure document upload and private storage.
Now implement Phase 4 in my EXISTING TrustVault project.
The objective is to implement a fully functional, secure document-sharing system where document owners can share their documents with specific registered users using two permission levels:
VIEW – The recipient can view the document but cannot download it.
DOWNLOAD – The recipient can view and download the document.
IMPORTANT:
First inspect my existing project structure, User model, Document model, Share model, AuditLog model, authentication middleware, upload functionality, and API routes.
Do not recreate the project.
Do not delete existing code.
Do not break Phases 1, 2, or 3.
Reuse existing models and components wherever possible.
All authorization decisions MUST be enforced on the backend for every request.
1. TECHNOLOGY STACK
Use the existing stack:
Frontend:
React.js with Vite
Tailwind CSS
React Router DOM
Axios
Lucide React
Backend:
Node.js
Express.js
MongoDB Atlas
Mongoose
Security:
Existing server-side sessions.
Existing authentication middleware.
Server-side authorization checks.
Private document storage.
Permission-based document delivery.
2. SHARE DOCUMENT FUNCTIONALITY
Implement a complete document-sharing feature.
Only the owner of a document can share it.
The owner should be able to:
Open My Documents.
Select a document.
Click the Share button.
Enter the recipient's registered email address.
Select a permission level.
Confirm sharing.
See the updated sharing list.
Sharing form fields:
Select Document.
Recipient Email.
Permission Level.
Share button.
Permission options:
View
Download
Requirements:
Only registered users can receive documents.
Do not allow sharing with nonexistent email addresses.
Do not allow sharing with yourself.
Only the actual document owner can create a share.
Never trust an owner ID supplied by the frontend.
Determine the owner using the authenticated session.
Validate document ownership on the server.
Reject unauthorized sharing requests.
Do not create public document links.
3. SHARE DATABASE MODEL
Inspect the existing Share model.
Update it without creating duplicate models.
Required fields:
document: ObjectId reference to Document.
owner: ObjectId reference to User.
recipient: ObjectId reference to User.
permission: enum ["view", "download"].
status: enum ["active", "revoked"].
createdAt.
updatedAt.
revokedAt.
Requirements:
Validate all references.
Ensure permission has only the allowed values.
Set status to active when a share is created.
Use timestamps.
Add appropriate indexes.
Prevent duplicate active shares for the same document and recipient.
Maintain historical revoked records.
Do not allow recipients to modify their own permission levels.
If an existing revoked share is shared again, reactivate it safely or create a new historical record according to a consistent design. Never leave multiple active grants for the same document and recipient.
4. CREATE SHARE API
Implement:
POST /api/shares
Request body:
{
"documentId": "document_id",
"recipientEmail": "user@example.com",
"permission": "view"
}
Requirements:
Authenticate the requester.
Validate the document ID.
Validate the recipient email.
Find the document in MongoDB.
Verify that the requester owns the document.
Find the recipient account.
Reject nonexistent users.
Reject self-sharing.
Validate the permission.
Create the share record.
Return a safe response.
Use HTTP 201 for successful sharing.
Reject unauthorized sharing with HTTP 403 or a non-disclosing HTTP 404.
5. UPDATE SHARING PERMISSION API
Implement:
PATCH /api/shares/:shareId
Allow the document owner to change an existing active share from:
View to Download.
Download to View.
Requirements:
Authenticate the requester.
Verify the share exists.
Verify the requester owns the associated document.
Validate the new permission.
Reject requests from recipients.
Never trust the owner ID from the frontend.
Record the permission update in the appropriate audit infrastructure when available.
6. REVOKE SHARE FOUNDATION
Prepare the sharing system for immediate revocation.
Implement:
DELETE /api/shares/:shareId
Requirements:
Only the document owner can revoke access.
Verify ownership on the backend.
Change share status to revoked.
Record revokedAt.
Preserve the historical share record.
Do not physically delete the share history.
Reject unauthorized revocation attempts.
IMPORTANT:
Every document access request must query the current share status from MongoDB.
Do not cache authorization decisions.
Do not rely on previously generated links.
Do not allow old share IDs to bypass authorization.
Full revocation verification will be expanded in Phase 5.
7. SHARED WITH ME API
Implement:
GET /api/shares/received
Requirements:
Require authentication.
Return only active documents shared with the currently authenticated recipient.
Exclude revoked shares.
Populate safe document metadata.
Include the owner's display name.
Include permission level.
Include shared date.
Support pagination.
Support search.
Never return internal storage paths or storage filenames.
8. SHARED BY ME API
Implement:
GET /api/shares/sent
Requirements:
Require authentication.
Return shares belonging to documents owned by the currently authenticated user.
Include recipient information.
Include document name.
Include permission level.
Include status.
Include created date.
Include revoked date where applicable.
Never expose unnecessary personal information.
9. SECURE DOCUMENT VIEW API
Implement:
GET /api/documents/:id/view
This endpoint is critical.
Authorization logic:
Authenticate the user.
Retrieve the document from MongoDB.
Verify that the document is active.
Check whether the current user is the owner.
If not the owner, find an active share for the exact document and current user.
Verify that the share permission is "view" or "download".
Deny access if no active share exists.
Only after successful authorization, retrieve and deliver the private file.
Requirements:
The owner can view their own documents.
Users with view permission can view documents.
Users with download permission can also view documents.
Users without permission cannot access the file.
Return HTTP 404 or 403 for unauthorized requests.
Never expose filesystem paths.
Do not create public file URLs.
Set safe response headers.
Use Content-Disposition: inline only for supported safe preview formats.
Use X-Content-Type-Options: nosniff.
Restrict inline preview to safe file types, such as PDF and approved images.
For unsupported preview types, return an appropriate error.
Do not use frontend-only authorization.
10. SECURE DOCUMENT DOWNLOAD API
Implement or update:
GET /api/documents/:id/download
Authorization logic:
Authenticate the user.
Find the requested document.
Verify the document is active.
If the current user is the owner, allow download.
Otherwise find an active share for this document and current user.
Verify permission is exactly "download".
Reject view-only recipients.
Reject revoked recipients.
Reject users without a share.
Deliver the file only after authorization succeeds.
IMPORTANT:
A recipient with "view" permission must never download the file through a direct API request.
Do not assume that hiding the download button provides security.
11. SHARING MANAGEMENT UI
Update the existing Share Document page.
Create a professional sharing management interface.
Features:
Select document.
Recipient email input.
Permission selector.
Share button.
Current sharing list.
Permission display.
Change permission option.
Revoke access button.
Loading states.
Success notifications.
Error notifications.
Connect every action to the actual backend APIs.
Do not use mock sharing records.
12. SHARED WITH ME PAGE
Update the existing Shared With Me page.
Display:
Document name.
Owner name.
Shared date.
Permission level.
Document type.
Available actions.
Actions:
For View permission:
View document.
Do not show a download option.
For Download permission:
View document.
Download document.
IMPORTANT:
The backend must enforce permissions even when users manually call API endpoints.
13. MY DOCUMENTS PAGE
Update the existing My Documents page.
For each owned document, display:
Document name.
File type.
Upload date.
Privacy status.
Sharing status.
Share action.
Document details.
The owner should be able to open sharing management for each document.
Do not break the existing upload, download, and delete functionality.
14. BACKEND FILE STRUCTURE
Use the existing structure.
Organize or update:
backend/
controllers/
shareController.js
documentController.js
models/
Share.js
routes/
shareRoutes.js
documentRoutes.js
middleware/
authMiddleware.js
services/
fileStorageService.js
Avoid duplicate files and duplicate models.
Keep controller, routing, service, and middleware responsibilities separate.
15. AUDIT LOG INTEGRATION
Inspect the existing AuditLog model.
Prepare audit event integration for:
Document shared.
Permission updated.
Access revoked.
Document viewed.
Document downloaded.
Record events on the backend after successful operations.
Do not accept audit event data directly from the frontend.
Do not create fake audit records.
Complete tamper-evident audit implementation will be handled in Phase 6.
16. SECURITY REQUIREMENTS
These are mandatory:
All sharing operations require authentication.
Only document owners can share documents.
Only document owners can change permissions.
Only document owners can revoke access.
Recipients cannot grant access to other users.
Recipients cannot change their own permissions.
Documents remain private unless explicitly shared.
Every view request performs server-side authorization.
Every download request performs server-side authorization.
View permission cannot download.
Download permission allows viewing and downloading.
Revoked shares must not authorize access.
No public storage URLs.
No authorization based on frontend state.
Prevent IDOR vulnerabilities.
Never trust document IDs or share IDs as authorization proof.
Never expose internal storage paths.
Do not use long-lived signed URLs that bypass authorization.
For every access request, check the current share status and permission directly from the database.
17. TESTING REQUIREMENTS
Use at least two separate user accounts:
User A: Document owner.
User B: Recipient.
User C: Unauthorized user.
Test the following:
TEST 1:
User A uploads a document and shares it with User B using View permission.
Expected:
User B can view the document.
TEST 2:
User B attempts to download the View-only document using the direct API.
Expected:
HTTP 403 or 404. No file is delivered.
TEST 3:
User A shares a document with User B using Download permission.
Expected:
User B can view and download the document.
TEST 4:
User C tries to view User A's document.
Expected:
Access denied.
TEST 5:
User B attempts to share User A's document with User C.
Expected:
Access denied.
TEST 6:
User B attempts to change their own permission.
Expected:
Access denied.
TEST 7:
User B attempts to revoke their own access.
Expected:
Access denied.
TEST 8:
User A changes User B's permission from View to Download.
Expected:
The new permission works on the next request.
TEST 9:
User A revokes User B's access.
Expected:
The share status changes to revoked and new access requests are rejected.
TEST 10:
User B tries to access the document using its previously known document ID.
Expected:
Access denied.
TEST 11:
User B tries to use an old share ID.
Expected:
Access denied.
TEST 12:
Unauthenticated user tries to access a shared document.
Expected:
HTTP 401.
TEST 13:
User A attempts to share a document using an invalid recipient email.
Expected:
Request rejected.
TEST 14:
User A attempts to share a document with their own email.
Expected:
Request rejected.
TEST 15:
Verify that no public document URLs are generated.
18. FINAL VERIFICATION
After implementation:
Install missing dependencies.
Verify MongoDB Atlas connectivity.
Verify existing authentication.
Verify document upload still works.
Verify secure document viewing.
Verify download permission enforcement.
Test using three different accounts.
Test direct API requests.
Check frontend console.
Check backend logs.
Fix all errors.
Ensure previous phases continue working.
Do not implement Phase 5 or Phase 6 yet.
FINAL DELIVERABLES
At completion, provide:
Files created.
Files modified.
Dependencies installed.
Database model changes.
APIs implemented.
Sharing workflow.
Permission enforcement details.
Security measures implemented.
Test cases and actual results.
Commands to run the application.
Remaining issues.
IMPORTANT:
Implement real working backend authorization, not just frontend buttons and UI.
Complete ONLY Phase 4 of TrustVault.
```

---

## Phase 5 – Immediate Access Revocation & Advanced Security Enforcement

```markdown
# TRUSTVAULT – PHASE 5 IMPLEMENTATION
## Immediate Access Revocation and Advanced Security Enforcement

Act as a senior MERN stack developer, application security engineer, and backend security architect.

I have already completed:

- Phase 1: Complete project creation and website foundation.
- Phase 2: Authentication and server-side sessions.
- Phase 3: Secure document upload and private storage.
- Phase 4: Document sharing and permission management.

Now implement Phase 5 in my EXISTING TrustVault project.

The primary objective is to guarantee that when a document owner revokes a recipient's access, that recipient cannot access the document again through any previously working document ID, share ID, URL, browser session, or API request.

IMPORTANT:
First inspect the complete existing project, authentication middleware, session configuration, Document model, Share model, file storage service, document controller, share controller, and all existing document access endpoints.

Do not recreate the project.
Do not delete existing functionality.
Do not break Phases 1–4.
Reuse the existing architecture and improve it safely.

# 1. TECHNOLOGY STACK

Continue using:

Frontend:
- React.js
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React

Backend:
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose

Security:
- Server-side session authentication.
- Database-backed authorization.
- Secure private file delivery.
- Immediate access revocation.
- Secure response headers.

# 2. IMMEDIATE ACCESS REVOCATION

Implement a fully functional revocation system.

When the owner clicks Revoke Access:

1. Authenticate the owner.
2. Find the requested share record.
3. Verify that the authenticated user owns the associated document.
4. Update the share status to "revoked".
5. Record the revocation timestamp.
6. Preserve the share history.
7. Confirm successful revocation.
8. Reject all subsequent document access requests from that recipient.

API:

DELETE /api/shares/:shareId

Requirements:

- Only the document owner can revoke access.
- Recipients cannot revoke access themselves.
- Unauthenticated users cannot revoke access.
- Do not physically delete share history.
- Do not rely on frontend state.
- Use a database update that takes effect before returning success.

Return an appropriate response only after the revocation is committed.

# 3. REAL-TIME AUTHORIZATION CHECKS

This is the most important implementation.

Every document view and download request must perform a fresh authorization check.

For every request:

1. Verify the authenticated session.
2. Retrieve the requested document.
3. Verify the document is active.
4. Check whether the requester is the document owner.
5. If not the owner, query the current Share record.
6. Match the exact document ID.
7. Match the authenticated recipient ID.
8. Verify status is "active".
9. Verify the required permission.
10. Deny access if any condition fails.

IMPORTANT:

- Do not cache authorization decisions.
- Do not rely on previously successful access.
- Do not trust frontend permission state.
- Do not authorize using a share ID alone.
- Do not authorize using a document ID alone.
- Do not accept recipient IDs from the client as proof of identity.

Use fresh database-backed authorization for every request.

# 4. PROTECT ALL DOCUMENT ACCESS ROUTES

Inspect every endpoint that can expose a document.

Secure all of the following:

GET /api/documents/:id/view
GET /api/documents/:id/download
GET /api/documents/:id
GET /api/shares/received
GET /api/shares/sent

Also inspect any additional endpoints that return document content, previews, storage information, or file URLs.

Requirements:

- Only the owner or currently authorized recipient can access the appropriate document.
- View-only recipients cannot download.
- Download recipients can view and download.
- Revoked recipients cannot view or download.
- Unauthorized users must not obtain document content through another endpoint.
- Never expose private filesystem paths.
- Return safe error responses.

# 5. PREVIOUSLY ISSUED LINKS AND IDENTIFIERS

Ensure that previously known identifiers cannot bypass revocation.

Test:

- Previously known document IDs.
- Previously known share IDs.
- Previously opened API URLs.
- Previously used download endpoints.
- Previously used view endpoints.
- Previously stored frontend document references.

Requirements:

- Never use a permanent public file URL.
- Never use a share token that grants permanent access without a fresh database check.
- If share tokens are already implemented, ensure they cannot bypass current authorization.
- Never expose private storage URLs.
- Resolve files through trusted database metadata.
- Verify authorization immediately before file delivery.

Do not implement long-lived signed URLs that continue working after revocation.

# 6. SECURE FILE DELIVERY

Inspect the existing file storage service.

Requirements:

- Files remain outside the frontend public directory.
- Never expose storage paths.
- Never allow direct filesystem access.
- Resolve the file from a trusted document record.
- Check ownership or current sharing permissions before streaming.
- Use safe Content-Type headers.
- Set X-Content-Type-Options: nosniff.
- Use Content-Disposition safely.
- Prevent path traversal.
- Handle missing or deleted files safely.

For downloads, perform the authorization check immediately before opening the file stream.

Do not send a file if authorization fails.

# 7. HANDLE CONCURRENT REVOKE AND ACCESS REQUESTS

Consider race conditions.

Requirements:

- Revocation must be committed before the API reports success.
- A new access request beginning after revocation commits must be denied.
- Do not use stale in-memory permissions.
- Use atomic database updates where appropriate.
- Ensure multiple backend instances observe the updated database state.
- Do not rely on local application caches.

Document the behavior of requests that were already authorized or streaming when revocation occurred.

For strict immediate revocation, design file delivery so that authorization can be rechecked during long-running transfers or streams where practical. Do not claim that already delivered bytes can be taken back.

# 8. OWNER-ONLY PERMISSION MANAGEMENT

Strengthen ownership checks for all sharing operations.

Only the document owner can:

- Share a document.
- Change recipient permission.
- Revoke access.
- Manage sharing settings.

Requirements:

- Verify ownership using the authenticated session.
- Reject attempts to change document IDs to another user's documents.
- Reject recipient attempts to change permissions.
- Reject recipient attempts to share documents further.
- Do not accept owner IDs from request bodies.

# 9. FRONTEND REVOCATION UI

Update the existing Share Document page.

When an owner clicks Revoke Access:

1. Display a confirmation dialog.
2. Send the actual revoke API request.
3. Display a loading state.
4. Disable repeated clicks.
5. Update the sharing list after success.
6. Show the revoked status.
7. Display a meaningful error if the operation fails.

Update the Shared With Me page:

- Remove revoked documents from the active list after refresh.
- If a user has an old document reference, the backend must still reject access.
- Display an appropriate access-revoked message.
- Do not treat hiding a document as the security mechanism.

# 10. SESSION AND ACCESS SECURITY

Inspect existing authentication.

Ensure:

- Every protected document API requires a valid session.
- Disabled users cannot access documents.
- Expired sessions are rejected.
- Logout destroys the server-side session.
- Session regeneration remains enabled after login.
- Cookie security settings remain correct.
- CSRF protection is enabled for state-changing requests.
- CORS only allows the configured frontend origin.

Do not break existing authentication functionality.

# 11. AUDIT INTEGRATION

Inspect the existing AuditLog model.

Prepare or record the following events through backend-generated audit operations:

- SHARE_REVOKED
- DOCUMENT_ACCESS_DENIED
- DOCUMENT_VIEWED
- DOCUMENT_DOWNLOADED
- PERMISSION_CHANGED

Requirements:

- Capture the authenticated actor.
- Capture the document reference where known.
- Capture the action.
- Capture the timestamp.
- Do not accept actor identity from the frontend.
- Do not create fake audit records.

Complete tamper-evident audit implementation will be handled in Phase 6.

# 12. SECURITY TESTING

Create a proper test setup using separate accounts.

Use:

User A – Document owner.
User B – Authorized recipient.
User C – Unauthorized user.

TEST 1 – Normal sharing:

User A shares a document with User B using View permission.

Expected:
User B can view the document.

TEST 2 – Revoke access:

User A revokes User B's access.

Expected:
The share status becomes revoked.

TEST 3 – Old document ID:

User B attempts to access the same document using the previously known document ID.

Expected:
Access denied.

TEST 4 – Old download request:

User B tries the previously used download endpoint.

Expected:
Access denied.

TEST 5 – Old view request:

User B tries the previously used view endpoint.

Expected:
Access denied.

TEST 6 – Old share ID:

User B attempts to use the previous share ID.

Expected:
Access denied.

TEST 7 – Unauthorized user:

User C tries to access the document.

Expected:
Access denied.

TEST 8 – View-only download:

User A shares a document with User B using View permission.

User B directly calls the download API.

Expected:
HTTP 403 or 404. No file is delivered.

TEST 9 – Download permission:

User A shares another document with User B using Download permission.

Expected:
User B can view and download.

TEST 10 – Owner-only sharing:

User B attempts to share User A's document with User C.

Expected:
Access denied.

TEST 11 – Owner-only revocation:

User B attempts to revoke their own access.

Expected:
Access denied.

TEST 12 – Unauthenticated request:

An unauthenticated user attempts to access a document.

Expected:
HTTP 401.

TEST 13 – Revocation persistence:

Restart the backend after revoking access.

User B attempts to access the document again.

Expected:
Access remains denied.

TEST 14 – Direct storage access:

Try accessing the private storage location directly through a browser URL.

Expected:
The file is not publicly accessible.

TEST 15 – Deleted document:

A user attempts to access a deleted document.

Expected:
Access denied.

# 13. AUTOMATED TESTING

Use the existing test framework if present.

If no test framework exists, configure an appropriate testing setup using:

- Jest or Vitest.
- Supertest.
- Separate test accounts.
- MongoDB test database or isolated test collections.

Create automated tests for authorization and revocation.

Do not run destructive tests against the production database.

Include assertions for both HTTP responses and whether file content was actually delivered.

# 14. FINAL VERIFICATION

After implementation:

- Verify MongoDB Atlas connectivity.
- Verify authentication still works.
- Verify uploads still work.
- Verify document sharing still works.
- Verify permission changes work.
- Verify revocation works immediately for subsequent requests.
- Verify old document IDs cannot bypass authorization.
- Verify old share IDs cannot bypass authorization.
- Verify direct API requests are protected.
- Verify private storage remains private.
- Test using three separate user accounts.
- Fix all errors.
- Ensure Phases 1–4 continue working.

Do not implement Phase 6 yet.

# 15. FINAL DELIVERABLES

At completion, provide:

1. Files created.
2. Files modified.
3. Dependencies installed.
4. APIs updated.
5. Revocation implementation details.
6. Authorization checks implemented.
7. Security improvements.
8. Automated test cases.
9. Actual test results.
10. Remaining security limitations.
11. Commands to run the application.

IMPORTANT:

- Implement real server-side security.
- Do not use frontend-only restrictions.
- Do not claim immediate revocation if old access paths still work.
- Do not claim already downloaded or delivered content can be retrieved.
- Do not skip automated security testing.
- Do not start Phase 6.

Complete ONLY Phase 5 of TrustVault.
```

---

## Phase 6 – Tamper-Evident Audit Trail

```markdown
# PHASE 6 – IMPLEMENT TAMPER-EVIDENT AUDIT TRAIL IN TRUSTVAULT

I have already completed Phases 1–5 of my TrustVault Secure Document Sharing Platform.

Now implement **Phase 6: Tamper-Evident Audit Trail** in the existing project.

## 1. Existing Technology Stack

Frontend:
- React.js with Vite
- Tailwind CSS
- React Router
- Axios

Backend:
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose

Authentication:
- express-session
- connect-mongo
- bcryptjs

Use the existing project structure, database connection, authentication, document upload, sharing, permission management, and revocation functionality.

IMPORTANT:
- Do not recreate the project.
- Do not remove or break Phases 1–5.
- Inspect the existing code before making changes.
- Reuse existing models, middleware, routes, and components wherever possible.
- Implement actual backend functionality, not just frontend UI.
- Do not use fake or hardcoded audit records.

## 2. Audit Events to Record

Create a centralized audit logging service.

Record these actions:

1. USER_REGISTERED
2. USER_LOGIN
3. USER_LOGIN_FAILED
4. USER_LOGOUT
5. DOCUMENT_UPLOADED
6. DOCUMENT_VIEWED
7. DOCUMENT_DOWNLOADED
8. DOCUMENT_DELETED
9. DOCUMENT_SHARED
10. PERMISSION_CHANGED
11. SHARE_REVOKED
12. DOCUMENT_ACCESS_DENIED
13. PASSWORD_RESET

Every audit record must contain:

- actorUserId
- actorEmail or safe actor identifier
- action
- documentId (nullable for actions unrelated to a document)
- targetUserId (nullable)
- timestamp
- IP address where appropriate
- user-agent where appropriate
- metadata containing safe action details
- previousHash
- currentHash
- sequenceNumber

Never store passwords, session IDs, reset tokens, private document contents, or other secrets in audit records.

## 3. Create AuditLog Model

Create or update the Mongoose AuditLog model.

Requirements:
- Store audit records in MongoDB Atlas.
- Use timestamps.
- Use a monotonically increasing sequence number.
- Store previousHash and currentHash.
- Add indexes for actorUserId, documentId, action, timestamp, and sequenceNumber.
- Prevent duplicate sequence numbers.
- Ensure audit records cannot be updated or deleted through application APIs.

Use a consistent canonical serialization method when calculating hashes. The same audit data must always produce the same serialized representation.

## 4. Cryptographic Hash Chaining

Implement tamper detection using SHA-256 hash chaining.

For each new audit record:

1. Read the previous audit record's currentHash.
2. Generate the next sequence number safely.
3. Create the new audit event.
4. Calculate its hash using:
   - sequenceNumber
   - actorUserId
   - action
   - documentId
   - targetUserId
   - timestamp
   - metadata
   - previousHash
5. Store the resulting hash as currentHash.

The first record should use a clearly defined initial previousHash value.

Important:
- Use Node.js crypto module.
- Use canonical JSON serialization.
- Do not calculate hashes from inconsistent object serialization.
- Handle concurrent audit writes safely.
- Use MongoDB transactions where supported.
- If transactions are unavailable, implement a safe sequence allocation and concurrency strategy.
- Never silently skip failed audit writes for security-sensitive operations.

The hash chain must make changes to existing audit records detectable.

Do not claim that hash chaining alone prevents a database administrator from rewriting the entire chain. Explain this limitation in the project documentation. Keep signing keys or external hash anchors separate from ordinary database records if additional tamper resistance is implemented.

## 5. Centralized Audit Service

Create a reusable service, for example:

backend/services/auditService.js

Implement functions such as:

- logAuditEvent()
- verifyAuditChain()
- getAuditLogs()
- getDocumentAuditHistory()

Integrate the service into existing controllers and routes.

Important:
- Every successful security-sensitive action should create exactly one corresponding audit entry.
- Avoid duplicate logging from both middleware and controllers.
- Record denied access attempts without exposing sensitive information.
- If an audit write fails, do not report the related security-sensitive operation as successful.
- Where possible, commit the business operation and its audit entry atomically in a MongoDB transaction.
- Do not let users submit their own actor ID, timestamp, action, or hash values.

## 6. Audit APIs

Create protected APIs:

GET /api/audit-logs
- Only authorized owner/admin users can access the audit dashboard.
- Return paginated audit records.
- Support filters for action, actor, document ID, and date range.
- Sort newest first for dashboard display.

GET /api/audit-logs/:id
- Return one audit record to an authorized user.

GET /api/audit-logs/verify
- Verify the integrity of the hash chain.
- Check sequence continuity.
- Check previousHash/currentHash relationships.
- Recalculate hashes and detect modified or missing records.
- Return verification status and the first detected issue.
- Do not expose secrets.

GET /api/documents/:id/audit-history
- Only the document owner and authorized administrators can access the document's audit history.
- Verify access on the backend.

Do not create any update or delete API for audit records.

## 7. Audit Dashboard Frontend

Implement the existing Audit Logs page using real backend data.

Create a professional dashboard with:

- Total audit events
- Successful actions
- Denied access attempts
- Recent activity
- Actor/user information
- Action type
- Document reference
- Date and time
- IP address, when available
- Verification status

Add:
- Search by actor or document
- Filter by action type
- Date-range filtering
- Pagination
- Refresh button
- Audit record detail view
- Verify Audit Integrity button

Display clear statuses:
- Integrity Verified
- Integrity Verification Failed
- Verification Unavailable

Show an understandable error message if the audit service or database is unavailable.

Do not display fake audit events or hardcode verification results.

## 8. Document Audit History

On the document details page, add an Audit History section.

Display relevant events such as:
- Document uploaded
- Document shared
- Permission changed
- Document viewed
- Document downloaded
- Share revoked
- Document deleted

Only the document owner and authorized administrators may view this history.

## 9. Security Requirements

Follow these requirements carefully:

- Audit logs must be append-only through the application.
- Never expose an audit update/delete endpoint.
- Do not trust actor IDs or action values from the frontend.
- Derive the authenticated actor from the server-side session.
- Verify authorization on every audit API.
- Sanitize metadata before storing it.
- Do not log passwords, tokens, session cookies, or document contents.
- Prevent unauthorized users from reading audit logs.
- Prevent ordinary users from modifying audit records.
- Do not allow audit verification to be bypassed by frontend changes.

For stronger protection, use a MongoDB database account with only the permissions needed by the application. Document how a separate restricted audit-writing account or external signed hash anchor could strengthen protection.

## 10. Testing

Test the complete audit workflow using at least three accounts:

- User A: document owner
- User B: authorized recipient
- User C: unauthorized user

Test these scenarios:

1. User A uploads a document and an audit event is created.
2. User A shares a document with User B and the event is recorded.
3. User B views the document and the event is recorded.
4. User B downloads the document when download permission is granted.
5. User A changes User B's permission and the event is recorded.
6. User A revokes User B's access and the event is recorded.
7. User B attempts access after revocation and access is denied and recorded.
8. User C attempts unauthorized access and access is denied and recorded.
9. User A logs out and the logout event is recorded.
10. Audit records appear in the dashboard.
11. Audit filtering and pagination work.
12. Hash-chain verification succeeds when records are unchanged.
13. In a test database, deliberately modify or remove an audit record and verify that integrity checking detects the tampering.
14. An ordinary user cannot read all audit records.
15. No API can update or delete an audit record.

Use the existing test framework if available. Otherwise, configure Jest and Supertest for backend tests.

## 11. Final Deliverables

After implementation, provide:

1. Files created.
2. Files modified.
3. Updated AuditLog model.
4. Audit service implementation.
5. Hash-chain verification implementation.
6. Protected audit APIs.
7. Completed Audit Logs dashboard.
8. Document Audit History UI.
9. Test results.
10. API endpoint documentation.
11. Any required environment variables.
12. Exact commands to run frontend and backend.

Update the README with the audit architecture and its security limitations.

## IMPORTANT FINAL INSTRUCTION

Implement only Phase 6.

Do not start Phase 7.
Do not replace existing authentication or document-sharing functionality.
Do not remove any working feature from Phases 1–5.

First inspect the existing project, then implement and test Phase 6 completely.
```

---

## Phase 7 – Final Integration, Security Testing & Deployment

```markdown
# PHASE 7 – TRUSTVAULT FINAL INTEGRATION, SECURITY TESTING AND DEPLOYMENT

I have completed Phases 1–6 of my TrustVault Secure Document Sharing Platform.

Now implement Phase 7: Final Integration, Complete Testing, Security Validation, Production Readiness, and Deployment Preparation.

## 1. Existing Technology Stack

Frontend:
- React.js with Vite
- Tailwind CSS
- React Router
- Axios

Backend:
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose

Authentication:
- express-session
- connect-mongo
- bcryptjs

Use the existing project and preserve all completed functionality.

IMPORTANT:
- Do not recreate the application.
- Do not remove any existing feature.
- Inspect the complete frontend and backend before changing code.
- Fix existing bugs and integration issues.
- Implement actual working functionality.
- Do not replace real backend data with mock data.
- Do not start another development phase.

## 2. Complete Application Integration

Verify that all modules work together:

1. User Registration
2. User Login and Logout
3. Session Management
4. Forgot Password and Reset Password
5. User Dashboard
6. Document Upload
7. My Documents
8. Document Details
9. Private Document Storage
10. Document View and Download
11. Share Documents
12. Permission Management
13. Shared With Me
14. Revoke Document Access
15. Audit Logs
16. Document Audit History
17. Audit Chain Verification
18. User Profile and Settings

Connect every frontend page to the correct backend API.

Check:
- API URLs
- Axios configuration
- Session cookies
- CORS
- React Router
- Protected routes
- Error handling
- Loading states
- Form validation
- MongoDB connections

Remove unused code and broken imports without removing working features.

## 3. Complete Security Testing

Use at least three test accounts:

- User A: Document owner
- User B: Authorized recipient
- User C: Unauthorized user

Verify the following:

### Authentication
- Users cannot access protected APIs without logging in.
- Invalid credentials are rejected.
- Passwords are hashed.
- Session fixation is prevented.
- Logout invalidates the session.
- Inactive accounts cannot access protected features.

### Document Security
- Uploaded documents are private by default.
- Documents are not accessible through public URLs.
- Document storage paths are not exposed to users.
- Users cannot access another user's private document by guessing IDs.
- File type and size validation work.
- File deletion is restricted to the owner.

### Sharing and Permissions
- Only document owners can share documents.
- Only registered users can receive access.
- View permission allows viewing but not downloading.
- Download permission allows downloading.
- Recipients cannot grant access to other users.
- Only owners can modify permissions.
- Revoked users immediately lose access to new requests.
- Old document IDs and share IDs cannot bypass authorization.

### Audit Security
- Important actions create audit records.
- Actor information comes from the authenticated server-side session.
- Audit records cannot be modified or deleted through application APIs.
- Hash-chain verification works.
- Modified or missing records are detected.
- Unauthorized users cannot access audit logs.

Important: Already delivered file bytes cannot be recalled after revocation. Document this limitation accurately.

## 4. Automated Backend Tests

Use the existing testing framework. If no framework exists, configure Jest and Supertest.

Create test coverage for:

- Registration
- Login
- Logout
- Session authentication
- Document upload
- Private document access
- Document viewing
- Document downloading
- Document sharing
- Permission changes
- Share revocation
- Unauthorized access
- Audit event creation
- Audit-chain verification

Use an isolated test database.

Do not run destructive tests against the production MongoDB Atlas database.

Every test must verify actual HTTP responses and authorization behavior, not just whether a function executes.

## 5. Frontend Testing

Check the following user journeys:

### User Journey A – Document Owner
1. Register.
2. Log in.
3. Open dashboard.
4. Upload a document.
5. View My Documents.
6. Share a document with User B.
7. Change permission.
8. Revoke access.
9. Open audit logs.
10. Verify audit integrity.
11. Log out.

### User Journey B – Recipient
1. Log in as User B.
2. Open Shared With Me.
3. View an authorized document.
4. Download only if download permission is granted.
5. Attempt access after revocation.
6. Confirm that access is denied.

### User Journey C – Unauthorized User
1. Log in as User C.
2. Attempt to access User A's private document.
3. Attempt to access an old shared document URL.
4. Attempt to access restricted audit logs.
5. Confirm that every unauthorized request is denied.

Fix all broken navigation, forms, buttons, and API integrations.

## 6. UI and Responsive Design Improvements

Improve the existing UI without changing the overall TrustVault branding.

Design requirements:
- Professional secure-document SaaS appearance.
- Consistent colors, typography, spacing, and cards.
- Responsive desktop, tablet, and mobile layouts.
- Clean navigation and sidebar.
- Clear success and error notifications.
- Loading indicators.
- Empty states.
- Confirmation dialogs for delete and revoke actions.
- Accessible form labels and keyboard navigation.

Verify:
- Landing page
- Login and signup
- Dashboard
- My Documents
- Shared With Me
- Upload
- Share Document
- Audit Logs
- Profile and Settings

## 7. Backend Production Security

Review and configure:

- Helmet security headers.
- Rate limiting for login and sensitive APIs.
- Strict request validation.
- Secure session cookies.
- Production-only Secure cookie setting.
- Appropriate SameSite configuration.
- CORS allowlist for the real frontend domain.
- Safe error responses.
- Centralized error-handling middleware.
- Request size limits.
- Safe file streaming.
- Path traversal protection.
- Environment variable validation.
- No secrets committed to GitHub.
- No sensitive information in logs.

Do not expose stack traces or database credentials in production responses.

Ensure the session configuration works correctly across the frontend and backend domains selected for deployment.

## 8. Environment Configuration

Create or update:

backend/.env.example

Include placeholders for:

PORT=
MONGODB_URI=
SESSION_SECRET=
FRONTEND_URL=
NODE_ENV=
UPLOAD_DIR=
PASSWORD_RESET_SECRET=

Do not put actual credentials in this example file.

Update .gitignore to exclude:

- .env
- .env.*
- node_modules
- private uploads
- temporary files
- test secrets
- build artifacts where appropriate

Keep .env.example committed so deployment can be configured safely.

## 9. Deployment Preparation

Prepare the application for deployment.

Frontend:
- Configure the production API base URL through Vite environment variables.
- Build the React application successfully.
- Verify React Router fallback configuration.
- Ensure no localhost API URL is hardcoded in production.

Backend:
- Configure production startup scripts.
- Use MongoDB Atlas through environment variables.
- Configure private persistent file storage.
- Configure session persistence.
- Configure CORS for the deployed frontend.
- Add a health endpoint.
- Ensure errors are handled safely.

Important:
Private documents must remain in private persistent storage. Do not deploy them as public static assets or place them in a public frontend directory.

If the hosting provider has an ephemeral filesystem, configure a private persistent volume or private object-storage provider. Do not assume local uploads survive redeployment.

Do not claim deployment is successful unless the application has actually been deployed and tested.

## 10. Documentation

Create or update README.md with:

1. Project overview.
2. Main features.
3. Technology stack.
4. Frontend architecture.
5. Backend architecture.
6. MongoDB models.
7. Authentication and session flow.
8. Private document storage.
9. Sharing and permission flow.
10. Revocation behavior.
11. Audit logging and hash verification.
12. API endpoint documentation.
13. Environment variable setup.
14. Installation instructions.
15. Local development commands.
16. Automated test commands.
17. Production deployment instructions.
18. Security limitations.

Add a clear project architecture diagram using Mermaid if appropriate.

## 11. Final Validation

Run:

Backend:
- npm install
- npm run test
- npm run build if configured
- npm run dev

Frontend:
- npm install
- npm run build
- npm run dev

Fix all errors found.

Check the browser console and backend terminal for errors.

Report:
- Tests passed.
- Tests failed.
- Build status.
- Security checks completed.
- Remaining known issues.

Never report a test as passed unless it was actually executed successfully.

## 12. Final Deliverables

At completion, provide:

1. List of files created.
2. List of files modified.
3. Final project folder structure.
4. Backend API summary.
5. MongoDB collections summary.
6. Test results.
7. Frontend build result.
8. Backend startup result.
9. Environment variable instructions.
10. Step-by-step deployment instructions.
11. Remaining limitations, if any.

## FINAL INSTRUCTION

Implement Phase 7 only.

Preserve all existing Phase 1–6 functionality.

Do not recreate TrustVault.

Do not use fake data.

Do not remove security checks for convenience.

Inspect, integrate, test, fix, document, and prepare the existing TrustVault project for production deployment.
```
