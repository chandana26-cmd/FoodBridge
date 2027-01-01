# FoodBridge — PPT Outline & Viva Q&A Guide

## Part 1: 10-Slide PPT Outline

1. **Title Slide:** FoodBridge — Surplus Food Donation & NGO Connect (*"Don't Waste Food. Share Hope."*)
2. **Problem Statement:** Restaurants, hotels, hostels, caterers, and events waste edible meals because there's no trusted coordination or tracking channel with NGOs.
3. **Objectives & Scope:** Safe listing, document-verified NGOs, pickup-to-distribution lifecycle, honest impact analytics, full accountability logs.
4. **User Roles & RBAC:** Donor (`donorType`, optional event linking), Verified NGO, Admin.
5. **System Architecture:** React + Vite + Tailwind + Recharts → Express REST API (Routes → Middleware → Controllers → Services → Models) → MongoDB (7 collections).
6. **Database Design:** `users`, `events` (optional), `donations`, `requests`, `pickups`, `notifications`, `auditlogs` + how ObjectId references link them.
7. **Core Business Logic (Standout Slide!):**
   - Case 2 status sync (`donation.status` recalculated from active requests + deadline)
   - Conditional auto-reject (only on hard criteria failure; competing requests remain `pending` backups)
   - Expired donations preserved as audit logs + non-duplicating expiry-soon alerts
8. **Standout Features:** NGO Verification Gate (with PDF/image doc uploads) & Honest Donation Impact Dashboard (counts only completed handovers + beneficiaries reached).
9. **Testing & Security:** JWT + bcrypt + Zod validation + Multer MIME/size whitelisting + Helmet + `node --test` integration suite (7/7 passing on isolated `foodbridge_test` DB).
10. **Future Scope & Conclusion:** Cloud storage (S3/Cloudinary), live GPS/maps, email/SMS alerts via `notificationService.js`, automated cron expiry sweeps.

---

## Part 2: Top 12 Viva Questions & Strong Answers

**1. Why did you use a broad `donor` role with `donorType` instead of separate roles for restaurants, hotels, and hostels?**
> All food donors share the exact same permissions (publish donations, approve/reject requests, confirm handover). Modeling `donorType` as a field avoids duplicating role checks across routes and lets anyone donate directly with `eventId: null` without creating a fake event.

**2. Why did you separate `Pickup` from `Request` into two collections?**
> `Request` answers *"Can this NGO claim this donation?"* (approval state). `Pickup` answers *"When/how was it collected, handed over, and distributed to how many beneficiaries?"* Keeping them separate keeps documents focused, avoids bloating `Request`, and makes future delivery/GPS tracking modular.

**3. What happens if an unverified NGO logs in?**
> It can browse available donations and upload verification PDF/image documents, **but** our `requireVerifiedNGO` middleware blocks `POST /api/requests` with HTTP `403` until an Admin verifies the NGO.

**4. If 3 NGOs request the same donation and the donor approves NGO #1, why didn't you auto-reject NGO #2 and #3?**
> Under our conditional auto-reject rule, requests are auto-rejected **only when a hard criterion fails** (deadline expired, NGO unverified, quantity exceeded, or donation completed/cancelled). If NGO #1 is approved, NGO #2 and #3 stay `pending` as backups (trying to approve a second one returns `409 Conflict`). If NGO #1 cancels, the donation returns cleanly to `requested` and backups are immediately ready.

**5. Explain "Case 2" status synchronization.**
> Whenever a request is rejected or cancelled, `syncDonationStatus()` inspects *all* remaining requests plus `pickupDeadline`. Priority order: `completed` > `collected` > `approved` > `expired` (if past deadline) > `requested` (if any pending) > `available`. So rejecting one NGO never falsely marks the whole donation dead.

**6. Why keep expired donations instead of hiding or deleting them?**
> Keeping them visible with status `expired` creates an accountability log showing how much surplus food went unclaimed, which helps donors improve planning and admins measure rescue rate.

**7. When do meals count toward the Impact Dashboard?**
> Only when a handover is marked **completed** — and we sum **`requestedQuantity`** from `completed` requests (not the original posted quantity or pending/approved requests). Beneficiaries reached come from `distributed` pickups.

**8. Why did you choose Zod over `express-validator`?**
> Zod validates declaratively, coerces types automatically (e.g., `"50"` → `50`), strips unexpected fields, and returns structured `{ field, message }` errors. One reusable `validateBody(schema)` middleware keeps controllers clean and type-safe.

**9. Why add a `services/` layer between controllers and models?**
> Controllers handle HTTP (params, status codes, JSON responses). Services (`donationService`, `pickupService`, `notificationService`, `auditService`) hold reusable business logic so future cron jobs, email providers, or automated tests can call them without duplicating code.

**10. How did you secure file uploads with Multer?**
> Strict MIME-type allowlisting (`JPG/PNG/WEBP` for food photos, plus `PDF` for NGO docs), 5 MB size cap, random unique filenames (`timestamp + crypto.randomBytes`), error forwarding via a wrapper into the JSON `errorHandler`, and Helmet's `crossOriginResourcePolicy: 'cross-origin'`.

**11. How do you prevent duplicate expiry alerts?**
> Before creating an `expiry_alert` notification, `checkExpiringSoonAlerts()` checks `Notification.exists({ userId, type: 'expiry_alert', relatedModel: 'Donation', relatedId })`. Calling it repeatedly never spams the donor.

**12. How do you test the backend safely without deleting your demo data?**
> `npm test` runs Node's built-in test runner (`node --test`) against an isolated `foodbridge_test` database, drops it cleanly before and after, and deletes any temporary uploaded files — leaving `foodbridge` in MongoDB Compass completely untouched.
