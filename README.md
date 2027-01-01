# FoodBridge — Surplus Food Donation & NGO Connect

**Tagline:** *Don't Waste Food. Share Hope.*

A full-stack **MERN** social-impact application connecting **Donors** (restaurants, hotels, hostels, caterers, event organizers, and individuals) with **verified NGOs** to rescue surplus food safely, track pickups through distribution, and measure verified community impact.

## Key Features

1. **Public Landing Page & Food Safety Notice**
   - Explains all 3 roles and the pickup-to-distribution flow.
   - Explicit disclaimer: FoodBridge records preparation time, storage instructions, best-before deadlines, and allergens — it does **not** automatically certify food as safe.

2. **Three Role-Based Portals (JWT + bcrypt + Zod + RBAC)**
   - **Donor (`donor`):** Any surplus food source (`donorType`: `restaurant`, `hotel`, `hostel`, `event_organizer`, `caterer`, `individual`, `other`). **Event linking is optional** (`eventId` can be `null`). Upload meal photos, manage requests, and confirm handover.
   - **NGO Partner (`ngo`):** Browse by city/area, food type, and status (including `expired`). Upload PDF/image verification documents. Only **admin-verified NGOs** can request food (`requireVerifiedNGO` middleware). Schedule pickups, mark collected, and confirm distribution with beneficiary count.
   - **Admin (`admin`):** Review NGO applications & uploaded documents, approve/reject with reason, inspect all users/events/donations/pickups, and view immutable **Audit Logs**.

3. **Core Business Rules**
   - **Conditional Auto-Reject Only:** Requests auto-reject only when hard criteria fail (deadline passed, unverified NGO, quantity exceeded, donation completed/cancelled).
   - **Competing Requests Stay Pending:** Approving one NGO blocks approving a second (`409 Conflict`) without blindly rejecting backup requests.
   - **Case 2 Status Sync (`server/src/services/donationService.js`):** Rejecting/cancelling a request recalculates `donation.status` from remaining active requests + `pickupDeadline`.
   - **Expired Donations Audit Log:** Past-deadline donations stay visible as `expired` rather than being hidden.
   - **Non-Duplicating Expiry Alerts:** `checkExpiringSoonAlerts()` notifies donors within 2 hours of deadline once per donation.
   - **Honest Impact Analytics:** Sums **only `completed` requests** (`requestedQuantity`) and `distributed` pickups (`beneficiariesCount`).

## MongoDB Collections (`foodbridge`)

| Collection | Purpose |
| --- | --- |
| `users` | Donors (`donorType`), NGOs (`ngoVerification` + `documentUrls`), Admins, `location` |
| `events` | Optional event groupings (tech fests, weddings, conferences) |
| `donations` | Surplus food listings (`donorId`, optional `eventId`, `imageUrl`, `foodSafety`, `statusHistory`) |
| `requests` | NGO requests (`donationId`, `ngoId`, `donorId`, `requestedQuantity`, `autoRejected`) |
| `pickups` | Logistics lifecycle (`scheduled` → `collected` → `handed_over` → `distributed`, `beneficiariesCount`) |
| `notifications` | In-app alerts for requests, approvals, pickups, expiry alerts, and verification updates |
| `auditlogs` | Immutable accountability log for critical admin and system actions |

## Architecture

```text
Frontend (React + Vite + Tailwind + Recharts + Axios)
    │
    ▼  (/api proxy + /uploads proxy)
Backend (Node.js + Express)
  ├── Routes       → HTTP endpoint definitions
  ├── Middleware   → JWT auth, RBAC, verified-NGO gate, Zod validation, Multer uploads
  ├── Controllers  → Thin request/response handlers
  ├── Services     → Business logic (donationService, pickupService, notificationService, auditService)
  └── Models       → Mongoose schemas (MongoDB)
```

## Quick Start (Windows PowerShell + Local MongoDB Compass)

### 1. Backend
```powershell
cd c:\Internship_task\server
npm install
npm run seed    # Seeds all 7 collections in 127.0.0.1/foodbridge
npm run dev     # Starts Express API on http://localhost:5000
```

### 2. Frontend
```powershell
cd c:\Internship_task\client
npm install
npm run dev     # Starts Vite dev server on http://localhost:5173
```

Open **http://localhost:5173** to view the Landing Page.

## Demo Accounts

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Admin** | `admin@foodbridge.org` | `Admin@123` | NGO docs, Audit Logs, Impact |
| **Donor (Restaurant)** | `kitchen@spicegarden.in` | `Donor@123` | Direct surplus (`eventId: null`) |
| **Donor (Event)** | `organizer@techfest.edu` | `Donor@123` | Event-linked + 2 pending requests |
| **NGO (Verified 1)** | `greenhope@ngo.org` | `Ngo@123` | Browse, request, pickup, distribute |
| **NGO (Verified 2)** | `annadaan@ngo.org` | `Ngo@123` | Has scheduled pickup |
| **NGO (Pending)** | `caremeals@ngo.org` | `Ngo@123` | Can browse & upload docs; blocked from requesting |
| **NGO (Rejected)** | `helphands@ngo.org` | `Ngo@123` | Can view reason & resubmit |

## Production Notes (MongoDB Atlas)
When deploying online, swap only `MONGO_URI` in the backend environment:
```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/foodbridge
```
Set `VITE_API_URL` on the frontend host to your deployed backend URL + `/api`.
