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
import ChatConversation from '../models/ChatConversation.js';
import ChatMessage from '../models/ChatMessage.js';
import PushSubscription from '../models/PushSubscription.js';
import Feedback from '../models/Feedback.js';

/**
 * Isolated MongoDB End-to-End Integration Tests.
 * Runs ONLY when TEST_MONGO_URI is explicitly provided and refuses to target production Atlas URIs.
 */
const TEST_URI = process.env.TEST_MONGO_URI || '';
const isSafeTestDb =
  Boolean(TEST_URI) &&
  TEST_URI !== process.env.MONGO_URI &&
  !TEST_URI.includes('mongodb+srv://');

const shouldSkip = !isSafeTestDb && process.env.CI !== 'true';

test('Isolated DB E2E: auth rotation, logout, RBAC (owner/editor/viewer), living privacy, IDOR, cycles & invite single-use', { skip: shouldSkip }, async () => {
  if (!isSafeTestDb) {
    throw new Error('TEST_MONGO_URI must be configured to a safe non-Atlas MongoDB URI in CI.');
  }
  await mongoose.connect(TEST_URI, { serverSelectionTimeoutMS: 5000 });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const createdFamilyIds = [];
  const createdUserIds = [];

  try {
    // 1. Register Owner A
    const ownerEmail = `owner_${Date.now()}@test.local`;
    const regOwnerRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Owner User', email: ownerEmail, password: 'Password123' }),
    });
    assert.equal(regOwnerRes.status, 201);
    const ownerData = await regOwnerRes.json();
    createdUserIds.push(ownerData.user._id);
    const ownerCookie = (regOwnerRes.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(ownerData.accessToken);
    assert.ok(ownerCookie.startsWith('refreshToken='));

    // 2. Refresh token rotation & reuse revocation
    const refRes = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'X-Requested-With': 'XMLHttpRequest' },
    });
    assert.equal(refRes.status, 200);
    const refJson = await refRes.json();
    const rotatedCookie = (refRes.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(refJson.accessToken);
    assert.ok(refJson.user?.email === ownerEmail);

    // Reusing stale pre-rotation cookie must fail with 401
    const reuseRes = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'X-Requested-With': 'XMLHttpRequest' },
    });
    assert.equal(reuseRes.status, 401);

    // Re-login after reuse revocation so session is clean
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: ownerEmail, password: 'Password123' }),
    });
    assert.equal(loginRes.status, 200);
    const loginJson = await loginRes.json();
    const ownerToken = loginJson.accessToken;
    const ownerAuthCookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];

    // 3. Create Family A (Owner A) & Family B (separate owner) for cross-family IDOR tests
    const famARes = await fetch(`${baseUrl}/families`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ familyName: 'Dynasty A' }),
    });
    assert.equal(famARes.status, 201);
    const famAJson = await famARes.json();
    const familyId = famAJson.family._id;
    const familyCode = famAJson.family.familyCode;
    createdFamilyIds.push(familyId);

    // 4. Register User B (Viewer via Join Code) & User C (Editor via Invite Link + separate Family B)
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

    // Viewer CANNOT mutate members (403 Forbidden)
    const viewerWriteRes = await fetch(`${baseUrl}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerData.accessToken}` },
      body: JSON.stringify({ familyId, firstName: 'Hack', lastName: 'Attempt', gender: 'male' }),
    });
    assert.equal(viewerWriteRes.status, 403);

    // 5. Owner adds living member with PII + checks Living Member PII Privacy for Viewer
    const m1Res = await fetch(`${baseUrl}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        familyId,
        firstName: 'LivingParent',
        lastName: 'Varma',
        gender: 'male',
        isAlive: true,
        dateOfBirth: { year: 1978, month: 5, day: 12 },
        location: 'Hyderabad Secret Address',
        bio: 'Private personal biography',
        gotra: 'Vasishta',
      }),
    });
    const m1 = (await m1Res.json()).member;
    assert.equal(m1.location, 'Hyderabad Secret Address');

    const viewerTreeRes = await fetch(`${baseUrl}/families/${familyId}/tree`, {
      headers: { Authorization: `Bearer ${viewerData.accessToken}` },
    });
    assert.equal(viewerTreeRes.status, 200);
    const viewerTreeJson = await viewerTreeRes.json();
    const maskedMember = viewerTreeJson.members.find((x) => x._id === m1._id);
    assert.equal(maskedMember.dateOfBirth.year, null);
    assert.equal(maskedMember.location, '');
    assert.equal(maskedMember.bio, '');
    assert.equal(maskedMember.gotra, '');

    // 6. Editor Invitation Single-Use & Cross-Family IDOR Check
    const editorEmail = `editor_${Date.now()}@test.local`;
    const regEditorRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Editor User', email: editorEmail, password: 'Password123' }),
    });
    const editorData = await regEditorRes.json();
    createdUserIds.push(editorData.user._id);

    // Editor creates their own isolated Family B
    const famBRes = await fetch(`${baseUrl}/families`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${editorData.accessToken}` },
      body: JSON.stringify({ familyName: 'Private Family B' }),
    });
    const famB = (await famBRes.json()).family;
    createdFamilyIds.push(famB._id);

    // Owner A tries IDOR access on Family B -> MUST get 403 Forbidden
    const idorReadRes = await fetch(`${baseUrl}/families/${famB._id}/tree`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(idorReadRes.status, 403);

    // Owner A invites User C as 'editor' into Family A
    const invCreateRes = await fetch(`${baseUrl}/invitations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ familyId, invitedEmail: editorEmail, role: 'editor' }),
    });
    assert.equal(invCreateRes.status, 201);
    const { rawToken } = await invCreateRes.json();

    // First accept succeeds
    const acceptRes1 = await fetch(`${baseUrl}/invitations/accept/${rawToken}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${editorData.accessToken}` },
    });
    assert.equal(acceptRes1.status, 200);
    assert.equal((await acceptRes1.json()).role, 'editor');

    // Second accept with same token MUST fail (single-use)
    const acceptRes2 = await fetch(`${baseUrl}/invitations/accept/${rawToken}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${viewerData.accessToken}` },
    });
    assert.equal(acceptRes2.status, 400);

    // Editor CAN now add child to Family A, and cycle validator rejects child -> parent loop
    const m2Res = await fetch(`${baseUrl}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${editorData.accessToken}` },
      body: JSON.stringify({ familyId, firstName: 'Child', lastName: 'Varma', gender: 'female' }),
    });
    assert.equal(m2Res.status, 201);
    const m2 = (await m2Res.json()).member;

    const relOk = await fetch(`${baseUrl}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${editorData.accessToken}` },
      body: JSON.stringify({ familyId, singleParentId: m1._id, childId: m2._id }),
    });
    assert.equal(relOk.status, 201);

    const relCycle = await fetch(`${baseUrl}/relationships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${editorData.accessToken}` },
      body: JSON.stringify({ familyId, singleParentId: m2._id, childId: m1._id }),
    });
    assert.equal(relCycle.status, 400);

    // 6b. Real-time Family Chat, DM Anti-IDOR, Edit/React/Delete & Push Subscription
    const ownerConvRes = await fetch(`${baseUrl}/chat/conversations?familyId=${familyId}`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(ownerConvRes.status, 200);
    const ownerConvJson = await ownerConvRes.json();
    assert.ok(ownerConvJson.familyGroup?._id);
    const groupConvId = ownerConvJson.familyGroup._id;

    // Owner sends message into family group chat
    const sendGroupRes = await fetch(`${baseUrl}/chat/conversations/${groupConvId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ type: 'text', text: 'Hello Family!' }),
    });
    assert.equal(sendGroupRes.status, 201);
    const groupMsgId = (await sendGroupRes.json()).message._id;

    // Viewer CANNOT edit Owner's message (403), but CAN react to it (200)
    const viewerEditRes = await fetch(`${baseUrl}/chat/messages/${groupMsgId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerData.accessToken}` },
      body: JSON.stringify({ text: 'Hacked text' }),
    });
    assert.equal(viewerEditRes.status, 403);

    const viewerReactRes = await fetch(`${baseUrl}/chat/messages/${groupMsgId}/react`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerData.accessToken}` },
      body: JSON.stringify({ emoji: '❤️' }),
    });
    assert.equal(viewerReactRes.status, 200);

    // Non-member outsider CANNOT read Family A chat OR open DM with Owner A (403 IDOR prevention)
    const outsiderEmail = `outsider_${Date.now()}@test.local`;
    const regOutsiderRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Outsider', email: outsiderEmail, password: 'Password123' }),
    });
    const outsiderData = await regOutsiderRes.json();
    createdUserIds.push(outsiderData.user._id);

    const outsiderChatRes = await fetch(`${baseUrl}/chat/conversations/${groupConvId}/messages`, {
      headers: { Authorization: `Bearer ${outsiderData.accessToken}` },
    });
    assert.equal(outsiderChatRes.status, 403);

    const outsiderDmRes = await fetch(`${baseUrl}/chat/dm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${outsiderData.accessToken}` },
      body: JSON.stringify({ targetUserId: ownerData.user._id }),
    });
    assert.equal(outsiderDmRes.status, 403);

    // Owner and Viewer (sharing Family A) CAN open 1-on-1 DM & subscribe/unsubscribe Web Push
    const dmRes = await fetch(`${baseUrl}/chat/dm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ targetUserId: viewerData.user._id, familyId }),
    });
    assert.equal(dmRes.status, 200);
    const dmConvId = (await dmRes.json()).conversation._id;

    // Star + Forward message from Family Group to DM
    const starRes = await fetch(`${baseUrl}/chat/messages/${groupMsgId}/star`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(starRes.status, 200);

    const fwdRes = await fetch(`${baseUrl}/chat/messages/${groupMsgId}/forward`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ targetConversationId: dmConvId }),
    });
    assert.equal(fwdRes.status, 201);
    assert.equal((await fwdRes.json()).message.forwarded, true);

    // Owner enables Announcements-Only on Family Group -> Viewer blocked (403)
    const lockRes = await fetch(`${baseUrl}/chat/conversations/${groupConvId}/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ announcementsOnly: true }),
    });
    assert.equal(lockRes.status, 200);

    const viewerLockedSend = await fetch(`${baseUrl}/chat/conversations/${groupConvId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerData.accessToken}` },
      body: JSON.stringify({ type: 'text', text: 'Should be blocked' }),
    });
    assert.equal(viewerLockedSend.status, 403);

    const muteRes = await fetch(`${baseUrl}/chat/conversations/${groupConvId}/mute`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${viewerData.accessToken}` },
    });
    assert.equal(muteRes.status, 200);
    assert.equal((await muteRes.json()).isMuted, true);

    // Owner posts Poll & Viewer votes + Shared Media & ICE servers
    const pollRes = await fetch(`${baseUrl}/chat/conversations/${groupConvId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        type: 'poll',
        poll: { question: 'Reunion month?', options: ['October', 'December'], allowMultiple: false },
      }),
    });
    assert.equal(pollRes.status, 201);
    const pollMsg = (await pollRes.json()).message;

    const voteRes = await fetch(`${baseUrl}/chat/messages/${pollMsg._id}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerData.accessToken}` },
      body: JSON.stringify({ optionId: 'opt_1' }),
    });
    assert.equal(voteRes.status, 200);
    const votedJson = await voteRes.json();
    assert.equal(votedJson.message.poll.options[0].votes.length, 1);

    const mediaRes = await fetch(`${baseUrl}/chat/conversations/${groupConvId}/media`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(mediaRes.status, 200);

    const iceRes = await fetch(`${baseUrl}/chat/ice-servers`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(iceRes.status, 200);
    assert.ok(Array.isArray((await iceRes.json()).iceServers));

    const pushSubRes = await fetch(`${baseUrl}/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        endpoint: `https://push.example.test/sub_${Date.now()}`,
        keys: { p256dh: 'test_p256dh_key_value', auth: 'test_auth_key_value' },
      }),
    });
    assert.equal(pushSubRes.status, 201);

    // 6c. Living Couple Union PII Masking for Viewers & Feedback/Testimonials API
    const mSpouseRes = await fetch(`${baseUrl}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        familyId,
        firstName: 'LivingSpouse',
        lastName: 'Varma',
        gender: 'female',
        isAlive: true,
      }),
    });
    assert.equal(mSpouseRes.status, 201);
    const mSpouse = (await mSpouseRes.json()).member;

    const unionRes = await fetch(`${baseUrl}/unions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        familyId,
        partner1Id: m1._id,
        partner2Id: mSpouse._id,
        status: 'married',
        marriageDate: { year: 2002, month: 6, day: 18 },
        notes: 'Private temple ceremony note',
      }),
    });
    assert.equal(unionRes.status, 201);
    const createdUnion = (await unionRes.json()).union;

    const viewerUnionTreeRes = await fetch(`${baseUrl}/families/${familyId}/tree`, {
      headers: { Authorization: `Bearer ${viewerData.accessToken}` },
    });
    assert.equal(viewerUnionTreeRes.status, 200);
    const viewerUnionTreeJson = await viewerUnionTreeRes.json();
    const maskedUnion = viewerUnionTreeJson.unions.find((u) => u._id === createdUnion._id);
    assert.equal(maskedUnion.marriageDate.year, null);
    assert.equal(maskedUnion.marriageDate.month, 6);
    assert.equal(maskedUnion.notes, '');

    const fbPublicRes = await fetch(`${baseUrl}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        name: 'Owner Test Story',
        location: 'Hyderabad',
        category: 'testimonial',
        rating: 5,
        message: 'Connected four generations cleanly in minutes!',
        allowPublicDisplay: true,
      }),
    });
    assert.equal(fbPublicRes.status, 201);
    assert.equal((await fbPublicRes.json()).feedback.isApproved, true);

    const fbPrivateRes = await fetch(`${baseUrl}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Anon Private Note',
        category: 'bug',
        rating: 4,
        message: 'Private feedback note that should never appear publicly.',
        allowPublicDisplay: false,
      }),
    });
    assert.equal(fbPrivateRes.status, 201);
    assert.equal((await fbPrivateRes.json()).feedback.isApproved, false);

    const publicTestimonialsRes = await fetch(`${baseUrl}/feedback/public`);
    assert.equal(publicTestimonialsRes.status, 200);
    const publicList = (await publicTestimonialsRes.json()).testimonials || [];
    assert.ok(publicList.some((item) => item.name === 'Owner Test Story'));
    assert.ok(!publicList.some((item) => item.name === 'Anon Private Note'));

    // 7. Logout revokes refresh session
    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Cookie: ownerAuthCookie, 'X-Requested-With': 'XMLHttpRequest' },
    });
    assert.equal(logoutRes.status, 200);
    const afterLogoutRefresh = await fetch(`${baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: ownerAuthCookie, 'X-Requested-With': 'XMLHttpRequest' },
    });
    assert.equal(afterLogoutRefresh.status, 401);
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
        ChatConversation.deleteMany({
          $or: [
            { familyId: { $in: createdFamilyIds } },
            { participants: { $in: createdUserIds } },
          ],
        }),
        ChatMessage.deleteMany({ senderId: { $in: createdUserIds } }),
        PushSubscription.deleteMany({ userId: { $in: createdUserIds } }),
        Feedback.deleteMany({
          $or: [
            { userId: { $in: createdUserIds } },
            { name: { $in: ['Owner Test Story', 'Anon Private Note'] } },
          ],
        }),
      ]);
    }
    if (createdUserIds.length) {
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
  }
});
