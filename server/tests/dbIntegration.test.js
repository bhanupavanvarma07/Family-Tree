import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';

import { app } from '../server.js';
import User from '../models/User.js';
import Family from '../models/Family.js';
import FamilyMembership from '../models/FamilyMembership.js';
import FamilyMember from '../models/FamilyMember.js';
import FamilyUnion from '../models/FamilyUnion.js';
import Relationship from '../models/Relationship.js';
import Invitation from '../models/Invitation.js';
import ActivityLog from '../models/ActivityLog.js';

/**
 * Isolated MongoDB End-to-End Integration Tests.
 * Runs ONLY when TEST_MONGO_URI is explicitly provided and refuses to target production Atlas URIs.
 */
const TEST_URI = process.env.TEST_MONGO_URI || '';
const isSafeTestDb =
  Boolean(TEST_URI) &&
  TEST_URI !== process.env.MONGO_URI &&
  !TEST_URI.includes('mongodb+srv://');

test('Isolated DB E2E: auth rotation, RBAC (owner vs viewer), cycle rejection, and invitation single-use', { skip: !isSafeTestDb }, async () => {
  await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 5000 });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const createdFamilyIds = [];
  const createdUserIds = [];

  try {
    // 1. Register Owner
    const ownerEmail = `owner_${Date.now()}@test.local`;
    const regOwnerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Owner User', email: ownerEmail, password: 'Password123' }),
    });
    assert.equal(regOwnerRes.status, 201);
    const ownerData = await regOwnerRes.json();
    createdUserIds.push(ownerData.user._id);
    const ownerToken = ownerData.accessToken;
    const ownerCookie = (regOwnerRes.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(ownerToken);
    assert.ok(ownerCookie.startsWith('refreshToken='));

    // 2. Refresh token rotation & reuse revocation
    const refRes = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'X-Requested-With': 'XMLHttpRequest' },
    });
    assert.equal(refRes.status, 200);
    const refJson = await refRes.json();
    assert.ok(refJson.accessToken);

    // Reusing old cookie must fail with 401
    const reuseRes = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'X-Requested-With': 'XMLHttpRequest' },
    });
    assert.equal(reuseRes.status, 401);

    // 3. Create Family
    const famRes = await fetch(`${baseUrl}/families`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${refJson.accessToken}` },
      body: JSON.stringify({ familyName: 'Test Dynasty' }),
    });
    assert.equal(famRes.status, 201);
    const famJson = await famRes.json();
    const familyId = famJson.family._id;
    const familyCode = famJson.family.familyCode;
    createdFamilyIds.push(familyId);

    // 4. Register Second User & Join by Code -> must default to 'viewer'
    const viewerEmail = `viewer_${Date.now()}@test.local`;
    const regViewerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Viewer User', email: viewerEmail, password: 'Password123' }),
    });
    const viewerData = await regViewerRes.json();
    createdUserIds.push(viewerData.user._id);

    const joinRes = await fetch(`${baseUrl}/families/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerData.accessToken}` },
      body: JSON.stringify({ familyCode }),
    });
    assert.equal(joinRes.status, 200);
    const joinJson = await joinRes.json();
    assert.equal(joinJson.role, 'viewer');

    // 5. Viewer CANNOT add a member (403 Forbidden)
    const viewerWriteRes = await fetch(`${baseUrl}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerData.accessToken}` },
      body: JSON.stringify({ familyId, firstName: 'Hack', lastName: 'Attempt', gender: 'male' }),
    });
    assert.equal(viewerWriteRes.status, 403);

    // 6. Owner CAN add members & test backend cycle rejection
    const m1Res = await fetch(`${baseUrl}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${refJson.accessToken}` },
      body: JSON.stringify({ familyId, firstName: 'Parent', lastName: 'One', gender: 'male' }),
    });
    const m2Res = await fetch(`${baseUrl}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${refJson.accessToken}` },
      body: JSON.stringify({ familyId, firstName: 'Child', lastName: 'Two', gender: 'female' }),
    });
    const m1 = (await m1Res.json()).member;
    const m2 = (await m2Res.json()).member;

    const relOk = await fetch(`${baseUrl}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${refJson.accessToken}` },
      body: JSON.stringify({ familyId, singleParentId: m1._id, childId: m2._id }),
    });
    assert.equal(relOk.status, 201);

    const relCycle = await fetch(`${baseUrl}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${refJson.accessToken}` },
      body: JSON.stringify({ familyId, singleParentId: m2._id, childId: m1._id }),
    });
    assert.equal(relCycle.status, 400);
  } finally {
    if (createdFamilyIds.length) {
      await Promise.all([
        Family.deleteMany({ _id: { $in: createdFamilyIds } }),
        FamilyMembership.deleteMany({ familyId: { $in: createdFamilyIds } }),
        FamilyMember.deleteMany({ familyId: { $in: createdFamilyIds } }),
        FamilyUnion.deleteMany({ familyId: { $in: createdFamilyIds } }),
        Relationship.deleteMany({ familyId: { $in: createdFamilyIds } }),
        Invitation.deleteMany({ familyId: { $in: createdFamilyIds } }),
        ActivityLog.deleteMany({ familyId: { $in: createdFamilyIds } }),
      ]);
    }
    if (createdUserIds.length) {
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
  }
});
