import mongoose from 'mongoose';
import FamilyMembership from '../models/FamilyMembership.js';
import Family from '../models/Family.js';
import FamilyMember from '../models/FamilyMember.js';
import FamilyUnion from '../models/FamilyUnion.js';
import Relationship from '../models/Relationship.js';
import logger from '../utils/logger.js';

/**
 * Check if a user has the required permission on a family tree
 * @param {string|mongoose.Types.ObjectId} userId
 * @param {string|mongoose.Types.ObjectId} familyId
 * @param {Array<string>} allowedRoles
 * @returns {Promise<{ allowed: boolean, role: string | null, family: object | null }>}
 */
export async function checkUserFamilyPermission(userId, familyId, allowedRoles = ['owner', 'editor', 'viewer']) {
  if (!familyId || !userId || !mongoose.Types.ObjectId.isValid(familyId)) {
    return { allowed: false, role: null, family: null };
  }

  const family = await Family.findById(familyId);
  if (!family) {
    return { allowed: false, role: null, family: null };
  }

  // Direct creator/owner check
  if (family.createdBy && family.createdBy.toString() === userId.toString()) {
    return { allowed: true, role: 'owner', family };
  }

  // Active membership check
  const membership = await FamilyMembership.findOne({
    familyId,
    userId,
    status: 'active',
  });

  if (membership && allowedRoles.includes(membership.role)) {
    return { allowed: true, role: membership.role, family };
  }

  return { allowed: false, role: membership?.role || null, family };
}

/**
 * Middleware factory to enforce family permissions: 'owner', 'editor', 'viewer'
 * Reads familyId from params (:id, :familyId), query, or body.
 */
export function requireFamilyRole(allowedRoles = ['owner', 'editor', 'viewer']) {
  return async (req, res, next) => {
    try {
      const familyId =
        req.params.familyId ||
        req.params.id ||
        req.body?.familyId ||
        req.query?.familyId;

      if (!familyId || !mongoose.Types.ObjectId.isValid(familyId)) {
        return res.status(400).json({
          success: false,
          message: 'A valid 24-character Family ID is required.',
        });
      }

      const { allowed, role, family } = await checkUserFamilyPermission(req.user._id, familyId, allowedRoles);

      if (!family) {
        return res.status(404).json({
          success: false,
          message: 'Family tree not found.',
        });
      }

      if (!allowed) {
        logger.securityViolation({
          type: 'IDOR_FAMILY_ACCESS_DENIED',
          ip: req.ip || req.connection.remoteAddress,
          userId: req.user._id,
          target: `Family:${familyId}`,
          details: `User role '${role || 'none'}' does not have required permissions: ${allowedRoles.join(', ')}`,
        });

        return res.status(403).json({
          success: false,
          message: `Forbidden: You need '${allowedRoles.join(' or ')}' permissions for this family tree.`,
        });
      }

      req.family = family;
      req.familyRole = role;
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * IDOR Protection for Member Operations
 * Resolves member by :id, checks user permissions on member's family.
 */
export function requireMemberFamilyRole(allowedRoles = ['owner', 'editor']) {
  return async (req, res, next) => {
    try {
      const memberId = req.params.id || req.body?.memberId;
      if (!memberId || !mongoose.Types.ObjectId.isValid(memberId)) {
        return res.status(400).json({ success: false, message: 'A valid Member ID is required.' });
      }

      const member = await FamilyMember.findById(memberId);
      if (!member) {
        return res.status(404).json({ success: false, message: 'Family member record not found.' });
      }

      const { allowed, role } = await checkUserFamilyPermission(req.user._id, member.familyId, allowedRoles);

      if (!allowed) {
        logger.securityViolation({
          type: 'IDOR_MEMBER_ACCESS_DENIED',
          ip: req.ip || req.connection.remoteAddress,
          userId: req.user._id,
          target: `Member:${memberId}`,
          details: `User attempted to access member of Family:${member.familyId} without permission.`,
        });

        return res.status(403).json({
          success: false,
          message: `Forbidden: You do not have permission to modify members of this family tree.`,
        });
      }

      req.member = member;
      req.familyRole = role;
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * IDOR Protection for Union Operations
 * Resolves union by :id, checks user permissions on union's family.
 */
export function requireUnionFamilyRole(allowedRoles = ['owner', 'editor']) {
  return async (req, res, next) => {
    try {
      const unionId = req.params.id || req.body?.unionId;
      if (!unionId || !mongoose.Types.ObjectId.isValid(unionId)) {
        return res.status(400).json({ success: false, message: 'A valid Union ID is required.' });
      }

      const union = await FamilyUnion.findById(unionId);
      if (!union) {
        return res.status(404).json({ success: false, message: 'Union record not found.' });
      }

      const { allowed, role } = await checkUserFamilyPermission(req.user._id, union.familyId, allowedRoles);

      if (!allowed) {
        logger.securityViolation({
          type: 'IDOR_UNION_ACCESS_DENIED',
          ip: req.ip || req.connection.remoteAddress,
          userId: req.user._id,
          target: `Union:${unionId}`,
          details: `User attempted to access union of Family:${union.familyId} without permission.`,
        });

        return res.status(403).json({
          success: false,
          message: `Forbidden: You do not have permission to modify unions of this family tree.`,
        });
      }

      req.union = union;
      req.familyRole = role;
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * IDOR Protection for Relationship Operations
 * Resolves relationship by :id, checks user permissions on relationship's family.
 */
export function requireRelationshipFamilyRole(allowedRoles = ['owner', 'editor']) {
  return async (req, res, next) => {
    try {
      const relId = req.params.id;
      if (!relId || !mongoose.Types.ObjectId.isValid(relId)) {
        return res.status(400).json({ success: false, message: 'A valid Relationship ID is required.' });
      }

      const rel = await Relationship.findById(relId);
      if (!rel) {
        return res.status(404).json({ success: false, message: 'Relationship record not found.' });
      }

      const { allowed, role } = await checkUserFamilyPermission(req.user._id, rel.familyId, allowedRoles);

      if (!allowed) {
        logger.securityViolation({
          type: 'IDOR_RELATIONSHIP_ACCESS_DENIED',
          ip: req.ip || req.connection.remoteAddress,
          userId: req.user._id,
          target: `Relationship:${relId}`,
          details: `User attempted to access relationship of Family:${rel.familyId} without permission.`,
        });

        return res.status(403).json({
          success: false,
          message: `Forbidden: You do not have permission to modify relationships of this family tree.`,
        });
      }

      req.relationship = rel;
      req.familyRole = role;
      next();
    } catch (error) {
      next(error);
    }
  };
}
