import mongoose from 'mongoose';
import Family from '../models/Family.js';
import FamilyMembership from '../models/FamilyMembership.js';
import ChatConversation from '../models/ChatConversation.js';
import { checkUserFamilyPermission } from '../middleware/checkRole.js';

/**
 * Returns all Family IDs (as strings) where userId is creator or active member.
 */
export async function getUserFamilyIds(userId) {
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) return [];

  const [ownedFamilies, memberships] = await Promise.all([
    Family.find({ createdBy: userId }).select('_id').lean(),
    FamilyMembership.find({ userId, status: 'active' }).select('familyId').lean(),
  ]);

  const set = new Set();
  ownedFamilies.forEach((f) => set.add(f._id.toString()));
  memberships.forEach((m) => set.add(m.familyId.toString()));
  return Array.from(set);
}

/**
 * Returns all active user IDs (as strings) belonging to a given family.
 */
export async function getFamilyParticipantIds(familyId) {
  if (!familyId || !mongoose.Types.ObjectId.isValid(familyId)) return [];

  const [family, memberships] = await Promise.all([
    Family.findById(familyId).select('createdBy').lean(),
    FamilyMembership.find({ familyId, status: 'active' }).select('userId').lean(),
  ]);

  if (!family) return [];

  const set = new Set();
  if (family.createdBy) set.add(family.createdBy.toString());
  memberships.forEach((m) => {
    if (m.userId) set.add(m.userId.toString());
  });
  return Array.from(set);
}

/**
 * Returns active owner/editor user IDs (or owners only) for targeted admin notifications.
 */
export async function getFamilyAdminIds(familyId, { includeEditors = true } = {}) {
  if (!familyId || !mongoose.Types.ObjectId.isValid(familyId)) return [];

  const roles = includeEditors ? ['owner', 'editor'] : ['owner'];
  const [family, memberships] = await Promise.all([
    Family.findById(familyId).select('createdBy').lean(),
    FamilyMembership.find({ familyId, status: 'active', role: { $in: roles } }).select('userId').lean(),
  ]);

  if (!family) return [];

  const set = new Set();
  if (family.createdBy) set.add(family.createdBy.toString());
  memberships.forEach((m) => {
    if (m.userId) set.add(m.userId.toString());
  });
  return Array.from(set);
}

/**
 * Verifies whether two users share at least one active family tree (prevents random-ID DM IDOR).
 */
export async function doUsersShareFamily(userIdA, userIdB) {
  if (
    !userIdA ||
    !userIdB ||
    !mongoose.Types.ObjectId.isValid(userIdA) ||
    !mongoose.Types.ObjectId.isValid(userIdB)
  ) {
    return false;
  }

  const [familiesA, familiesB] = await Promise.all([
    getUserFamilyIds(userIdA),
    getUserFamilyIds(userIdB),
  ]);

  const setA = new Set(familiesA);
  return familiesB.some((id) => setA.has(id));
}

/**
 * Verifies whether userId is authorized to access or send to conversationId.
 * Returns { allowed, conversation, role, participantIds }.
 */
export async function verifyConversationAccess(userId, conversationId) {
  if (!conversationId || !userId || !mongoose.Types.ObjectId.isValid(conversationId)) {
    return { allowed: false, conversation: null, role: null, participantIds: [] };
  }

  const conversation = await ChatConversation.findById(conversationId);
  if (!conversation) {
    return { allowed: false, conversation: null, role: null, participantIds: [] };
  }

  if (conversation.type === 'family') {
    const { allowed, role } = await checkUserFamilyPermission(
      userId,
      conversation.familyId,
      ['owner', 'editor', 'viewer']
    );
    if (!allowed) {
      return { allowed: false, conversation, role, participantIds: [] };
    }
    const participantIds = await getFamilyParticipantIds(conversation.familyId);
    return { allowed: true, conversation, role, participantIds };
  }

  // DM conversation: user must be one of the 2 participants AND users must share at least one family
  const uid = userId.toString();
  const participantIds = (conversation.participants || []).map((p) => p.toString());
  if (!participantIds.includes(uid)) {
    return { allowed: false, conversation, role: null, participantIds: [] };
  }

  const otherId = participantIds.find((id) => id !== uid);
  if (otherId) {
    const shareFamily = await doUsersShareFamily(uid, otherId);
    if (!shareFamily) {
      return { allowed: false, conversation, role: null, participantIds: [] };
    }
  }

  return { allowed: true, conversation, role: 'member', participantIds };
}
