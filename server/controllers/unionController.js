import mongoose from 'mongoose';
import FamilyUnion from '../models/FamilyUnion.js';
import FamilyMember from '../models/FamilyMember.js';
import Relationship from '../models/Relationship.js';
import ActivityLog from '../models/ActivityLog.js';
import { sanitizeString } from '../utils/sanitizer.js';
import { emitTreeUpdated } from '../socket/chatSocket.js';

// POST /api/unions
export async function createUnion(req, res, next) {
  try {
    const { familyId, partner1Id, partner2Id, status, marriageDate, divorceDate, notes } = req.body;

    if (!familyId || !partner1Id || !partner2Id) {
      return res.status(400).json({ success: false, message: 'familyId, partner1Id, and partner2Id are required.' });
    }

    if (partner1Id === partner2Id) {
      return res.status(400).json({ success: false, message: 'A person cannot marry themselves.' });
    }

    const [p1, p2] = await Promise.all([
      FamilyMember.findById(partner1Id),
      FamilyMember.findById(partner2Id),
    ]);

    if (!p1 || !p2) {
      return res.status(404).json({ success: false, message: 'One or both partners not found.' });
    }

    // Cross-family injection check: ensure both partners belong to the same target family
    if (p1.familyId.toString() !== familyId.toString() || p2.familyId.toString() !== familyId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid union: Both partners must belong to the specified family tree.',
      });
    }

    // Check if duplicate union already exists
    const existing = await FamilyUnion.findOne({
      familyId,
      $or: [
        { partner1Id, partner2Id },
        { partner1Id: partner2Id, partner2Id: partner1Id },
      ],
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'A union between these partners already exists.' });
    }

    const union = await FamilyUnion.create({
      familyId,
      partner1Id,
      partner2Id,
      status: ['married', 'divorced', 'separated', 'partner'].includes(status) ? status : 'married',
      marriageDate: marriageDate || null,
      divorceDate: divorceDate || null,
      notes: sanitizeString(notes || ''),
    });

    try {
      await ActivityLog.create({
        familyId,
        performedBy: req.user._id,
        action: 'UNION_CREATED',
        targetType: 'FamilyUnion',
        targetId: union._id.toString(),
        summary: `Recorded union between ${p1.firstName} and ${p2.firstName}`,
      });
    } catch (e) {}

    emitTreeUpdated(familyId, req.user._id, `${req.user.name} linked ${p1.firstName} & ${p2.firstName}`);

    res.status(201).json({
      success: true,
      union,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/unions/:id
export async function updateUnion(req, res, next) {
  try {
    const union = req.union; // Verified by requireUnionFamilyRole
    const updates = { ...req.body };

    delete updates._id;
    delete updates.id;
    delete updates.familyId;
    delete updates.partner1Id;
    delete updates.partner2Id;
    delete updates.createdAt;
    delete updates.updatedAt;

    if (updates.notes !== undefined) {
      updates.notes = sanitizeString(updates.notes);
    }
    if (updates.status && !['married', 'divorced', 'separated', 'partner'].includes(updates.status)) {
      delete updates.status;
    }

    Object.assign(union, updates);
    await union.save();

    try {
      await ActivityLog.create({
        familyId: union.familyId,
        performedBy: req.user._id,
        action: 'UNION_UPDATED',
        targetType: 'FamilyUnion',
        targetId: union._id.toString(),
        summary: `Updated union record (${union.status})`,
      });
    } catch (e) {}

    emitTreeUpdated(union.familyId, req.user._id, `${req.user.name} updated a couple union`);

    res.json({
      success: true,
      union,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/unions/:id
export async function deleteUnion(req, res, next) {
  try {
    const union = req.union; // Verified by requireUnionFamilyRole
    const unionId = union._id;
    const { keepParentId, detachChildren } = req.query;

    if (detachChildren === 'true') {
      await Relationship.deleteMany({ unionId });
    } else {
      // Preserve parent-child links under one surviving single parent (defaults to partner1Id)
      const fallbackParentId =
        keepParentId &&
        (keepParentId.toString() === union.partner1Id.toString() ||
          keepParentId.toString() === union.partner2Id.toString())
          ? keepParentId
          : union.partner1Id;

      await Relationship.updateMany(
        { unionId },
        { $set: { unionId: null, singleParentId: fallbackParentId } }
      );
    }

    await FamilyUnion.findByIdAndDelete(unionId);

    try {
      await ActivityLog.create({
        familyId: union.familyId,
        performedBy: req.user._id,
        action: 'UNION_DELETED',
        targetType: 'FamilyUnion',
        targetId: unionId.toString(),
        summary: `Unlinked couple union record`,
      });
    } catch (e) {}

    emitTreeUpdated(union.familyId, req.user._id, `${req.user.name} unlinked a couple union`);

    res.json({
      success: true,
      message: 'Union unlinked successfully.',
    });
  } catch (error) {
    next(error);
  }
}
