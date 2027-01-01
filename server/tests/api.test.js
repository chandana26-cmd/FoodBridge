import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import { connectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Event } from '../src/models/Event.js';
import { Donation } from '../src/models/Donation.js';
import { Request } from '../src/models/Request.js';
import { Pickup } from '../src/models/Pickup.js';
import { Notification } from '../src/models/Notification.js';
import { AuditLog } from '../src/models/AuditLog.js';

// Always run against a dedicated test DB so seeded Compass data is never modified.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'foodbridge_test_secret_key';
const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/foodbridge_test';

let server;
let baseUrl;
let tokens = {};
let ids = {};
const tempFiles = [];

async function api(route, { method = 'GET', body = null, token = null } = {}) {
  const headers = {};
  if (body !== null) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, data: json };
}

before(async () => {
  await connectDB(TEST_MONGO_URI);
  await mongoose.connection.dropDatabase();

  const pw = await bcrypt.hash('Test@123', 10);

  await User.create({
    name: 'Test Admin',
    email: 'admin@test.org',
    passwordHash: pw,
    role: 'admin',
  });

  await User.create({
    name: 'Bistro Donor',
    email: 'bistro@test.org',
    passwordHash: pw,
    role: 'donor',
    donorType: 'restaurant',
    organizationName: 'Bistro Kitchen',
    location: { city: 'Hyderabad', area: 'Banjara Hills' },
  });

  const pendingNgo = await User.create({
    name: 'Pending Care',
    email: 'pending@test.org',
    passwordHash: pw,
    role: 'ngo',
    organizationName: 'Pending Care NGO',
    ngoVerification: {
      status: 'pending',
      registrationNumber: 'TEST-PENDING-01',
      submittedAt: new Date(),
    },
  });
  ids.pendingNgo = String(pendingNgo._id);

  await User.create({
    name: 'Verified Hope',
    email: 'ngo1@test.org',
    passwordHash: pw,
    role: 'ngo',
    organizationName: 'Verified Hope NGO',
    ngoVerification: {
      status: 'verified',
      registrationNumber: 'TEST-VER-01',
      submittedAt: new Date(),
    },
  });

  await User.create({
    name: 'Verified Seva',
    email: 'ngo2@test.org',
    passwordHash: pw,
    role: 'ngo',
    organizationName: 'Verified Seva NGO',
    ngoVerification: {
      status: 'verified',
      registrationNumber: 'TEST-VER-02',
      submittedAt: new Date(),
    },
  });

  server = http.createServer(createApp());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  for (const [key, email] of [
    ['admin', 'admin@test.org'],
    ['donor', 'bistro@test.org'],
    ['pendingNgo', 'pending@test.org'],
    ['ngo1', 'ngo1@test.org'],
    ['ngo2', 'ngo2@test.org'],
  ]) {
    const r = await api('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'Test@123' },
    });
    assert.equal(r.status, 200);
    tokens[key] = r.data.data.token;
  }
});

after(async () => {
  for (const f of tempFiles) {
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
  await mongoose.connection.dropDatabase();
  if (server) server.close();
  await mongoose.disconnect();
});

describe('FoodBridge API Integration Suite', () => {
  it('returns 200 on health check and 400 on malformed JSON', async () => {
    const health = await api('/api/health');
    assert.equal(health.status, 200);

    const badJson = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad json',
    });
    assert.equal(badJson.status, 400);
    const json = await badJson.json();
    assert.equal(json.message, 'Invalid JSON payload in request body.');
  });

  it('rejects invalid payloads via Zod and invalid Mongo IDs', async () => {
    const badDonation = await api('/api/donations', {
      method: 'POST',
      token: tokens.donor,
      body: { foodName: '', quantity: -10 },
    });
    assert.equal(badDonation.status, 400);
    assert.ok(Array.isArray(badDonation.data.details));

    const badId = await api('/api/donations/not-an-object-id', {
      token: tokens.donor,
    });
    assert.equal(badId.status, 400);
  });

  it('enforces RBAC and blocks unverified NGO from requesting food', async () => {
    const now = Date.now();
    const created = await api('/api/donations', {
      method: 'POST',
      token: tokens.donor,
      body: {
        foodName: 'Direct Surplus Pulao',
        foodType: 'vegetarian',
        quantity: 60,
        preparedAt: new Date(now - 3600000).toISOString(),
        pickupDeadline: new Date(now + 6 * 3600000).toISOString(),
        location: 'Bistro Rear Gate',
        city: 'Hyderabad',
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.data.donation.eventId, null);
    ids.donation = created.data.data.donation._id;

    // Pending NGO can browse, cannot request, cannot access admin endpoints
    const browse = await api('/api/donations', { token: tokens.pendingNgo });
    assert.equal(browse.status, 200);
    assert.equal(browse.data.data.donations.length, 1);

    const blocked = await api('/api/requests', {
      method: 'POST',
      token: tokens.pendingNgo,
      body: { donationId: ids.donation, requestedQuantity: 20 },
    });
    assert.equal(blocked.status, 403);

    const adminBlocked = await api('/api/admin/audit-logs', { token: tokens.pendingNgo });
    assert.equal(adminBlocked.status, 403);
  });

  it('allows admin to reject with reason and then verify NGO with audit logs', async () => {
    const missingReason = await api(`/api/admin/ngos/${ids.pendingNgo}/verify`, {
      method: 'PATCH',
      token: tokens.admin,
      body: { action: 'reject', rejectionReason: '' },
    });
    assert.equal(missingReason.status, 400);

    const rejectRes = await api(`/api/admin/ngos/${ids.pendingNgo}/verify`, {
      method: 'PATCH',
      token: tokens.admin,
      body: { action: 'reject', rejectionReason: 'Missing registration scan' },
    });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.data.data.ngo.ngoVerification.status, 'rejected');

    const approveRes = await api(`/api/admin/ngos/${ids.pendingNgo}/verify`, {
      method: 'PATCH',
      token: tokens.admin,
      body: { action: 'approve' },
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.data.data.ngo.ngoVerification.status, 'verified');

    const audits = await api('/api/admin/audit-logs', { token: tokens.admin });
    assert.equal(audits.status, 200);
    assert.ok(audits.data.data.logs.some((l) => l.action === 'NGO_VERIFIED'));
  });

  it('implements Case 2 status sync and non-blind conditional auto-reject', async () => {
    const r1 = await api('/api/requests', {
      method: 'POST',
      token: tokens.ngo1,
      body: { donationId: ids.donation, requestedQuantity: 45 },
    });
    assert.equal(r1.status, 201);
    const r1Id = r1.data.data.request._id;

    const r2 = await api('/api/requests', {
      method: 'POST',
      token: tokens.ngo2,
      body: { donationId: ids.donation, requestedQuantity: 50 },
    });
    assert.equal(r2.status, 201);
    const r2Id = r2.data.data.request._id;

    // Approve r1 -> 200, approve r2 -> 409 and stays pending (NOT blindly rejected)
    assert.equal(
      (await api(`/api/requests/${r1Id}/approve`, { method: 'PATCH', token: tokens.donor })).status,
      200
    );
    const conflict = await api(`/api/requests/${r2Id}/approve`, {
      method: 'PATCH',
      token: tokens.donor,
    });
    assert.equal(conflict.status, 409);

    const listAfterConflict = await api(`/api/requests?donationId=${ids.donation}`, {
      token: tokens.donor,
    });
    const r2Check = listAfterConflict.data.data.requests.find((r) => r._id === r2Id);
    assert.equal(r2Check.status, 'pending');

    // r1 cancels -> donation returns to 'requested' (Case 2!)
    const cancelled = await api(`/api/requests/${r1Id}/cancel`, {
      method: 'PATCH',
      token: tokens.ngo1,
      body: { reason: 'Vehicle issue' },
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.data.data.donationStatus, 'requested');

    // Approve backup r2 and run full Pickup -> Distribution lifecycle
    assert.equal(
      (await api(`/api/requests/${r2Id}/approve`, { method: 'PATCH', token: tokens.donor })).status,
      200
    );

    const pickupRes = await api('/api/pickups', {
      method: 'POST',
      token: tokens.ngo2,
      body: {
        requestId: r2Id,
        scheduledPickupTime: new Date(Date.now() + 30 * 60000).toISOString(),
        vehicleInfo: 'Van 01',
      },
    });
    assert.equal(pickupRes.status, 201);
    const pickupId = pickupRes.data.data.pickup._id;

    assert.equal(
      (await api(`/api/pickups/${pickupId}/collected`, { method: 'PATCH', token: tokens.ngo2 })).status,
      200
    );
    assert.equal(
      (await api(`/api/pickups/${pickupId}/handover`, { method: 'PATCH', token: tokens.donor })).status,
      200
    );
    assert.equal(
      (
        await api(`/api/pickups/${pickupId}/distribute`, {
          method: 'PATCH',
          token: tokens.ngo2,
          body: { beneficiariesCount: 48, distributionNotes: 'Shelter dinner' },
        })
      ).status,
      200
    );

    // Impact counts ONLY completed requestedQuantity (50, not posted 60!)
    const impact = await api('/api/dashboard/impact', { token: tokens.admin });
    assert.equal(impact.data.data.metrics.foodServingsDonated, 50);
    assert.equal(impact.data.data.metrics.beneficiariesReached, 48);
  });

  it('logs expired donations and creates non-duplicating expiry-soon alerts', async () => {
    const donor = await User.findOne({ email: 'bistro@test.org' });
    const now = Date.now();

    // Past deadline donation -> auto-marked expired on read
    await Donation.create({
      donorId: donor._id,
      foodName: 'Expired Pastries',
      foodType: 'vegetarian',
      quantity: 15,
      preparedAt: new Date(now - 5 * 3600000),
      pickupDeadline: new Date(now - 60000),
      location: 'Bistro',
    });

    const list = await api('/api/donations', { token: tokens.admin });
    assert.ok(list.data.data.donations.some((d) => d.status === 'expired'));

    // Soon-expiring donation -> 1 alert, 0 duplicates
    await Donation.create({
      donorId: donor._id,
      foodName: 'Soon Expiring Curry',
      foodType: 'vegetarian',
      quantity: 20,
      preparedAt: new Date(now - 3600000),
      pickupDeadline: new Date(now + 30 * 60000),
      location: 'Bistro',
    });

    const first = await api('/api/notifications/check-expiry', {
      method: 'POST',
      token: tokens.donor,
      body: { windowMinutes: 120 },
    });
    assert.equal(first.data.data.alertsCreated, 1);

    const second = await api('/api/notifications/check-expiry', {
      method: 'POST',
      token: tokens.donor,
      body: { windowMinutes: 120 },
    });
    assert.equal(second.data.data.alertsCreated, 0);
  });

  it('validates Multer food image upload and rejects invalid MIME types', async () => {
    const pngBytes = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const fd = new FormData();
    fd.append('image', new Blob([pngBytes], { type: 'image/png' }), 'test.png');

    const okRes = await fetch(`${baseUrl}/api/uploads/food-image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokens.donor}` },
      body: fd,
    });
    assert.equal(okRes.status, 201);
    const okJson = await okRes.json();
    tempFiles.push(path.resolve('uploads/food', okJson.data.filename));

    const badFd = new FormData();
    badFd.append('image', new Blob(['text'], { type: 'text/plain' }), 'bad.txt');
    const badRes = await fetch(`${baseUrl}/api/uploads/food-image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokens.donor}` },
      body: badFd,
    });
    assert.equal(badRes.status, 400);
  });

  it('supports forgot-password and reset-password with hashed expiring tokens', async () => {
    const reqReset = await api('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: 'bistro@test.org' },
    });
    assert.equal(reqReset.status, 200);
    const devToken = reqReset.data.data.devResetToken;
    assert.ok(devToken, 'devResetToken should be returned outside production');

    // Invalid token must fail
    const badReset = await api('/api/auth/reset-password', {
      method: 'POST',
      body: { token: 'invalid-token-value', password: 'NewPassword123' },
    });
    assert.equal(badReset.status, 400);

    // Valid token succeeds
    const goodReset = await api('/api/auth/reset-password', {
      method: 'POST',
      body: { token: devToken, password: 'NewPassword123' },
    });
    assert.equal(goodReset.status, 200);

    // Login with new password succeeds; old fails
    assert.equal(
      (await api('/api/auth/login', { method: 'POST', body: { email: 'bistro@test.org', password: 'Test@123' } })).status,
      401
    );
    assert.equal(
      (await api('/api/auth/login', { method: 'POST', body: { email: 'bistro@test.org', password: 'NewPassword123' } })).status,
      200
    );
  });

  // --- Added from Code0 Activity 3 review (with isolated fresh donations + fixed 403 assertion) ---
  it('cancels donation: auto-rejects approved AND pending requests and blocks new requests', async () => {
    const now = Date.now();
    const dRes = await api('/api/donations', {
      method: 'POST',
      token: tokens.donor,
      body: {
        foodName: 'Cancel Cascade Test',
        foodType: 'vegetarian',
        quantity: 60,
        preparedAt: new Date(now - 3600000).toISOString(),
        pickupDeadline: new Date(now + 6 * 3600000).toISOString(),
        location: 'Bistro Rear Gate',
        city: 'Hyderabad',
      },
    });
    assert.equal(dRes.status, 201);
    const donId = dRes.data.data.donation._id;

    const r1 = await api('/api/requests', {
      method: 'POST',
      token: tokens.ngo1,
      body: { donationId: donId, requestedQuantity: 45 },
    });
    const r2 = await api('/api/requests', {
      method: 'POST',
      token: tokens.ngo2,
      body: { donationId: donId, requestedQuantity: 50 },
    });
    const r1Id = r1.data.data.request._id;
    const r2Id = r2.data.data.request._id;

    assert.equal(
      (await api(`/api/requests/${r1Id}/approve`, { method: 'PATCH', token: tokens.donor })).status,
      200
    );

    const cancelled = await api(`/api/donations/${donId}/cancel`, {
      method: 'PATCH',
      token: tokens.donor,
      body: { reason: 'Kitchen closed' },
    });
    assert.equal(cancelled.status, 200);

    const list = await api(`/api/requests?donationId=${donId}`, { token: tokens.donor });
    const r1Check = list.data.data.requests.find((r) => r._id === r1Id);
    const r2Check = list.data.data.requests.find((r) => r._id === r2Id);
    assert.equal(r1Check.status, 'rejected');
    assert.equal(r2Check.status, 'rejected');
    assert.equal(r1Check.autoRejected, true);
    assert.equal(r2Check.autoRejected, true);

    const again = await api('/api/requests', {
      method: 'POST',
      token: tokens.ngo1,
      body: { donationId: donId, requestedQuantity: 10 },
    });
    assert.equal(again.status, 400);
  });

  it('enforces pickup scheduling rules and transition ordering guards', async () => {
    const now = Date.now();
    const dRes = await api('/api/donations', {
      method: 'POST',
      token: tokens.donor,
      body: {
        foodName: 'Pickup Guards Test',
        foodType: 'vegetarian',
        quantity: 30,
        preparedAt: new Date(now - 3600000).toISOString(),
        pickupDeadline: new Date(now + 6 * 3600000).toISOString(),
        location: 'Test Gate',
        city: 'Hyderabad',
      },
    });
    assert.equal(dRes.status, 201);
    const donId = dRes.data.data.donation._id;

    const r = await api('/api/requests', {
      method: 'POST',
      token: tokens.ngo1,
      body: { donationId: donId, requestedQuantity: 20 },
    });
    const rId = r.data.data.request._id;

    // Schedule before approval -> 400
    assert.equal(
      (
        await api('/api/pickups', {
          method: 'POST',
          token: tokens.ngo1,
          body: {
            requestId: rId,
            scheduledPickupTime: new Date(now + 30 * 60000).toISOString(),
          },
        })
      ).status,
      400
    );

    assert.equal(
      (await api(`/api/requests/${rId}/approve`, { method: 'PATCH', token: tokens.donor })).status,
      200
    );

    // Schedule after pickupDeadline -> 400
    assert.equal(
      (
        await api('/api/pickups', {
          method: 'POST',
          token: tokens.ngo1,
          body: {
            requestId: rId,
            scheduledPickupTime: new Date(now + 24 * 3600000).toISOString(),
          },
        })
      ).status,
      400
    );

    // Non-party NGO scheduling -> 403
    assert.equal(
      (
        await api('/api/pickups', {
          method: 'POST',
          token: tokens.ngo2,
          body: {
            requestId: rId,
            scheduledPickupTime: new Date(now + 30 * 60000).toISOString(),
          },
        })
      ).status,
      403
    );

    const p = await api('/api/pickups', {
      method: 'POST',
      token: tokens.ngo1,
      body: {
        requestId: rId,
        scheduledPickupTime: new Date(now + 30 * 60000).toISOString(),
      },
    });
    assert.equal(p.status, 201);
    const pid = p.data.data.pickup._id;

    // Handover before collected -> 400; distribute before handed_over -> 400
    assert.equal(
      (await api(`/api/pickups/${pid}/handover`, { method: 'PATCH', token: tokens.donor })).status,
      400
    );
    assert.equal(
      (
        await api(`/api/pickups/${pid}/distribute`, {
          method: 'PATCH',
          token: tokens.ngo1,
          body: { beneficiariesCount: 20 },
        })
      ).status,
      400
    );
    // Wrong actors on collected -> 403
    assert.equal(
      (await api(`/api/pickups/${pid}/collected`, { method: 'PATCH', token: tokens.donor })).status,
      403
    );
    assert.equal(
      (await api(`/api/pickups/${pid}/collected`, { method: 'PATCH', token: tokens.ngo2 })).status,
      403
    );
    assert.equal(
      (await api(`/api/pickups/${pid}/collected`, { method: 'PATCH', token: tokens.ngo1 })).status,
      200
    );
    // Collected twice -> 400
    assert.equal(
      (await api(`/api/pickups/${pid}/collected`, { method: 'PATCH', token: tokens.ngo1 })).status,
      400
    );
    assert.equal(
      (await api(`/api/pickups/${pid}/handover`, { method: 'PATCH', token: tokens.donor })).status,
      200
    );
    // Distribute by donor -> 403; by assigned NGO -> 200
    assert.equal(
      (
        await api(`/api/pickups/${pid}/distribute`, {
          method: 'PATCH',
          token: tokens.donor,
          body: { beneficiariesCount: 20 },
        })
      ).status,
      403
    );
    assert.equal(
      (
        await api(`/api/pickups/${pid}/distribute`, {
          method: 'PATCH',
          token: tokens.ngo1,
          body: { beneficiariesCount: 20 },
        })
      ).status,
      200
    );
  });

  it('blocks duplicate active requests per NGO but allows re-request after rejection or cancellation', async () => {
    const now = Date.now();
    const dRes = await api('/api/donations', {
      method: 'POST',
      token: tokens.donor,
      body: {
        foodName: 'Duplicate Request Guard Test',
        foodType: 'vegetarian',
        quantity: 40,
        preparedAt: new Date(now - 3600000).toISOString(),
        pickupDeadline: new Date(now + 6 * 3600000).toISOString(),
        location: 'Test Gate',
        city: 'Hyderabad',
      },
    });
    assert.equal(dRes.status, 201);
    const donId = dRes.data.data.donation._id;

    const first = await api('/api/requests', {
      method: 'POST',
      token: tokens.ngo1,
      body: { donationId: donId, requestedQuantity: 20 },
    });
    assert.equal(first.status, 201);

    // Same NGO duplicate active request -> 409
    const dup = await api('/api/requests', {
      method: 'POST',
      token: tokens.ngo1,
      body: { donationId: donId, requestedQuantity: 30 },
    });
    assert.equal(dup.status, 409);

    // Different NGO may still request (per-NGO scope)
    const other = await api('/api/requests', {
      method: 'POST',
      token: tokens.ngo2,
      body: { donationId: donId, requestedQuantity: 25 },
    });
    assert.equal(other.status, 201);

    // Reject then re-request -> allowed (201)
    const firstId = first.data.data.request._id;
    assert.equal(
      (
        await api(`/api/requests/${firstId}/reject`, {
          method: 'PATCH',
          token: tokens.donor,
          body: { reason: 'Too small' },
        })
      ).status,
      200
    );
    const retryAfterReject = await api('/api/requests', {
      method: 'POST',
      token: tokens.ngo1,
      body: { donationId: donId, requestedQuantity: 20 },
    });
    assert.equal(retryAfterReject.status, 201);

    // Cancel then re-request -> allowed (201)
    assert.equal(
      (
        await api(`/api/requests/${retryAfterReject.data.data.request._id}/cancel`, {
          method: 'PATCH',
          token: tokens.ngo1,
          body: { reason: 'Changed mind' },
        })
      ).status,
      200
    );
    const retryAfterCancel = await api('/api/requests', {
      method: 'POST',
      token: tokens.ngo1,
      body: { donationId: donId, requestedQuantity: 20 },
    });
    assert.equal(retryAfterCancel.status, 201);
  });
});
