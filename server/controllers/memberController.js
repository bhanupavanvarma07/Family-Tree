import mongoose from 'mongoose';
import FamilyMember from '../models/FamilyMember.js';
import Relationship from '../models/Relationship.js';
import FamilyUnion from '../models/FamilyUnion.js';
import ActivityLog from '../models/ActivityLog.js';
import EditSuggestion from '../models/EditSuggestion.js';
import { deleteFromCloudinaryByUrl } from '../config/cloudinary.js';
import { sanitizeString } from '../utils/sanitizer.js';
import { emitTreeUpdated } from '../socket/chatSocket.js';

function sanitizeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (/^(https?:\/\/|data:image\/)/i.test(trimmed)) return trimmed;
  return '';
}

function sanitizeGallery(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item.url === 'string' && /^(https?:\/\/|data:image\/)/i.test(item.url.trim()))
    .slice(0, 12)
    .map((item, idx) => ({
      id: sanitizeString(String(item.id || `gal_${Date.now()}_${idx}`)),
      url: item.url.trim(),
      caption: sanitizeString(item.caption || ''),
      year: item.year ? Number(item.year) || null : null,
    }));
}

function sanitizeLifeEvents(list) {
  if (!Array.isArray(list)) return [];
  const allowedCats = ['milestone', 'education', 'career', 'marriage', 'move', 'achievement', 'memorial'];
  return list
    .filter((ev) => ev && typeof ev.title === 'string' && ev.title.trim())
    .slice(0, 20)
    .map((ev, idx) => ({
      id: sanitizeString(String(ev.id || `ev_${Date.now()}_${idx}`)),
      year: ev.year ? Number(ev.year) || null : null,
      title: sanitizeString(ev.title),
      category: allowedCats.includes(ev.category) ? ev.category : 'milestone',
      description: sanitizeString(ev.description || ''),
    }));
}

// POST /api/members
export async function addMember(req, res, next) {
  try {
    const {
      familyId,
      firstName,
      lastName,
      gender,
      isAlive,
      dateOfBirth,
      dateOfDeath,
      occupation,
      location,
      bio,
      gotra,
      intiperu,
      nativeVillage,
      teluguName,
      gallery,
      lifeEvents,
      profileImage,
      generation,
      birthOrder,
    } = req.body;

    if (!familyId || !firstName || !firstName.trim()) {
      return res.status(400).json({ success: false, message: 'familyId and firstName are required.' });
    }

    const cleanFirstName = sanitizeString(firstName);
    const cleanLastName = sanitizeString(lastName || '');

    const member = await FamilyMember.create({
      familyId,
      firstName: cleanFirstName,
      lastName: cleanLastName,
      gender: ['male', 'female', 'other'].includes(gender) ? gender : 'other',
      isAlive: isAlive !== false,
      dateOfBirth: dateOfBirth || null,
      dateOfDeath: dateOfDeath || null,
      occupation: sanitizeString(occupation || ''),
      location: sanitizeString(location || ''),
      bio: sanitizeString(bio || ''),
      gotra: sanitizeString(gotra || ''),
      intiperu: sanitizeString(intiperu || ''),
      nativeVillage: sanitizeString(nativeVillage || ''),
      teluguName: sanitizeString(teluguName || ''),
      gallery: sanitizeGallery(gallery),
      lifeEvents: sanitizeLifeEvents(lifeEvents),
      profileImage: sanitizeImageUrl(profileImage),
      generation: Number(generation) || 1,
      birthOrder: birthOrder !== undefined && birthOrder !== null && birthOrder !== '' ? Number(birthOrder) : null,
    });

    try {
      await ActivityLog.create({
        familyId,
        performedBy: req.user._id,
        action: 'MEMBER_CREATED',
        targetType: 'FamilyMember',
        targetId: member._id.toString(),
        summary: `Added family member ${member.firstName} ${member.lastName}`,
      });
    } catch (e) {}

    emitTreeUpdated(familyId, req.user._id, `${req.user.name} added ${member.firstName}`);

    res.status(201).json({
      success: true,
      member,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/members/:id
export async function updateMember(req, res, next) {
  try {
    const member = req.member; // Already verified by requireMemberFamilyRole
    const updates = { ...req.body };

    // Prevent overwriting internal, immutable, or security-sensitive fields
    delete updates._id;
    delete updates.id;
    delete updates.familyId;
    delete updates.createdAt;
    delete updates.updatedAt;
    delete updates.userId;
    delete updates.isDeleted;
    delete updates.deletedAt;
    delete updates.deletedBy;

    const previousImageUrl = member.profileImage || '';
    if (updates.profileImage !== undefined) {
      updates.profileImage = sanitizeImageUrl(updates.profileImage);
    }

    if (updates.firstName !== undefined) updates.firstName = sanitizeString(updates.firstName);
    if (updates.lastName !== undefined) updates.lastName = sanitizeString(updates.lastName);
    if (updates.occupation !== undefined) updates.occupation = sanitizeString(updates.occupation);
    if (updates.location !== undefined) updates.location = sanitizeString(updates.location);
    if (updates.bio !== undefined) updates.bio = sanitizeString(updates.bio);
    if (updates.gotra !== undefined) updates.gotra = sanitizeString(updates.gotra);
    if (updates.intiperu !== undefined) updates.intiperu = sanitizeString(updates.intiperu);
    if (updates.nativeVillage !== undefined) updates.nativeVillage = sanitizeString(updates.nativeVillage);
    if (updates.teluguName !== undefined) updates.teluguName = sanitizeString(updates.teluguName);
    if (updates.gallery !== undefined) updates.gallery = sanitizeGallery(updates.gallery);
    if (updates.lifeEvents !== undefined) updates.lifeEvents = sanitizeLifeEvents(updates.lifeEvents);

    Object.assign(member, updates);
    await member.save();

    if (
      previousImageUrl &&
      updates.profileImage !== undefined &&
      updates.profileImage !== previousImageUrl
    ) {
      deleteFromCloudinaryByUrl(previousImageUrl).catch(() => {});
    }

    try {
      await ActivityLog.create({
        familyId: member.familyId,
        performedBy: req.user._id,
        action: 'MEMBER_UPDATED',
        targetType: 'FamilyMember',
        targetId: member._id.toString(),
        summary: `Updated profile details for ${member.firstName} ${member.lastName}`,
      });
    } catch (e) {}

    emitTreeUpdated(member.familyId, req.user._id, `${req.user.name} updated ${member.firstName}`);

    res.json({
      success: true,
      member,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/members/:id/archive (Soft Delete)
export async function softDeleteMember(req, res, next) {
  try {
    const member = req.member; // Verified by requireMemberFamilyRole

    member.isDeleted = true;
    member.deletedAt = new Date();
    member.deletedBy = req.user._id;
    await member.save();

    try {
      await ActivityLog.create({
        familyId: member.familyId,
        performedBy: req.user._id,
        action: 'MEMBER_ARCHIVED',
        targetType: 'FamilyMember',
        targetId: member._id.toString(),
        summary: `Moved ${member.firstName} ${member.lastName} to Archive (Soft Delete)`,
      });
    } catch (e) {}

    emitTreeUpdated(member.familyId, req.user._id, `${req.user.name} archived ${member.firstName}`);

    res.json({
      success: true,
      message: 'Member archived successfully.',
      member,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/members/:id/restore
export async function restoreMember(req, res, next) {
  try {
    const member = req.member; // Verified by requireMemberFamilyRole

    member.isDeleted = false;
    member.deletedAt = null;
    member.deletedBy = null;
    await member.save();

    try {
      await ActivityLog.create({
        familyId: member.familyId,
        performedBy: req.user._id,
        action: 'MEMBER_RESTORED',
        targetType: 'FamilyMember',
        targetId: member._id.toString(),
        summary: `Restored ${member.firstName} ${member.lastName} to the active family tree`,
      });
    } catch (e) {}

    emitTreeUpdated(member.familyId, req.user._id, `${req.user.name} restored ${member.firstName}`);

    res.json({
      success: true,
      message: 'Member restored successfully.',
      member,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/members/:id (Permanent Delete with cleanup)
export async function permanentlyDeleteMember(req, res, next) {
  try {
    const member = req.member; // Verified by requireMemberFamilyRole
    const memberId = member._id;

    // Remove relationships, unions, suggestions, and member doc cleanly
    const imageToCleanup = member.profileImage;
    await Promise.all([
      Relationship.deleteMany({
        familyId: member.familyId,
        $or: [{ childId: memberId }, { singleParentId: memberId }],
      }),
      FamilyUnion.deleteMany({
        familyId: member.familyId,
        $or: [{ partner1Id: memberId }, { partner2Id: memberId }],
      }),
      EditSuggestion.deleteMany({ familyId: member.familyId, memberId }),
      FamilyMember.findByIdAndDelete(memberId),
    ]);

    if (imageToCleanup) {
      deleteFromCloudinaryByUrl(imageToCleanup).catch(() => {});
    }

    try {
      await ActivityLog.create({
        familyId: member.familyId,
        performedBy: req.user._id,
        action: 'MEMBER_DELETED',
        targetType: 'FamilyMember',
        targetId: memberId.toString(),
        summary: `Permanently deleted member ${member.firstName} ${member.lastName}`,
      });
    } catch (e) {}

    emitTreeUpdated(member.familyId, req.user._id, `${req.user.name} deleted a member`);

    res.json({
      success: true,
      message: 'Member and connected dangling relationships permanently deleted.',
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/members/:id/claim
export async function claimProfile(req, res, next) {
  try {
    const member = req.member; // Verified by requireMemberFamilyRole

    if (member.userId) {
      return res.status(400).json({
        success: false,
        message: 'This profile is already claimed by an account.',
      });
    }

    const existingClaim = await FamilyMember.findOne({
      familyId: member.familyId,
      userId: req.user._id,
      isDeleted: false,
    });
    if (existingClaim) {
      return res.status(400).json({
        success: false,
        message: 'You have already claimed a profile in this family tree.',
      });
    }

    // Atomic conditional claim prevents concurrent race conditions
    const claimed = await FamilyMember.findOneAndUpdate(
      { _id: member._id, userId: null },
      { $set: { userId: req.user._id } },
      { new: true }
    );
    if (!claimed) {
      return res.status(409).json({
        success: false,
        message: 'This profile was just claimed by another user.',
      });
    }

    try {
      await ActivityLog.create({
        familyId: claimed.familyId,
        performedBy: req.user._id,
        action: 'PROFILE_CLAIMED',
        targetType: 'FamilyMember',
        targetId: claimed._id.toString(),
        summary: `${req.user.name} claimed profile of ${claimed.firstName} ${claimed.lastName}`,
      });
    } catch (e) {}

    emitTreeUpdated(claimed.familyId, req.user._id, `${req.user.name} claimed a profile`);

    res.json({
      success: true,
      message: 'Profile claimed successfully.',
      member: claimed,
    });
  } catch (error) {
    next(error);
  }
}
