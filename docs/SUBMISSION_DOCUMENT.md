# FoodBridge — Technical Assessment Submission Document

**Candidate:** Bandari Chandana  
**Role:** Software Developer Intern — Frigga Cloud  
**Tagline:** *Don't Waste Food. Share Hope.*

### Submission Links
- **GitHub Repository:** [https://github.com/chandana26-cmd/FoodBridge](https://github.com/chandana26-cmd/FoodBridge)
- **Live Frontend (Vercel):** [https://food-bridge-gold-theta.vercel.app](https://food-bridge-gold-theta.vercel.app)
- **Landing Page:** [https://food-bridge-gold-theta.vercel.app/landing](https://food-bridge-gold-theta.vercel.app/landing)
- **Register (`+91` format):** [https://food-bridge-gold-theta.vercel.app/register](https://food-bridge-gold-theta.vercel.app/register)
- **Backend API Health (Render):** [https://foodbridge-ymvu.onrender.com/api/health](https://foodbridge-ymvu.onrender.com/api/health)
- **Database:** MongoDB Atlas (`foodbridge` cluster)

> *Note: Render's free tier sleeps after ~15 minutes of inactivity, so the first API request after idle time may take ~30 seconds to wake up.*

---

## 1. Project Name and Description

**FoodBridge — Surplus Food Donation & NGO Connect**

FoodBridge is a full-stack **MERN** social-impact platform that solves everyday edible food waste from restaurants, hotels, hostels, caterers, event organizers, and individuals by connecting them directly with **admin-verified NGOs**.

**Problem:** Surplus meals often go unclaimed because donors don't know which NGOs are trustworthy and available nearby, pickup coordination is informal, deadlines are missed, and there is no reliable record of meals actually delivered.

**Solution:** FoodBridge provides one coordinated workflow — donors publish surplus food with safety details and pickup deadlines, verified NGOs discover and request food, schedule pickups, confirm collection and distribution, and admins verify NGOs, inspect audit logs, and track honest impact metrics.

---

## 2. Features and Functionality

### Role-Based Authentication & Security
- Separate **Donor**, **NGO**, and **Admin** login tabs with show/hide password toggle.
- Working **Forgot Password / Reset Password** flow using SHA-256 hashed, 15-minute expiring tokens.
- Indian **`+91`** mobile number formatting and validation on both frontend and backend Zod schemas.
- JWT authentication (`Authorization: Bearer <token>`), `bcryptjs` password hashing, and role-based middleware.

### Donor Features
- Broad `donor` role with `donorType` (`restaurant`, `hotel`, `hostel`, `event_organizer`, `caterer`, `individual`, `other`).
- **Optional event linking** — restaurants, hotels, hostels, and individuals can donate directly (`eventId: null`) without creating an event.
- Upload meal photos via **Multer** (JPG/PNG/WEBP ≤ 5 MB) with preparation time, pickup deadline, storage instructions, allergens, and freshness confirmation checkbox.
- Approve or reject incoming NGO requests, cancel donations, confirm handover, and receive in-app notifications (including non-duplicating expiry-soon alerts).

### NGO Features
- Register with organization details, registration number, daily capacity, and upload PDF/image verification documents.
- **NGO Verification Gate:** Unverified (`pending` / `rejected`) NGOs can browse donations and upload documents, **but are blocked (`403 Forbidden`)** from requesting food until approved by an Admin.
- Search and filter donations by keyword, city, food type, and status (including `expired` audit logs).
- Schedule pickups on approved requests, mark food collected, confirm community distribution with `beneficiariesCount`, and cancel if needed.

### Admin Features
- NGO Verification Center (`total`, `pending`, `verified`, `rejected` KPIs) with document inspection and mandatory rejection reason.
- Read-only oversight of all users, events, donations, and pickups.
- Immutable **Audit Logs** tracking verifications, rejections, expiries, cancellations, handovers, and password resets.

### Core Business Logic & Standout Features
- **Case 2 Status Synchronization:** Rejecting or cancelling a request recalculates `donation.status` cleanly from remaining active requests and `pickupDeadline` (`completed > collected > approved > expired > requested > available`).
- **Non-Blind Conditional Auto-Reject:** Approving one NGO blocks a second approval (`409 Conflict`) while keeping competing requests `pending` as backups; auto-rejection triggers only on hard criteria failures (deadline passed, unverified NGO, quantity exceeded, donation completed/cancelled).
- **Expired Donation Accountability:** Past-deadline donations stay visible as `expired` rather than being hidden or deleted.
- **Honest Donation Impact Dashboard:** Sums **only `completed` requests** (`requestedQuantity`, never posted `donation.quantity`) and `distributed` pickups (`beneficiariesCount`), visualized with Recharts and enhanced with full accessibility polish.

---

## 3. Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 4, React Router 6, Axios, Recharts, Lucide React |
| **Backend** | Node.js 20+, Express 4 (ES Modules), Mongoose 8, Zod, Multer, JWT, bcryptjs, Helmet, CORS, Morgan |
| **Database** | MongoDB / MongoDB Atlas (`7` collections) |
| **Testing** | Node built-in test runner (`node --test`) against isolated `foodbridge_test` DB (`11/11` passing) |
| **Deployment** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |
| **AI Tooling** | Code0 VS Code Extension (`frigga.code0`) |

---

## 4. Application Architecture

FoodBridge follows a clean layered architecture separating routing, middleware, HTTP handlers, business logic, and data models:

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

### Database Collections (`foodbridge`)
- `users` — Donors (`donorType`), NGOs (`ngoVerification` + `documentUrls`), Admins, `location`, hashed password & reset token fields
- `events` — Optional event groupings
- `donations` — Surplus listings (`donorId`, optional `eventId`, `foodSafety`, `imageUrl`, `statusHistory`)
- `requests` — NGO claims (`donationId`, `ngoId`, `donorId`, `requestedQuantity`, `autoRejected`, `statusHistory`)
- `pickups` — Logistics lifecycle (`scheduled` → `collected` → `handed_over` → `distributed`, `beneficiariesCount`)
- `notifications` — In-app alerts and non-duplicating `expiry_alert` notifications
- `auditlogs` — Immutable accountability log of critical admin and system events

### Project Structure
```text
FoodBridge/
├── client/      # React + Vite + Tailwind + Recharts (vercel.json for SPA routing)
├── server/      # Express + Mongoose + Zod + Multer + services/ + tests/api.test.js
└── docs/        # Postman collection, Deployment Guide, Viva/PPT Guide, Submission Document
```

---

## 5. Setup and Installation Instructions

### Prerequisites
- Node.js `v20+` and npm `v10+`
- Local MongoDB 7+ (via MongoDB Compass) or a MongoDB Atlas URI

### Clone & Install Dependencies
```bash
git clone https://github.com/chandana26-cmd/FoodBridge.git
cd FoodBridge

# Backend dependencies
cd server
npm install

# Frontend dependencies
cd ../client
npm install
```

### Configure Environment Variables
Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/foodbridge
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

---

## 6. Instructions to Run the Application

Open **two terminals** from the project root:

### Terminal 1 — Seed Database & Start Backend
```bash
cd server
npm run seed    # Populates demo accounts & all 7 collections
npm run dev     # Starts Express API on http://localhost:5000
```
*(Run `npm test` to execute all **11 automated integration tests** safely against an isolated `foodbridge_test` database.)*

### Terminal 2 — Start Frontend
```bash
cd client
npm run dev     # Starts Vite dev server on http://localhost:5173
```

Open `http://localhost:5173` in your browser (local dev only), or visit the live deployment at [https://food-bridge-gold-theta.vercel.app](https://food-bridge-gold-theta.vercel.app).

### Seeded Demo Accounts (Development/Demo Only)
| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@foodbridge.org` | `Admin@123` |
| **Donor (Restaurant)** | `kitchen@spicegarden.in` | `Donor@123` |
| **Donor (Event)** | `organizer@techfest.edu` | `Donor@123` |
| **NGO (Verified)** | `greenhope@ngo.org` | `Ngo@123` |
| **NGO (Pending)** | `caremeals@ngo.org` | `Ngo@123` |
| **NGO (Rejected)** | `helphands@ngo.org` | `Ngo@123` |

---

## 7. Screenshots or Short Demonstration

### Live Interactive Demonstration
- **Live App (Vercel):** [https://food-bridge-gold-theta.vercel.app](https://food-bridge-gold-theta.vercel.app)
- **Landing Page:** [https://food-bridge-gold-theta.vercel.app/landing](https://food-bridge-gold-theta.vercel.app/landing)
- **Register (`+91` format):** [https://food-bridge-gold-theta.vercel.app/register](https://food-bridge-gold-theta.vercel.app/register)
- **Backend Health Check (Render):** [https://foodbridge-ymvu.onrender.com/api/health](https://foodbridge-ymvu.onrender.com/api/health)
- **Postman Collection:** [docs/FoodBridge.postman_collection.json](https://github.com/chandana26-cmd/FoodBridge/blob/main/docs/FoodBridge.postman_collection.json) (8 folders, 30 requests)
- **Deployment Guide:** [docs/DEPLOYMENT.md](https://github.com/chandana26-cmd/FoodBridge/blob/main/docs/DEPLOYMENT.md)
- **Viva & PPT Guide:** [docs/VIVA_AND_PPT_GUIDE.md](https://github.com/chandana26-cmd/FoodBridge/blob/main/docs/VIVA_AND_PPT_GUIDE.md)

### CodeZero (`frigga.code0`) VS Code Evidence Screenshots

All 5 screenshot files are stored in [`docs/screenshots/`](https://github.com/chandana26-cmd/FoodBridge/tree/main/docs/screenshots):

1. **Explore FoodBridge Codebase Overview**
   ![CodeZero Codebase Overview](./screenshots/code0-01-codebase-overview.jpg)

2. **Architecture & Lifecycle Walkthrough (`syncDonationStatus`)**
   ![CodeZero Architecture & Lifecycle Walkthrough](./screenshots/code0-02-architecture-lifecycle.jpg)

3. **Activity 3 — Missing Edge-Case Integration Tests (`api.test.js`)**
   ![CodeZero Test Gap Analysis](./screenshots/code0-03-test-gap-analysis.jpg)

4. **Activity 4 — Impact Metrics Aggregation Verification (`dashboardController.js`)**
   ![CodeZero Impact Aggregation Verification](./screenshots/code0-04-impact-aggregation.jpg)

5. **Activity 5 — `ImpactDashboardPage.jsx` Responsive & Accessibility Review**
   ![CodeZero Frontend Accessibility Review](./screenshots/code0-05-accessibility-review.jpg)

---

## 8. AI Development Experience — How I Used Code0

I installed and used the **Code0 VS Code Extension (`frigga.code0`)** directly inside VS Code during architecture review, security auditing, test expansion, aggregation verification, and frontend accessibility polish.

Rather than blindly copying AI suggestions, I followed a strict **verify-before-accept** workflow:
- Cross-checked every file and line reference Code0 cited against the actual source code.
- Rejected **false positives** and unnecessary edits with clear technical reasoning.
- Fixed real bugs in suggested test snippets before running them through `npm test`.
- Confirmed every accepted code change passed both the `11/11` backend integration test suite and `vite build`.

---

## 9. Five Specific Tasks Where I Used Code0

### Task 1 — Architecture & Lifecycle Walkthrough (`donationService.js`, `pickupService.js`)
- **How Code0 helped:** Mapped `syncDonationStatus()`'s priority order (`completed > collected > approved > expired > requested > available`), traced Case 2 backup-request recovery, and flagged potential edge cases (concurrent approval race, shortcut endpoints bypassing `Pickup`, lazy expiry checks).
- **What I independently verified:** Checked every caller of `markExpiredDonations()` and caught an understatement — it runs on `listDonations`, `getDonationById`, `listEvents`, `listRequests`, `createRequest`, and `getImpactDashboard` (not only `listRequests`/`createRequest`). Confirmed the real architectural limits for documentation.
- **Final outcome:** Clear lifecycle verification and accurate Known Limitations section.

### Task 2 — Auth & Axios Security Review (`client/src/services/api.js`, `server/src/controllers/authController.js`)
- **How Code0 helped:** Flagged the Axios response interceptor and SHA-256 reset-token hashing as potential security/error-handling concerns.
- **What I independently verified:** Caught **3 false positives**: (1) attaching `error.friendlyMessage` preserves `error.response.data`/`status` (and Code0's before/after snippets were identical); (2) backend tests call Express via `fetch()`, not the client Axios interceptor; (3) SHA-256 on a 128-bit random reset token (`crypto.randomBytes(16)`) is safe for indexed DB lookup, whereas user passwords use `bcrypt`.
- **Final outcome:** Prevented unnecessary code churn and documented sound security reasoning.

### Task 3 — Integration Test Gap Analysis (`server/tests/api.test.js`)
- **How Code0 helped:** Audited all 8 existing tests against controllers/services and identified 3 missing edge-case tests: (a) donation cancellation cascade on `approved` + `pending` requests, (b) pickup scheduling & transition ordering guards, and (c) duplicate active-request guard + re-request after rejection/cancellation.
- **What I independently verified:** Caught two bugs in Code0's proposed snippets — all 3 reused `ids.donation` (already `completed` after Case 2) and Test #2 omitted the non-party `403` assertion line. Fixed both using fresh donations and adding the missing assertion.
- **Final outcome:** Expanded test suite from **8 → 11 passing integration tests** (`node --test` on isolated `foodbridge_test` DB).

### Task 4 — Impact Aggregation Verification (`server/src/controllers/dashboardController.js`)
- **How Code0 helped:** Audited all 8 request-derived MongoDB aggregations and verified every one filters strictly on `{ status: 'completed' }` and sums `requestedQuantity` (never posted `donation.quantity`).
- **What I independently verified:** Cross-checked against the Case 2 test (`50` servings counted, not posted `60`) and confirmed `beneficiariesReached` derives from `Pickup.status === 'distributed'`. Documented subtle edge cases (`completedAt: null` chart gap and claimed vs. beneficiary bases).
- **Final outcome:** Confirmed accuracy and honesty of all Impact Dashboard KPIs.

### Task 5 — Frontend Accessibility & Resilience Review (`client/src/pages/ImpactDashboardPage.jsx`)
- **How Code0 helped:** Identified missing ARIA labels on charts, unguarded destructuring on empty API responses, no Retry button on error state, missing `role="status"` / low-contrast empty states, missing `scope="col"` table headers, and fixed mobile chart heights.
- **What I independently verified:** Inspected the actual JSX and confirmed those gaps, then applied all 5 localized fixes plus a Retry button, semantic `<ol>` ranked list, and AreaChart tooltip formatters.
- **Final outcome:** Rebuilt cleanly via `vite build` (`0` errors) with significantly better mobile and screen-reader usability.

---

## Known Limitations & Future Improvements
- **Upload persistence:** Multer stores files on local disk (`server/uploads/`), which resets on ephemeral free-tier Render restarts (upgrade path: Cloudinary / AWS S3).
- **Email delivery:** Forgot-password returns an in-app dev code outside production until SMTP (Resend / Brevo / Nodemailer) is wired.
- **Concurrent approvals:** Single-approved-NGO check (`findOne` + `save`) can be hardened with a MongoDB transaction or partial unique index.
- **Background expiry sweeps:** Currently runs lazily on API reads rather than via a scheduled cron job.
- **Shortcut request endpoints:** `requestController.markCollected` / `confirmComplete` can update status without creating a `Pickup` record (the UI uses `/api/pickups`).
- **Food safety disclaimer:** FoodBridge records preparation/storage/best-before/allergen details but does **not** automatically certify food as safe.
- **Frontend unit tests:** Component tests (Vitest + React Testing Library) are planned future work.
