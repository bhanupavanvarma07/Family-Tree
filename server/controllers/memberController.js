import mongoose from 'mongoose';
import FamilyMember from '../models/FamilyMember.js';
import Relationship from '../models/Relationship.js';
import FamilyUnion from '../models/FamilyUnion.js';
import ActivityLog from '../models/ActivityLog.js';
import { sanitizeString } from '../utils/sanitizer.js';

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
      profileImage: profileImage || '',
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

    if (updates.firstName !== undefined) updates.firstName = sanitizeString(updates.firstName);
    if (updates.lastName !== undefined) updates.lastName = sanitizeString(updates.lastName);
    if (updates.occupation !== undefined) updates.occupation = sanitizeString(updates.occupation);
    if (updates.location !== undefined) updates.location = sanitizeString(updates.location);
    if (updates.bio !== undefined) updates.bio = sanitizeString(updates.bio);

    if (updates.userId !== undefined) {
      if (updates.userId && mongoose.Types.ObjectId.isValid(updates.userId)) {
        // Valid Mongo ObjectId, keep it
      } else if (updates.userId === null || updates.userId === '') {
        updates.userId = null;
      } else {
        delete updates.userId;
      }
    }

    Object.assign(member, updates);
    await member.save();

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

    // Remove relationships linking to or from this member
    await Promise.all([
      Relationship.deleteMany({
        familyId: member.familyId,
        $or: [{ childId: memberId }, { singleParentId: memberId }],
      }),
      FamilyUnion.deleteMany({
        familyId: member.familyId,
        $or: [{ partner1Id: memberId }, { partner2Id: memberId }],
      }),
      FamilyMember.findByIdAndDelete(memberId),
    ]);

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

    member.userId = req.user._id;
    await member.save();

    try {
      await ActivityLog.create({
        familyId: member.familyId,
        performedBy: req.user._id,
        action: 'PROFILE_CLAIMED',
        targetType: 'FamilyMember',
        targetId: member._id.toString(),
        summary: `${req.user.name} claimed profile of ${member.firstName} ${member.lastName}`,
      });
    } catch (e) {}

    res.json({
      success: true,
      message: 'Profile claimed successfully.',
      member,
    });
  } catch (error) {
    next(error);
  }
}
