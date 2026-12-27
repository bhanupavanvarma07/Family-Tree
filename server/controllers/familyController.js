import mongoose from 'mongoose';
import Family from '../models/Family.js';
import FamilyMembership from '../models/FamilyMembership.js';
import FamilyMember from '../models/FamilyMember.js';
import FamilyUnion from '../models/FamilyUnion.js';
import Relationship from '../models/Relationship.js';
import ActivityLog from '../models/ActivityLog.js';
import Invitation from '../models/Invitation.js';
import EditSuggestion from '../models/EditSuggestion.js';
import { sanitizeString } from '../utils/sanitizer.js';
import { emitTreeUpdated } from '../socket/chatSocket.js';
import { getFamilyAdminIds } from '../services/chatAuthService.js';
import { sendPushToUsers } from '../services/pushService.js';

// Helper to generate a unique readable family code (e.g. SURYA-4829 or FAM-9128)
async function generateUniqueFamilyCode(familyName = 'FAM') {
  const cleanPrefix = (familyName || 'FAM')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 5) || 'FAM';

  let code = '';
  let isUnique = false;
  let attempts = 0;
  while (!isUnique && attempts < 15) {
    attempts++;
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    code = `${cleanPrefix}-${randomNum}`;
    const existing = await Family.findOne({ familyCode: code });
    if (!existing) {
      isUnique = true;
    }
  }
  if (!isUnique) {
    code = `${cleanPrefix}-${Date.now().toString().slice(-4)}`;
  }
  return code;
}

// POST /api/families
export async function createFamily(req, res, next) {
  try {
    const { familyName, description, defaultLayout, familyCode } = req.body;

    if (!familyName || !familyName.trim()) {
      return res.status(400).json({ success: false, message: 'Family name is required.' });
    }

    const cleanFamilyName = sanitizeString(familyName);
    const cleanDescription = sanitizeString(description || '');

    let finalFamilyCode = '';

    if (familyCode && typeof familyCode === 'string' && familyCode.trim()) {
      const cleanCustomCode = familyCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (cleanCustomCode.length < 3 || cleanCustomCode.length > 20) {
        return res.status(400).json({
          success: false,
          message: 'Family Code must be between 3 and 20 alphanumeric characters.',
        });
      }

      const existingWithCode = await Family.findOne({ familyCode: cleanCustomCode });
      if (existingWithCode) {
        return res.status(400).json({
          success: false,
          message: `Family ID "${cleanCustomCode}" is already taken by another family. Please choose a different code.`,
        });
      }
      finalFamilyCode = cleanCustomCode;
    } else {
      finalFamilyCode = await generateUniqueFamilyCode(cleanFamilyName);
    }

    const family = await Family.create({
      familyName: cleanFamilyName,
      familyCode: finalFamilyCode,
      description: cleanDescription,
      defaultLayout: defaultLayout || 'vertical',
      createdBy: req.user._id,
    });

    // Create owner membership
    await FamilyMembership.create({
      familyId: family._id,
      userId: req.user._id,
      role: 'owner',
      status: 'active',
    });

    // Activity log (fail-safe)
    try {
      await ActivityLog.create({
        familyId: family._id,
        performedBy: req.user._id,
        action: 'FAMILY_CREATED',
        targetType: 'Family',
        targetId: family._id.toString(),
        summary: `Created family tree "${cleanFamilyName}" (ID: ${finalFamilyCode})`,
      });
    } catch (logErr) {
      console.warn('Could not write activity log for family creation:', logErr);
    }

    res.status(201).json({
      success: true,
      family,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/families/join (Join by Unique Family ID / Code)
export async function joinFamilyByCode(req, res, next) {
  try {
    const { familyCode } = req.body;

    if (!familyCode || typeof familyCode !== 'string' || !familyCode.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid Family ID / Code.',
      });
    }

    const rawCode = familyCode.trim();
    const cleanCode = rawCode.toUpperCase();

    if (!/^[A-Z0-9_-]{3,24}$/.test(cleanCode) && !mongoose.Types.ObjectId.isValid(rawCode)) {
      return res.status(400).json({
        success: false,
        message: 'Family ID contains invalid characters. Use letters, numbers, hyphens, or underscores.',
      });
    }

    const searchConditions = [{ familyCode: cleanCode }];

    if (mongoose.Types.ObjectId.isValid(rawCode)) {
      searchConditions.push({ _id: rawCode });
    }

    const family = await Family.findOne({ $or: searchConditions });

    if (!family) {
      return res.status(404).json({
        success: false,
        message: `No family tree found matching Family ID "${cleanCode}". Please verify the code with your family member.`,
      });
    }

    if (!family.familyCode) {
      family.familyCode = await generateUniqueFamilyCode(family.familyName);
      await family.save();
    }

    // Check if user is owner
    const isOwner = family.createdBy.toString() === req.user._id.toString();

    // Check existing membership
    let membership = await FamilyMembership.findOne({
      familyId: family._id,
      userId: req.user._id,
    });

    if (membership) {
      if (membership.status !== 'active') {
        membership.status = 'active';
        await membership.save();
      }
      return res.json({
        success: true,
        message: `You are already connected to "${family.familyName}". Switched to this tree!`,
        family,
        role: membership.role,
        alreadyMember: true,
      });
    }

    if (isOwner) {
      return res.json({
        success: true,
        message: `You are the owner of "${family.familyName}".`,
        family,
        role: 'owner',
        alreadyMember: true,
      });
    }

    // Create new membership with least-privilege 'viewer' role by default (admins can promote to editor)
    membership = await FamilyMembership.create({
      familyId: family._id,
      userId: req.user._id,
      role: 'viewer',
      status: 'active',
    });

    // Log Activity (fail-safe so joining never breaks)
    try {
      await ActivityLog.create({
        familyId: family._id,
        performedBy: req.user._id,
        action: 'COLLABORATOR_JOINED',
        targetType: 'User',
        targetId: req.user._id.toString(),
        summary: `${req.user.name || 'A relative'} joined "${family.familyName}" using Family ID "${cleanCode}"`,
      });
    } catch (logErr) {
      console.warn('Could not write activity log for collaborator joining:', logErr);
    }

    getFamilyAdminIds(family._id, { includeEditors: false })
      .then((ownerIds) => {
        const recipients = ownerIds.filter((id) => id !== req.user._id.toString());
        if (recipients.length > 0) {
          return sendPushToUsers(recipients, {
            title: `New Relative Joined ${family.familyName}`,
            body: `${req.user.name || 'A relative'} joined using your Family Code.`,
            tag: `join-${family._id}-${req.user._id}`,
            url: '/tree',
            familyId: family._id.toString(),
          });
        }
      })
      .catch(() => {});

    res.status(200).json({
      success: true,
      message: `🎉 Successfully joined "${family.familyName}" with View access! A family admin can grant Editor access anytime.`,
      family,
      role: 'viewer',
      alreadyMember: false,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/families
export async function getMyFamilies(req, res, next) {
  try {
    const memberships = await FamilyMembership.find({
      userId: req.user._id,
      status: 'active',
    }).populate('familyId');

    const families = await Promise.all(
      memberships
        .map(m => m.familyId)
        .filter(Boolean)
        .map(async fam => {
          if (!fam.familyCode) {
            fam.familyCode = await generateUniqueFamilyCode(fam.familyName);
            await fam.save();
          }
          return fam;
        })
    );

    res.json({
      success: true,
      families,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/families/:id
export async function getFamilyById(req, res, next) {
  try {
    const family = await Family.findById(req.params.id);
    if (!family) {
      return res.status(404).json({ success: false, message: 'Family not found.' });
    }

    if (!family.familyCode) {
      family.familyCode = await generateUniqueFamilyCode(family.familyName);
      await family.save();
    }

    res.json({
      success: true,
      family,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/families/:id (Rename or update family metadata — Owner only)
export async function updateFamily(req, res, next) {
  try {
    const family = req.family;
    const { familyName, description, defaultLayout } = req.body;

    if (familyName !== undefined) {
      const cleanName = sanitizeString(String(familyName));
      if (!cleanName) {
        return res.status(400).json({ success: false, message: 'Family name cannot be empty.' });
      }
      family.familyName = cleanName;
    }

    if (description !== undefined) {
      family.description = sanitizeString(String(description));
    }

    if (defaultLayout !== undefined && ['vertical', 'horizontal'].includes(defaultLayout)) {
      family.defaultLayout = defaultLayout;
    }

    await family.save();

    res.json({
      success: true,
      family,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/families/:id/tree (Core Endpoint)
export async function getCompleteTree(req, res, next) {
  try {
    const familyId = req.params.id;
    const includeArchived = req.query.includeArchived === 'true';

    const memberQuery = { familyId };
    if (!includeArchived) {
      memberQuery.isDeleted = false;
    }

    const [family, members, unions, relationships] = await Promise.all([
      Family.findById(familyId),
      FamilyMember.find(memberQuery).lean(),
      FamilyUnion.find({ familyId }).lean(),
      Relationship.find({ familyId }).lean(),
    ]);

    if (!family) {
      return res.status(404).json({ success: false, message: 'Family not found.' });
    }

    if (!family.familyCode) {
      family.familyCode = await generateUniqueFamilyCode(family.familyName);
      await family.save();
    }

    const effectiveRole = req.familyRole || (family.createdBy?.toString() === req.user._id.toString() ? 'owner' : 'viewer');

    // Enforce backend Living Member PII protection for viewer role (except viewer's own claimed profile)
    const requesterIdStr = req.user._id.toString();
    const memberById = new Map(members.map(m => [m._id.toString(), m]));

    const safeMembers = effectiveRole === 'viewer'
      ? members.map(m => {
          if (!m.isAlive || (m.userId && m.userId.toString() === requesterIdStr)) {
            return m;
          }
          return {
            ...m,
            dateOfBirth: m.dateOfBirth
              ? {
                  year: null,
                  month: m.dateOfBirth.month || null,
                  day: m.dateOfBirth.day || null,
                  isApproximated: true,
                }
              : null,
            location: '',
            occupation: '',
            bio: '',
            gotra: '',
            intiperu: '',
            nativeVillage: '',
            teluguName: '',
            gallery: [],
            lifeEvents: [],
          };
        })
      : members;

    const safeUnions = effectiveRole === 'viewer'
      ? unions.map(u => {
          const p1 = memberById.get(u.partner1Id?.toString() || '');
          const p2 = memberById.get(u.partner2Id?.toString() || '');
          const involvesSelf =
            (p1?.userId && p1.userId.toString() === requesterIdStr) ||
            (p2?.userId && p2.userId.toString() === requesterIdStr);
          const hasLivingPartner = Boolean(p1?.isAlive || p2?.isAlive);
          if (!hasLivingPartner || involvesSelf) {
            return u;
          }
          return {
            ...u,
            marriageDate: u.marriageDate
              ? {
                  year: null,
                  month: u.marriageDate.month || null,
                  day: u.marriageDate.day || null,
                  isApproximated: true,
                }
              : null,
            notes: '',
          };
        })
      : unions;

    res.json({
      success: true,
      family,
      members: safeMembers,
      unions: safeUnions,
      relationships,
      currentUserRole: effectiveRole,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/families/:id/layout (Persist cloud-synced arranged node positions & lock flag)
export async function updateFamilyLayout(req, res, next) {
  try {
    const familyId = req.params.id;
    const { direction = 'vertical', positions, isLayoutFixed } = req.body;

    const family = await Family.findById(familyId);
    if (!family) {
      return res.status(404).json({ success: false, message: 'Family not found.' });
    }

    const dirKey = direction === 'horizontal' ? 'horizontal' : 'vertical';
    const currentLayout = family.layoutPositions && typeof family.layoutPositions === 'object'
      ? { ...family.layoutPositions }
      : { vertical: {}, horizontal: {} };

    if (positions !== undefined && positions !== null && typeof positions === 'object' && !Array.isArray(positions)) {
      const sanitizedPositions = {};
      Object.entries(positions).forEach(([nodeId, coord]) => {
        if (
          typeof nodeId === 'string' &&
          nodeId.length <= 128 &&
          coord &&
          typeof coord.x === 'number' &&
          typeof coord.y === 'number' &&
          Number.isFinite(coord.x) &&
          Number.isFinite(coord.y)
        ) {
          sanitizedPositions[nodeId] = {
            x: Math.round(coord.x),
            y: Math.round(coord.y),
          };
        }
      });
      currentLayout[dirKey] = sanitizedPositions;
      family.layoutPositions = currentLayout;
      family.markModified('layoutPositions');
    }

    if (typeof isLayoutFixed === 'boolean') {
      family.isLayoutFixed = isLayoutFixed;
    }

    await family.save();

    emitTreeUpdated(familyId, req.user._id, `${req.user.name} arranged the family tree layout`);

    res.json({
      success: true,
      layoutPositions: family.layoutPositions,
      isLayoutFixed: family.isLayoutFixed,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/families/:id/memberships (List all collaborators)
export async function getFamilyMemberships(req, res, next) {
  try {
    const familyId = req.params.id;
    const memberships = await FamilyMembership.find({ familyId, status: 'active' })
      .populate('userId', 'name email avatarUrl')
      .sort({ role: 1 });

    res.json({
      success: true,
      memberships,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/families/:id/memberships/:membershipId (Change role)
export async function updateMembershipRole(req, res, next) {
  try {
    const { role } = req.body;
    const { id: familyId, membershipId } = req.params;

    if (!['editor', 'viewer'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Role must be editor or viewer.' });
    }

    if (!mongoose.Types.ObjectId.isValid(membershipId)) {
      return res.status(400).json({ success: false, message: 'Invalid membership ID.' });
    }

    // Scoped check: ensures membership belongs to THIS family tree (prevent cross-family IDOR)
    const membership = await FamilyMembership.findOneAndUpdate(
      { _id: membershipId, familyId },
      { role },
      { new: true }
    ).populate('userId', 'name email');

    if (!membership) {
      return res.status(404).json({ success: false, message: 'Collaborator not found in this family tree.' });
    }

    res.json({
      success: true,
      message: 'Role updated successfully.',
      membership,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/families/:id/memberships/:membershipId (Remove collaborator)
export async function removeMembership(req, res, next) {
  try {
    const { id: familyId, membershipId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(membershipId)) {
      return res.status(400).json({ success: false, message: 'Invalid membership ID.' });
    }

    // Scoped check: ensures membership belongs to THIS family tree
    const membership = await FamilyMembership.findOne({ _id: membershipId, familyId });

    if (!membership) {
      return res.status(404).json({ success: false, message: 'Collaborator not found in this family tree.' });
    }

    if (membership.role === 'owner') {
      return res.status(400).json({ success: false, message: 'Cannot remove the family tree owner.' });
    }

    await FamilyMembership.findByIdAndDelete(membershipId);

    res.json({
      success: true,
      message: 'Collaborator removed from family tree.',
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/families/:id/import (Import JSON or parsed GEDCOM backup into family tree)
export async function importTreeData(req, res, next) {
  try {
    const familyId = req.params.id;
    const { members = [], unions = [], relationships = [] } = req.body;

    if (!Array.isArray(members) || members.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one family member is required to import.' });
    }
    if (members.length > 400 || unions.length > 400 || relationships.length > 800) {
      return res.status(400).json({ success: false, message: 'Import exceeds maximum batch size (400 members).' });
    }

    const memberIdMap = new Map();
    const createdMembers = [];

    for (const m of members) {
      if (!m || !m.firstName || !String(m.firstName).trim()) continue;
      const doc = await FamilyMember.create({
        familyId,
        firstName: sanitizeString(String(m.firstName)),
        lastName: sanitizeString(String(m.lastName || '')),
        gender: ['male', 'female', 'other'].includes(m.gender) ? m.gender : 'other',
        isAlive: m.isAlive !== false,
        dateOfBirth: m.dateOfBirth || null,
        dateOfDeath: m.dateOfDeath || null,
        occupation: sanitizeString(String(m.occupation || '')),
        location: sanitizeString(String(m.location || '')),
        bio: sanitizeString(String(m.bio || '')),
        gotra: sanitizeString(String(m.gotra || '')),
        intiperu: sanitizeString(String(m.intiperu || '')),
        nativeVillage: sanitizeString(String(m.nativeVillage || '')),
        teluguName: sanitizeString(String(m.teluguName || '')),
        birthOrder: m.birthOrder ? Number(m.birthOrder) || null : null,
      });
      if (m.id) memberIdMap.set(String(m.id), doc._id);
      if (m._id) memberIdMap.set(String(m._id), doc._id);
      createdMembers.push(doc);
    }

    const unionIdMap = new Map();
    const createdUnions = [];

    for (const u of (Array.isArray(unions) ? unions : [])) {
      const p1 = memberIdMap.get(String(u.partner1Id || ''));
      const p2 = memberIdMap.get(String(u.partner2Id || ''));
      if (!p1 || !p2 || p1.toString() === p2.toString()) continue;

      const doc = await FamilyUnion.create({
        familyId,
        partner1Id: p1,
        partner2Id: p2,
        status: ['married', 'partner', 'divorced', 'separated', 'widowed'].includes(u.status) ? u.status : 'married',
        marriageDate: u.marriageDate || null,
        divorceDate: u.divorceDate || null,
        notes: sanitizeString(String(u.notes || '')),
      });
      if (u.id) unionIdMap.set(String(u.id), doc._id);
      if (u._id) unionIdMap.set(String(u._id), doc._id);
      createdUnions.push(doc);
    }

    const createdRelationships = [];
    for (const r of (Array.isArray(relationships) ? relationships : [])) {
      const childId = memberIdMap.get(String(r.childId || ''));
      if (!childId) continue;

      const unionId = r.unionId ? unionIdMap.get(String(r.unionId)) : null;
      const singleParentId = r.singleParentId ? memberIdMap.get(String(r.singleParentId)) : null;
      if (!unionId && !singleParentId) continue;

      const doc = await Relationship.create({
        familyId,
        unionId: unionId || null,
        singleParentId: singleParentId || null,
        childId,
        relationshipType: ['biological', 'adoptive', 'step', 'foster', 'guardian'].includes(r.relationshipType)
          ? r.relationshipType
          : 'biological',
      });
      createdRelationships.push(doc);
    }

    try {
      await ActivityLog.create({
        familyId,
        performedBy: req.user._id,
        action: 'TREE_IMPORTED',
        targetType: 'Family',
        targetId: familyId.toString(),
        summary: `Imported ${createdMembers.length} members, ${createdUnions.length} unions, and ${createdRelationships.length} relationships`,
      });
    } catch (e) {}

    emitTreeUpdated(familyId, req.user._id, `${req.user.name} imported ${createdMembers.length} members`);

    res.status(201).json({
      success: true,
      imported: {
        members: createdMembers.length,
        unions: createdUnions.length,
        relationships: createdRelationships.length,
      },
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/families/:id (Delete family tree)
export async function deleteFamily(req, res, next) {
  try {
    const familyId = req.params.id;
    await Promise.all([
      Family.findByIdAndDelete(familyId),
      FamilyMembership.deleteMany({ familyId }),
      FamilyMember.deleteMany({ familyId }),
      FamilyUnion.deleteMany({ familyId }),
      Relationship.deleteMany({ familyId }),
      ActivityLog.deleteMany({ familyId }),
      Invitation.deleteMany({ familyId }),
      EditSuggestion.deleteMany({ familyId }),
    ]);

    res.json({
      success: true,
      message: 'Family tree and all associated records deleted.',
    });
  } catch (error) {
    next(error);
  }
}
