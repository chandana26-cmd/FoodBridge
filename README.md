# FoodBridge – Surplus Food Donation & NGO Connect

**Tagline:** *Don't Waste Food. Share Hope.*

FoodBridge is a full-stack surplus food coordination platform built with React, Vite, Tailwind CSS, React Router, Axios, Recharts, Node.js, Express, MongoDB, Mongoose, Zod, and Multer.

It includes role-aware authentication (**Donor**, **NGO**, **Admin**), broad donor support (restaurants, hotels, hostels, caterers, event organizers, individuals) with optional event linking, food photo uploads, NGO verification with PDF/image document uploads, donation request approval with **Case 2 status sync & conditional auto-reject**, pickup-to-distribution tracking, in-app notifications with non-duplicating expiry alerts, immutable audit logs, an honest donation impact dashboard, seed data, and an automated integration test suite.

> **Honest implementation note:** This is a working, cloud-deployed portfolio MVP — not a government-certified food-safety compliance system. Core workflows, role-based access control, file uploads, and 11 automated backend integration tests are implemented and verified. Cloud media storage (Cloudinary/S3), SMTP email delivery (Nodemailer/Resend), background cron expiry jobs, MongoDB transactions for concurrent approvals, live GPS/map tracking, and frontend unit tests are integration points / future work. FoodBridge records preparation, storage, best-before, and allergen information, **but does not automatically certify food as safe for consumption.**

## Live Links

- **Frontend (Vercel):** [https://food-bridge-gold-theta.vercel.app](https://food-bridge-gold-theta.vercel.app)
- **Landing Page:** [https://food-bridge-gold-theta.vercel.app/landing](https://food-bridge-gold-theta.vercel.app/landing)
- **Register (`+91` Indian mobile format):** [https://food-bridge-gold-theta.vercel.app/register](https://food-bridge-gold-theta.vercel.app/register)
- **Backend API Health (Render):** [https://foodbridge-ymvu.onrender.com/api/health](https://foodbridge-ymvu.onrender.com/api/health)
- **Database:** MongoDB Atlas (`foodbridge` cluster)
- **GitHub Repository:** [https://github.com/chandana26-cmd/FoodBridge](https://github.com/chandana26-cmd/FoodBridge)
- **9-Point Submission Doc:** [docs/SUBMISSION_DOCUMENT.md](https://github.com/chandana26-cmd/FoodBridge/blob/main/docs/SUBMISSION_DOCUMENT.md)
- **Postman Collection:** [docs/FoodBridge.postman_collection.json](https://github.com/chandana26-cmd/FoodBridge/blob/main/docs/FoodBridge.postman_collection.json)

> *Note: Render's free tier sleeps after ~15 minutes of inactivity, so the first request after idle time may take ~30 seconds to wake up.*

## Submission Checklist Index (Frigga Cloud Assessment)

| # | Requirement | Section |
|---|---|---|
| 1 | Project name and description | Intro & Live Links |
| 2 | Features and functionality | [Section 5](#5-main-features) |
| 3 | Technologies used | Header & [Section 15](#15-deployment-outline) |
| 4 | Application architecture | [Section 6](#6-architecture) & [Section 7](#7-database-collections) |
| 5 | Setup and installation instructions | [Section 3](#3-install-and-run) |
| 6 | Instructions to run the application | [Section 3](#3-install-and-run) & [Section 4](#4-demo-accounts) |
| 7 | Screenshots or short demonstration | Live Links & [Section 17](#17-screenshots) |
| 8 | AI development experience (Code0) | [Section 16](#16-ai-development-experience-code0-vs-code-extension) |
| 9 | 3–5 specific tasks using Code0 | [Section 16](#16-ai-development-experience-code0-vs-code-extension) & [docs/SUBMISSION_DOCUMENT.md](https://github.com/chandana26-cmd/FoodBridge/blob/main/docs/SUBMISSION_DOCUMENT.md) |

## 1. Requirements

- Node.js 20+
- npm 10+
- MongoDB 7+ running locally (e.g., with MongoDB Compass), or a MongoDB Atlas connection string

## 2. Project structure

```text
FoodBridge/
├── client/
│   ├── src/
│   │   ├── components/       # AppLayout, NotificationBell, Badges, Modal, StatCard, Feedback
│   │   ├── context/          # AuthContext (JWT session state)
│   │   ├── pages/            # Landing, Login, Register, ForgotPassword, Donor, NGO, Admin, Pickups, Impact, Detail
│   │   ├── services/         # Axios API client & endpoint wrappers
│   │   ├── utils/            # Date/status helpers & toAssetUrl helper
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── vercel.json           # SPA fallback rewrite
│   └── vite.config.js        # /api and /uploads dev proxy
├── server/
│   ├── src/
│   │   ├── config/           # MongoDB connection
│   │   ├── controllers/      # Thin HTTP handlers
│   │   ├── middleware/       # JWT auth, RBAC, verified-NGO gate, Zod validator, Multer upload, errors
│   │   ├── models/           # 7 Mongoose schemas
│   │   ├── routes/           # REST API route definitions
│   │   ├── services/         # donation, pickup, notification & audit business logic
│   │   ├── utils/            # errors.js, seed.js
│   │   ├── validators/       # Zod request schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── api.test.js       # 11 automated integration tests (node --test)
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── DEPLOYMENT.md
│   ├── FoodBridge.postman_collection.json
│   └── VIVA_AND_PPT_GUIDE.md
├── .gitignore
└── README.md
```

## 3. Install and run

Open **two terminals** from the project root.

### Terminal 1 – Backend

```bash
cd server
npm install
```

Copy `server/.env.example` to `server/.env` and configure:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/foodbridge
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Start MongoDB, then seed demo accounts, NGOs, restaurants, donations, and sample workflows:

```bash
npm run seed
npm run dev
```

Backend health check (local): `http://localhost:5000/api/health`

### Terminal 2 – Frontend

```bash
cd client
npm install
npm run dev
```

*(Optional)* For production builds pointing at a hosted backend, set `VITE_API_URL=https://<your-backend-url>/api` in `client/.env`. In local dev, `vite.config.js` proxies `/api` and `/uploads` to `http://localhost:5000`.

Open `http://localhost:5173` (local dev) or use the live app at [https://food-bridge-gold-theta.vercel.app](https://food-bridge-gold-theta.vercel.app).

## 4. Demo accounts

After `npm run seed`:

| Role | Email | Password | Notes |
|---|---|---|---|
| Admin | `admin@foodbridge.org` | `Admin@123` | Verify NGOs, inspect audit logs |
| Donor (Restaurant) | `kitchen@spicegarden.in` | `Donor@123` | Direct surplus (`eventId: null`) |
| Donor (Event) | `organizer@techfest.edu` | `Donor@123` | Event-linked + 2 pending requests |
| NGO (Verified) | `greenhope@ngo.org` | `Ngo@123` | Can request, schedule pickup & distribute |
| NGO (Verified) | `annadaan@ngo.org` | `Ngo@123` | Has scheduled pickup |
| NGO (Pending) | `caremeals@ngo.org` | `Ngo@123` | Can browse & upload docs; blocked from requesting |
| NGO (Rejected) | `helphands@ngo.org` | `Ngo@123` | Sees rejection reason & can resubmit |

Additional seeded restaurants (`bawarchi@donor.in`, `southernspice@donor.in`, `oliveleaf@donor.in`, `royaltandoor@donor.in`, `annapurna@donor.in`, `deccanbake@donor.in` — password `Donor@123`) and NGOs (`asha@ngo.org`, `sevabhojan@ngo.org`, `nourishhands@ngo.org`, `rotibank@ngo.org`, `kindkitchen@ngo.org`, `quickmeal@ngo.org` — password `Ngo@123`) provide city/status diversity across Hyderabad, Bengaluru, and Chennai.

> *These are development/demo credentials only. Rotate passwords and secrets before real public use.*

## 5. Main features

### Donor
- Register with `donorType` (`restaurant`, `hotel`, `hostel`, `event_organizer`, `caterer`, `individual`, `other`) and Indian `+91` phone format
- Optionally create events to group donations (or donate directly with `eventId: null`)
- Publish surplus food with preparation time, pickup deadline, storage instructions, allergens, freshness confirmation checkbox, and optional food photo upload (JPG/PNG/WEBP ≤ 5 MB)
- View incoming NGO requests, approve one request (keeping backups pending), reject with optional reason, or cancel donations
- Confirm handover completion and receive in-app notifications (including non-duplicating expiry-soon alerts)

### NGO
- Register with organization details, registration number, daily capacity, and `+91` phone number
- Upload PDF/image verification documents and track verification status (`pending`, `verified`, `rejected` with reason + resubmit form)
- Browse all donations by search text, city, food type, and status (including `expired` audit logs)
- Request food donations (**only when verified** by an Admin; pending/rejected NGOs are blocked with HTTP `403`)
- Schedule pickups on approved requests, mark food collected, confirm distribution with beneficiary count, and cancel if needed

### Admin
- View NGO verification counts (`total`, `pending`, `verified`, `rejected`)
- Inspect NGO details and uploaded verification documents; approve or reject (with required reason)
- View all registered users, events, donations, and pickups
- Inspect immutable system **Audit Logs**
- Monitor the **Donation Impact Dashboard** (counts only `completed` requests and `distributed` pickups)

## 6. Architecture

```mermaid
flowchart TD
  UI[React + Vite + React Router] --> CTX[AuthContext + Component State]
  CTX --> AX[Axios with Bearer JWT]
  AX --> API[Express REST API]
  API --> MW[Auth · RBAC · Verified-NGO · Zod · Multer]
  MW --> CTRL[Controllers]
  CTRL --> SVC[Services: donation · pickup · notification · audit]
  SVC --> MODEL[Mongoose Models]
  MODEL --> DB[(MongoDB / Atlas)]
```

### Request lifecycle
1. User triggers an action in React (e.g., Donor approves a request or NGO schedules a pickup).
2. Axios sends an HTTP request with the `Authorization: Bearer <JWT>` header.
3. Express routes the request through authentication, role authorization, verified-NGO gate, Zod schema validation, or Multer upload middleware.
4. Controller delegates domain rules to the appropriate service (`donationService`, `pickupService`, `notificationService`, or `auditService`).
5. Service recalculates synchronized states (e.g., Case 2 `syncDonationStatus()`), creates notifications, and records audit logs.
6. Mongoose reads or writes MongoDB documents.
7. Express returns a consistent JSON response (`{ success, message, data }`).
8. React updates state and renders the refreshed UI.

## 7. Database collections

- **User (`users`)** – name, email, `passwordHash`, `role` (`donor` / `ngo` / `admin`), `donorType`, phone, address, `location` (`city`, `area`, `coordinates`), embedded `ngoVerification` (`status`, `registrationNumber`, `capacity`, `documentUrls`, `reviewedBy`, `rejectionReason`), and hashed password-reset token fields.
- **Event (`events`)** – optional grouping (`title`, `description`, `organizerId`, `eventDate`, `location`, `expectedAttendees`).
- **Donation (`donations`)** – `donorId`, optional `eventId`, food details, `quantity`, `unit`, `imageUrl`, `preparedAt`, `pickupDeadline`, `location`, `city`, `area`, embedded `foodSafety`, `status`, `approvedRequestId`, and append-only `statusHistory`.
- **Request (`requests`)** – `donationId`, `ngoId`, `donorId`, `requestedQuantity`, `note`, `status`, `autoRejected`, `rejectionReason`, lifecycle timestamps, and `statusHistory`.
- **Pickup (`pickups`)** – `donationId`, unique `requestId`, `donorId`, `ngoId`, `scheduledPickupTime`, `pickupLocation`, contact details, `vehicleInfo`, `status` (`scheduled` → `collected` → `handed_over` → `distributed`), `beneficiariesCount`, `distributionNotes`, and `statusHistory`.
- **Notification (`notifications`)** – `userId`, `type` (`request_received`, `request_approved`, `request_rejected`, `pickup_scheduled`, `pickup_collected`, `handover_confirmed`, `distribution_completed`, `donation_expired`, `expiry_alert`, `ngo_verified`, `ngo_rejected`), `title`, `message`, `relatedModel`, `relatedId`, and `isRead`.
- **AuditLog (`auditlogs`)** – `actorId`, `actorRole`, `action`, `targetModel`, `targetId`, `summary`, and `metadata`.

**Design rationale:** `Event` is optional so restaurants, hotels, hostels, and individuals can donate directly without creating fake events. `Pickup` is separated from `Request` so approval logic stays cleanly decoupled from logistics and distribution proof. `ngoVerification` and `foodSafety` are embedded because they are always read with their parent `User` or `Donation`. Every state transition appends to `statusHistory`, and critical actions write to `AuditLog`.

## 8. API overview

All routes are prefixed with `/api`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | API health check |
| POST | `/auth/register` | Public | Register donor or NGO |
| POST | `/auth/login` | Public | Authenticate & return JWT |
| POST | `/auth/forgot-password` | Public | Generate 15-min hashed reset token |
| POST | `/auth/reset-password` | Public | Reset password with valid token |
| GET | `/auth/me` | Authenticated | Current user profile |
| PATCH | `/auth/ngo/verification` | NGO | Resubmit NGO verification details |
| GET | `/events` | Authenticated | List events (donor sees own) |
| POST | `/events` | Donor / Admin | Create optional event |
| PATCH | `/events/:id` | Owner / Admin | Update event |
| DELETE | `/events/:id` | Owner / Admin | Delete event (if no donations linked) |
| GET | `/donations` | Authenticated | Browse donations (incl. `expired` logs; filters: `status`, `foodType`, `city`, `search`, `mine`) |
| GET | `/donations/:id` | Authenticated | View donation, requests, pickup & audit trail |
| POST | `/donations` | Donor / Admin | Publish surplus food (`eventId` optional) |
| PATCH | `/donations/:id` | Owner / Admin | Update active donation |
| PATCH | `/donations/:id/cancel` | Owner / Admin | Cancel & auto-reject `pending`/`approved` requests |
| GET | `/requests` | Authenticated | List role-scoped requests |
| POST | `/requests` | Verified NGO | Request food donation |
| PATCH | `/requests/:id/approve` | Donor / Admin | Criteria check + approve (409 keeps backups pending) |
| PATCH | `/requests/:id/reject` | Donor / Admin | Reject + Case 2 status sync |
| PATCH | `/requests/:id/collected` | NGO / Admin | Confirm pickup collected |
| PATCH | `/requests/:id/complete` | Donor / Admin | Confirm handover (auto-rejects remaining pending) |
| PATCH | `/requests/:id/cancel` | NGO / Admin | Cancel + Case 2 status sync |
| GET | `/pickups` | Authenticated | List role-scoped pickup records |
| POST | `/pickups` | Donor / NGO / Admin | Schedule pickup for approved request |
| PATCH | `/pickups/:id/collected` | NGO / Admin | Mark pickup collected |
| PATCH | `/pickups/:id/handover` | Donor / Admin | Confirm handover & count toward impact |
| PATCH | `/pickups/:id/distribute` | NGO / Admin | Confirm community distribution & beneficiaries |
| GET | `/notifications` | Authenticated | Fetch notifications + trigger expiry-soon check |
| POST | `/notifications/check-expiry` | Authenticated | Trigger non-duplicating expiry-soon alert scan |
| PATCH | `/notifications/read-all` | Authenticated | Mark all notifications read |
| PATCH | `/notifications/:id/read` | Authenticated | Mark single notification read |
| POST | `/uploads/food-image` | Donor / Admin | Upload food photo (JPG/PNG/WEBP ≤ 5 MB) |
| POST | `/uploads/ngo-document` | NGO | Upload verification doc (PDF/Image ≤ 5 MB) |
| GET | `/admin/users` | Admin | List all users |
| GET | `/admin/ngos` | Admin | List NGO applications + KPI counts |
| PATCH | `/admin/ngos/:id/verify` | Admin | Approve or reject NGO (reason required) |
| GET | `/admin/audit-logs` | Admin | View immutable audit trail |
| GET | `/dashboard/impact` | Authenticated | Verified impact KPIs & Recharts series |

### Example login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "kitchen@spicegarden.in",
  "password": "Donor@123"
}
```

The server validates credentials via bcrypt, signs a JWT, and returns `{ success: true, data: { token, user } }`. Password hashes and reset token hashes are marked `select: false` and are never returned.

## 9. Authentication and security notes

- Passwords are hashed using `bcryptjs` (salt rounds: 10).
- Password-reset tokens use `crypto.randomBytes(16)` (128-bit entropy), hashed with **SHA-256** before storage, and expire after 15 minutes.
- JWTs are sent in the `Authorization: Bearer <token>` header; backend middleware verifies signature and user existence on every protected route.
- Role-based middleware (`authorize`) and `requireVerifiedNGO` enforce strict permissions across endpoints.
- Ownership checks verify donors can only modify their own events/donations/requests and NGOs can only manage their own requests/pickups.
- Input payloads and MongoDB ObjectIds are validated with **Zod** (`validateBody`, `validateParams`), including Indian `+91` mobile number format validation.
- **Multer** enforces strict MIME allowlists, 5 MB file limits, and random filenames (`timestamp + crypto.randomBytes`).
- **Helmet** (with `crossOriginResourcePolicy: 'cross-origin'`), CORS restricted to `CLIENT_URL`, and centralized JSON error handling (including malformed JSON `400`).
- Production checklist: rotate secrets/demo passwords, move JWT to HTTP-only cookies or add CSRF/rate-limiting middleware as needed, and store uploads in Cloudinary/S3.

## 10. Frontend concepts demonstrated

- Functional components and hooks (`useState`, `useEffect`, `useCallback`, `useRef`)
- React Router v6 protected role routes (`/donor/*`, `/ngo/*`, `/admin/*`, `/pickups`, `/impact`, `/donations/:id`)
- Context API (`AuthContext`) for JWT session persistence and auto-hydration via `/api/auth/me`
- Reusable Axios instance with request/response interceptors and friendly error handling
- Recharts data visualizations (Bar, Pie, Area charts) with ARIA labels, tooltips, and responsive containers
- Accessibility polish: `role="status"` empty states, `scope="col"` table headers, semantic `<ol>` ranked list, Retry button on failed loads, and WCAG-friendly contrast
- `toAssetUrl()` helper resolving `/uploads/...` seamlessly across local dev proxy and deployed Vercel → Render origin

## 11. Seed data

The seed script clears the FoodBridge collections and creates:
- 1 Admin (`admin@foodbridge.org`)
- 8 Donors (1 event organizer + 7 restaurants across Hyderabad, Bengaluru, and Chennai)
- 10 NGOs (5 verified, 3 pending, 2 rejected)
- 1 optional Event (`College Tech Fest 2026`)
- 12 Donations spanning every lifecycle state (`available`, `requested`, `approved`, `completed`, `expired`)
- Sample competing pending requests (Case 2 backup demo), scheduled & distributed `Pickup` records, `Notification` entries, and `AuditLog` entries

**Warning:** `npm run seed` resets all FoodBridge collections. Do not run it against a database containing data you need to keep.

## 12. Testing

FoodBridge includes an automated backend integration test suite using Node's built-in test runner (`node --test`) running against an isolated **`foodbridge_test`** database (leaving your `foodbridge` data untouched).

```bash
cd server
npm test
```

**Latest result: `11/11` passing**
1. Health check (`200`) and malformed JSON rejection (`400`)
2. Zod payload validation (`400`) and invalid MongoDB ObjectId (`400`)
3. RBAC, direct non-event donation (`eventId: null`), and unverified NGO blocked (`403`)
4. Admin NGO reject (reason required) → verify with `AuditLog`
5. Case 2 status sync, non-blind `409` conflict, full `Pickup → Distribution` flow, and honest Impact KPIs (`50` servings, `48` beneficiaries)
6. Expired donation auto-logging and non-duplicating expiry-soon alerts
7. Multer food image upload (`201`) and invalid MIME type rejection (`400`)
8. Forgot-password and reset-password with SHA-256 hashed expiring tokens
9. Donation cancellation cascade (auto-rejects both `approved` and `pending` requests)
10. Pickup scheduling rules and transition ordering guards (`400` / `403`)
11. Duplicate active request guard (`409`) and re-request allowed after rejection or cancellation (`201`)

Frontend production build check:
```bash
cd client
npm run build
```

Manual verification checklist:
1. Login as Donor (`kitchen@spicegarden.in`) and publish a direct surplus donation (optional photo upload).
2. Login as pending NGO (`caremeals@ngo.org`) — confirm browsing works, upload a PDF document, confirm requesting is blocked.
3. Login as Admin (`admin@foodbridge.org`) — inspect uploaded document, verify NGO, inspect **Audit Logs**.
4. Login as verified NGO (`greenhope@ngo.org`) — request food, schedule pickup, mark collected, confirm distribution with beneficiaries count.
5. Login as Donor — approve request, confirm handover.
6. Check **Impact Dashboard** — confirm servings reflect completed `requestedQuantity` and persist across page refresh.

## 13. Environment variables

### Backend (`server/.env`)

| Variable | Description |
|---|---|
| `PORT` | Express server port (`5000` locally; injected on Render) |
| `MONGO_URI` | MongoDB local or Atlas connection string (ending with `/foodbridge`) |
| `JWT_SECRET` | Secret used to sign JWTs |
| `JWT_EXPIRES_IN` | JWT lifetime (e.g., `7d`) |
| `CLIENT_URL` | Allowed frontend origin for CORS (no trailing `/`) |
| `NODE_ENV` | `development` or `production` |

### Frontend (`client/.env`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL (e.g., `https://foodbridge-ymvu.onrender.com/api`) |

## 14. Known limitations and future enhancements

Not yet configured as production external integrations:
- **File upload persistence:** Uploaded food photos and NGO PDFs are stored on local disk (`server/uploads/`), which resets on ephemeral free-tier Render restarts.
- **Email delivery:** Password reset returns an in-app dev reset code when `NODE_ENV !== 'production'` because no SMTP server is connected yet.
- **Concurrent approvals:** The single-approved-NGO check (`findOne` + `save`) is not wrapped in a MongoDB transaction or partial unique index yet.
- **Expiry sweeps:** Expired donations are updated lazily on API reads rather than via a scheduled background cron job.
- **Legacy shortcut endpoints:** `requestController.markCollected` / `confirmComplete` can update request/donation status without creating a `Pickup` record (the UI uses `/api/pickups` for full tracking).
- **Impact edge cases:** `servingsOverTime` skips completed requests lacking `completedAt`, and `beneficiariesReached` reads `Pickup.status === 'distributed'` directly without re-joining `Request`.
- **Frontend automated tests:** Component tests (Vitest + React Testing Library) are not yet added.
- **Food safety disclaimer:** FoodBridge does not automatically certify food as safe for consumption; donors and NGOs remain responsible for physical safety checks.

Recommended future work:
- Cloudinary / AWS S3 persistent media storage
- Nodemailer / Resend email notifications & password reset emails
- Location-based map discovery with geospatial (`2dsphere`) MongoDB queries
- Cron job for proactive expiry sweeps
- MongoDB transaction / partial unique index for atomic approval locking
- Vitest + React Testing Library frontend tests
- Production rate limiting, HTTPS cookie auth, and CSRF hardening

## 15. Deployment outline

- **Frontend:** Vercel (`client/`, SPA fallback via `client/vercel.json`) — [https://food-bridge-gold-theta.vercel.app](https://food-bridge-gold-theta.vercel.app)
- **Backend:** Render (`server/`, `npm start`) — [https://foodbridge-ymvu.onrender.com/api/health](https://foodbridge-ymvu.onrender.com/api/health)
- **Database:** MongoDB Atlas (free M0 cluster, `foodbridge` database)
- **Keep-alive:** Optional UptimeRobot HTTP monitor on `https://foodbridge-ymvu.onrender.com/api/health` (every 5–10 min)
- **Media (future):** Cloudinary or AWS S3

Set `CLIENT_URL` on Render to the exact Vercel origin (no trailing `/`), and `VITE_API_URL` on Vercel to the Render API base URL ending in `/api`. Never commit `.env` files.

## 16. AI development experience (Code0 VS Code Extension)

During development and quality assurance, I used the **Code0 VS Code Extension (`frigga.code0`)** across **5 concrete activities** and independently verified every output against the actual codebase:

1. **Architecture & Lifecycle Walkthrough (`donationService.js`, `pickupService.js`)**
   - *How Code0 helped:* Mapped the `syncDonationStatus` priority order (`completed > collected > approved > expired > requested > available`), Case 2 backup-request behavior, and highlighted edge cases.
   - *Independently verified:* Cross-checked where `markExpiredDonations()` is invoked and caught Code0's understatement — it runs on `listDonations`, `getDonationById`, `listEvents`, `listRequests`, `createRequest`, and `getImpactDashboard` (not only `listRequests`/`createRequest`). Logged the real architectural limits (lazy vs. cron expiry, non-atomic concurrent approvals).
   - *Outcome:* Clear lifecycle documentation and stronger understanding of every status transition.

2. **Auth & Axios Security Review (`client/src/services/api.js`, `server/src/controllers/authController.js`)**
   - *How Code0 helped:* Flagged the Axios response interceptor and SHA-256 reset token hashing as potential issues.
   - *Independently verified:* Caught **3 false positives** — (a) assigning `error.friendlyMessage` preserves `error.response.data`/`status` (and Code0's "before" and "after" snippets were functionally identical); (b) backend tests use `fetch()`, not the client Axios interceptor; (c) SHA-256 on a 128-bit random reset token (`crypto.randomBytes(16)`) is safe for indexed lookup, while user passwords use `bcrypt`.
   - *Outcome:* Avoided unnecessary code churn and documented real security reasoning.

3. **Integration Test Gap Analysis (`server/tests/api.test.js`)**
   - *How Code0 helped:* Audited all 8 existing tests against controllers/services and identified 3 missing edge-case tests (donation cancel cascade on approved requests, pickup scheduling/transition guards, duplicate-request guard + re-request after reject/cancel).
   - *Independently verified:* Found two bugs in Code0's snippets — all 3 reused `ids.donation` (already `completed` after Case 2) and Test #2 omitted the non-party `403` assertion line. Fixed both by using fresh donations and adding the missing assertion.
   - *Outcome:* Expanded suite from **8 → 11 passing integration tests**.

4. **Impact Aggregation Verification (`server/src/controllers/dashboardController.js`)**
   - *How Code0 helped:* Audited all 8 request-derived MongoDB aggregations and confirmed every one filters `{ status: 'completed' }` and sums `requestedQuantity` (never posted `donation.quantity`).
   - *Independently verified:* Cross-checked against the Case 2 test (`50` servings counted, not posted `60`) and confirmed `beneficiariesReached` reads from `Pickup.status === 'distributed'`. Documented the subtle edge cases (`completedAt: null` chart gap and claimed vs. beneficiary bases).
   - *Outcome:* Verified accuracy of all Impact Dashboard KPIs.

5. **Frontend Accessibility & Resilience Review (`client/src/pages/ImpactDashboardPage.jsx`)**
   - *How Code0 helped:* Flagged missing ARIA labels on charts, unguarded destructuring on empty API responses, missing Retry button on error state, missing `role="status"` / low-contrast empty states, missing `scope="col"` table headers, and fixed mobile chart heights.
   - *Independently verified:* Confirmed the real gaps in the file and applied all 5 localized fixes (plus a Retry button and tooltip formatters).
   - *Outcome:* Clean `vite build` with improved screen-reader and mobile usability.

## 17. Screenshots

### CodeZero (`frigga.code0`) Development & Review Sessions

1. **Explore FoodBridge Codebase Overview**
   ![CodeZero Codebase Overview](./docs/screenshots/code0-01-codebase-overview.jpg)

2. **Architecture & Lifecycle Walkthrough (`syncDonationStatus`)**
   ![CodeZero Architecture & Lifecycle Walkthrough](./docs/screenshots/code0-02-architecture-lifecycle.jpg)

3. **Activity 3 — Integration Test Gap Analysis (`server/tests/api.test.js`)**
   ![CodeZero Test Gap Analysis](./docs/screenshots/code0-03-test-gap-analysis.jpg)

4. **Activity 4 — Impact Metrics Aggregation Verification (`dashboardController.js`)**
   ![CodeZero Impact Aggregation Verification](./docs/screenshots/code0-04-impact-aggregation.jpg)

5. **Activity 5 — Frontend Responsive & Accessibility Review (`ImpactDashboardPage.jsx`)**
   ![CodeZero Frontend Accessibility Review](./docs/screenshots/code0-05-accessibility-review.jpg)

All screenshot files are stored in [`docs/screenshots/`](https://github.com/chandana26-cmd/FoodBridge/tree/main/docs/screenshots).

## 18. Author and license

- **Author:** Bandari Chandana
- **GitHub:** https://github.com/chandana26-cmd/FoodBridge
- **License:** MIT (add a `LICENSE` file if you choose to distribute under MIT)

---
Built as an educational & internship assessment project. Every component and test was reviewed, verified, and deployed end-to-end.
