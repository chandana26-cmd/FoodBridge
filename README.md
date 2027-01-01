# FoodBridge — Surplus Food Donation & NGO Connect

**Tagline:** *Don't Waste Food. Share Hope.*

A full-stack **MERN** social-impact application that connects **Donors** (restaurants, hotels, hostels, caterers, event organizers, and individuals) with **verified NGOs** to rescue surplus food safely, track pickups through community distribution, and measure verified impact.

---

## Live Demo Links
- **Frontend (Vercel):** https://food-bridge-gold-theta.vercel.app
- **Landing Page:** https://food-bridge-gold-theta.vercel.app/landing
- **Register (`+91` phone format):** https://food-bridge-gold-theta.vercel.app/register
- **Backend API Health (Render):** https://foodbridge-ymvu.onrender.com/api/health
- **Database:** MongoDB Atlas (`foodbridge` cluster)
- **GitHub Repository:** https://github.com/chandana26-cmd/FoodBridge

> *Note: Render's free tier sleeps after ~15 minutes of inactivity, so the first request after idle time may take ~30 seconds to wake up.*

---

## The Problem & Solution
Restaurants, hotels, hostels, and events routinely generate edible surplus food with no structured channel to match it with trusted NGOs before it spoils. FoodBridge provides one coordinated workflow:
1. **Donors** publish surplus food (optionally linked to an event) with food safety details, pickup deadlines, and photos.
2. **Admin-verified NGOs** discover available food by city/type, submit requests, schedule pickups, collect meals, and confirm distribution.
3. **Admins** verify NGO registrations and uploaded documents, audit critical system actions, and monitor rescue impact.

---

## Features & Functionality

- **Role-Based Auth & Access Control (JWT + bcrypt + Zod)**
  - Separate **Donor**, **NGO**, and **Admin** login tabs with show/hide password toggle.
  - Working **Forgot Password / Reset Password** flow with SHA-256 hashed, 15-minute expiring tokens.
  - Indian **`+91`** mobile number validation (`+91 XXXXX XXXXX`) on both frontend and backend Zod schemas.
- **Broad Donor Portal (Optional Event Linking)**
  - Supports `restaurant`, `hotel`, `hostel`, `event_organizer`, `caterer`, `individual`, and `other` via `donorType`.
  - Linking an `Event` is **optional** (`eventId` can be `null`).
  - Food photo upload (`Multer`, JPG/PNG/WEBP ≤ 5 MB) + donor freshness confirmation checkbox.
- **NGO Verification Gate (Standout Feature #1)**
  - Unverified NGOs can browse donations and upload PDF/image verification documents, but `requireVerifiedNGO` middleware blocks `POST /api/requests` (`403`) until verified by an Admin.
  - Rejected NGOs see the rejection reason and can resubmit updated details.
- **Pickup-to-Distribution Lifecycle**
  - Separate `pickups` collection tracks `scheduled` → `collected` → `handed_over` → `distributed` with `beneficiariesCount` and notes.
- **Case 2 Status Sync & Conditional Auto-Reject**
  - Approving one NGO blocks approving a second (`409 Conflict`) while keeping competing requests `pending` as backups.
  - Auto-reject fires **only on hard criteria failure** (deadline passed, unverified NGO, quantity exceeded, donation completed/cancelled).
  - Rejecting/cancelling recalculates `donation.status` cleanly from remaining active requests and `pickupDeadline`.
  - Past-deadline donations remain visible as **`expired`** audit logs (with non-duplicating expiry-soon alerts).
- **Honest Donation Impact Dashboard (Standout Feature #2)**
  - Sums **only `completed` requests** (`requestedQuantity`, never posted `donation.quantity`) and `distributed` pickups (`beneficiariesCount`).
  - Interactive Recharts visualizations with ARIA labels, responsive heights, null-safe rendering, Retry button, and `scope="col"` table headers.
- **In-App Notifications & Admin Audit Logs**
  - Header notification bell with unread count, mark-read, and expiry-soon alerts.
  - Immutable `auditlogs` collection tracking NGO verification, expiries, cancellations, handovers, and password resets.

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 4, React Router 6, Axios, Recharts, Lucide React |
| **Backend** | Node.js, Express 4 (ES Modules), Mongoose 8, Zod, Multer, JWT, bcryptjs, Helmet, CORS, Morgan |
| **Database** | MongoDB / MongoDB Atlas (`7` collections) |
| **Testing** | Node built-in test runner (`node --test`) against isolated `foodbridge_test` DB |
| **Deployment** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

---

## Application Architecture

```mermaid
flowchart LR
    U["React + Vite Client<br/>(Vercel)"] -->|Axios + JWT| R["Express Routes<br/>(Render)"]
    R --> M["Middleware<br/>Auth · RBAC · Verified NGO · Zod · Multer"]
    M --> C["Controllers<br/>(HTTP Layer)"]
    C --> S["Services<br/>donation · pickup · notification · audit"]
    S --> D["Mongoose Models<br/>(MongoDB Atlas)"]
```

### MongoDB Collections (`foodbridge`)
- `users` — Donors (`donorType`), NGOs (`ngoVerification` + `documentUrls`), Admins, `location`
- `events` — Optional event groupings
- `donations` — Surplus food listings (`donorId`, optional `eventId`, `foodSafety`, `imageUrl`, `statusHistory`)
- `requests` — NGO claims (`donationId`, `ngoId`, `donorId`, `requestedQuantity`, `autoRejected`)
- `pickups` — Logistics (`scheduled` → `collected` → `handed_over` → `distributed`, `beneficiariesCount`)
- `notifications` — Per-user alerts including non-duplicating `expiry_alert` notifications
- `auditlogs` — Immutable accountability log of critical admin and system events

---

## Project Structure

```text
FoodBridge/
├── client/                     # React + Vite + Tailwind + Recharts
│   ├── vercel.json             # SPA fallback rewrite
│   └── src/
│       ├── components/         # AppLayout, NotificationBell, Badges, Modal, StatCard, Feedback
│       ├── context/            # AuthContext (JWT session state)
│       ├── pages/              # Landing, Login, Register, ForgotPassword, Donor, NGO, Admin, Pickups, Impact, Detail
│       ├── services/           # Axios API client & endpoint wrappers
│       └── utils/              # Formatters, status styles, toAssetUrl helper
├── server/                     # Node.js + Express + Mongoose
│   ├── tests/api.test.js       # 11 automated integration tests (isolated foodbridge_test DB)
│   └── src/
│       ├── config/             # MongoDB connection
│       ├── controllers/        # Thin HTTP handlers
│       ├── middleware/         # JWT auth, RBAC, verified-NGO gate, Zod validator, Multer upload, errors
│       ├── models/             # 7 Mongoose schemas
│       ├── routes/             # REST API routes
│       ├── services/           # Core business logic layer
│       ├── utils/              # errors.js, seed.js
│       └── validators/         # Zod request schemas
└── docs/
    ├── FoodBridge.postman_collection.json
    ├── DEPLOYMENT.md
    └── VIVA_AND_PPT_GUIDE.md
```

---

## Setup & Installation (Local Development)

### Prerequisites
- Node.js `v20+`
- MongoDB Server (local via Compass at `mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### 1. Clone the Repository
```bash
git clone https://github.com/chandana26-cmd/FoodBridge.git
cd FoodBridge
```

### 2. Backend Setup (`server/`)
```bash
cd server
npm install
cp .env.example .env      # Update MONGO_URI and JWT_SECRET
npm run seed              # Seeds 10 NGOs, 8 donors, 12 donations & all 7 collections
npm test                  # Runs 11 integration tests on isolated foodbridge_test DB
npm run dev               # Runs Express API at http://localhost:5000
```

### 3. Frontend Setup (`client/`)
```bash
cd ../client
npm install
npm run dev               # Runs Vite dev server at http://localhost:5173
```

---

## Demo Accounts (Seeded)

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Admin** | `admin@foodbridge.org` | `Admin@123` | Verify NGOs, inspect audit logs |
| **Donor (Restaurant)** | `kitchen@spicegarden.in` | `Donor@123` | Direct surplus (`eventId: null`) |
| **Donor (Event)** | `organizer@techfest.edu` | `Donor@123` | Event-linked + 2 pending requests |
| **NGO (Verified)** | `greenhope@ngo.org` | `Ngo@123` | Can request, pickup & distribute |
| **NGO (Pending)** | `caremeals@ngo.org` | `Ngo@123` | Can browse/upload docs; blocked from requesting |
| **NGO (Rejected)** | `helphands@ngo.org` | `Ngo@123` | Shows rejection reason & resubmit form |

---

## Testing & Verification

Run the automated integration test suite (uses isolated `foodbridge_test` DB so demo data is never altered):
```bash
cd server
npm test
```
**Result:** `11/11` tests passing covering:
- Health check, malformed JSON (`400`), Zod validation (`400`), invalid Mongo IDs (`400`)
- RBAC, direct non-event donation, unverified NGO blocked (`403`)
- Admin NGO reject (reason required) → verify + `AuditLog`
- Case 2 status sync, non-blind `409` conflict, full `Pickup → Distribution` flow, honest Impact KPIs
- Donation cancel cascade (auto-rejects both `approved` and `pending` requests)
- Pickup scheduling rules & transition ordering guards (`400` / `403`)
- Duplicate active request guard (`409`) + re-request after reject/cancel (`201`)
- Expired donation logging + non-duplicating expiry-soon alerts
- Multer food image upload (`201`) + invalid MIME rejection (`400`)
- Forgot-password / reset-password with SHA-256 hashed, expiring tokens

---

## AI Development Experience (Code0 VS Code Extension)

During development and quality assurance, I used the **Code0 VS Code Extension (`frigga.code0`)** across **5 concrete activities** and independently verified every output against the actual codebase:

1. **Architecture & Lifecycle Walkthrough (`donationService.js`, `pickupService.js`)**
   - *How Code0 helped:* Mapped the `syncDonationStatus` priority order (`completed > collected > approved > expired > requested > available`), Case 2 backup-request behavior, and highlighted potential edge cases.
   - *Independently verified:* Cross-checked where `markExpiredDonations()` is invoked and corrected Code0's understatement — it runs on `listDonations`, `getDonationById`, `listEvents`, `listRequests`, `createRequest`, and `getImpactDashboard` (not only `listRequests`/`createRequest`). Logged the real architectural limits (lazy vs. cron expiry, non-atomic concurrent approvals).
   - *Outcome:* Clear lifecycle documentation and stronger understanding for explaining every transition.

2. **Auth & Axios Security Review (`client/src/services/api.js`, `server/src/controllers/authController.js`)**
   - *How Code0 helped:* Flagged the Axios response interceptor and SHA-256 reset token hashing as potential issues.
   - *Independently verified:* Caught **3 false positives** in Code0's output — (a) assigning `error.friendlyMessage` preserves `error.response.data`/`status` (and Code0's "before" and "after" snippets were functionally identical); (b) backend tests use `fetch()`, not the client Axios interceptor; (c) SHA-256 on a 128-bit random reset token (`crypto.randomBytes(16)`) is safe for indexed lookup, while user passwords use `bcrypt`.
   - *Outcome:* Avoided unnecessary churn and documented real security reasoning.

3. **Integration Test Gap Analysis (`server/tests/api.test.js`)**
   - *How Code0 helped:* Audited all 8 existing tests against controllers/services and identified 3 missing edge-case tests (donation cancel cascade on approved requests, pickup scheduling/transition guards, duplicate-request guard + re-request after reject/cancel).
   - *Independently verified:* Found two bugs in Code0's proposed snippets — all 3 reused `ids.donation` (already `completed` after Case 2) and Test #2 omitted the non-party `403` assertion line. Fixed both by giving each test its own fresh donation and adding the missing assertion.
   - *Outcome:* Expanded suite from **8 → 11 passing integration tests**.

4. **Impact Aggregation Verification (`server/src/controllers/dashboardController.js`)**
   - *How Code0 helped:* Audited all 8 request-derived MongoDB aggregations and confirmed every one filters `{ status: 'completed' }` and sums `requestedQuantity` (never posted `donation.quantity`).
   - *Independently verified:* Cross-checked against the Case 2 test (`50` servings counted, not posted `60`) and confirmed `beneficiariesReached` reads from `Pickup.status === 'distributed'`. Documented the subtle edge cases (`completedAt: null` chart gap and claimed vs. beneficiary bases).
   - *Outcome:* Verified accuracy of Impact Dashboard KPIs.

5. **Frontend Accessibility & Resilience Review (`client/src/pages/ImpactDashboardPage.jsx`)**
   - *How Code0 helped:* Flagged missing ARIA labels on charts, unguarded destructuring on empty API responses, missing Retry button on error state, missing `role="status"` / low-contrast empty states, missing `scope="col"` table headers, and fixed mobile chart heights.
   - *Independently verified:* Confirmed the real gaps in the file and applied all 5 localized fixes (plus a Retry button and tooltip formatters).
   - *Outcome:* Rebuilt cleanly with `vite build` (zero errors) and improved screen-reader and mobile usability.

---

## Known Limitations & Future Improvements
- **File upload persistence:** Uploaded food images and NGO PDFs are stored on local disk (`server/uploads/`), which resets on ephemeral free-tier Render restarts. Production upgrade: switch Multer storage to **Cloudinary** or **AWS S3**.
- **Email delivery:** Password reset currently returns an in-app dev reset code when `NODE_ENV !== 'production'` because no SMTP server is connected yet. Production upgrade: integrate Resend / Brevo / Nodemailer in `notificationService.js`.
- **Concurrent approvals:** The single-approved-NGO check (`findOne` + `save`) is not wrapped in a MongoDB transaction or partial unique index yet.
- **Expiry sweeps:** Expired donations are updated lazily on API reads rather than via a scheduled background cron job.
- **Legacy shortcut endpoints:** `requestController.markCollected` / `confirmComplete` can update request/donation status without creating a `Pickup` record (the UI uses `/api/pickups` for full tracking).
- **Impact edge cases:** `servingsOverTime` skips completed requests lacking `completedAt`, and `beneficiariesReached` reads `Pickup.status === 'distributed'` directly without re-joining `Request`.
- **Food safety disclaimer:** FoodBridge records preparation, storage, best-before, and allergen info, but does **not** automatically certify food as safe for consumption.

---

## Screenshots
*(Add screenshots to `docs/screenshots/` and link them here:)*
- Login Page (Donor / NGO / Admin tabs + Forgot Password)
- Donor Dashboard (direct restaurant surplus + optional events + image upload)
- NGO Browse Donations & Pickups Tracker
- Admin NGO Verification Center & Audit Logs
- Donation Impact Dashboard
