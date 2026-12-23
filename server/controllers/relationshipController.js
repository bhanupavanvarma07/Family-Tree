import Relationship from '../models/Relationship.js';
import FamilyUnion from '../models/FamilyUnion.js';
import FamilyMember from '../models/FamilyMember.js';
import ActivityLog from '../models/ActivityLog.js';
import { validateAncestryCycle } from '../validators/cycleValidator.js';
import { emitTreeUpdated } from '../socket/chatSocket.js';

// POST /api/relationships
export async function addRelationship(req, res, next) {
  try {
    const { familyId, unionId, singleParentId, childId, relationshipType } = req.body;

    if (!familyId || !childId || (!unionId && !singleParentId)) {
      return res.status(400).json({
        success: false,
        message: 'familyId, childId, and either unionId or singleParentId are required.',
      });
    }

    const child = await FamilyMember.findById(childId);
    if (!child) {
      return res.status(404).json({ success: false, message: 'Child member record not found.' });
    }

    // Cross-family injection check
    if (child.familyId.toString() !== familyId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid relationship: Child must belong to the specified family tree.',
      });
    }

    // Determine parents to validate against cycle detection
    const parentIdsToValidate = [];

    if (singleParentId) {
      const parent = await FamilyMember.findById(singleParentId);
      if (!parent || parent.familyId.toString() !== familyId.toString()) {
        return res.status(400).json({ success: false, message: 'Parent must belong to the same family tree.' });
      }
      parentIdsToValidate.push(singleParentId);
    } else if (unionId) {
      const union = await FamilyUnion.findById(unionId);
      if (!union || union.familyId.toString() !== familyId.toString()) {
        return res.status(404).json({ success: false, message: 'Union record not found or belongs to another family.' });
      }
      parentIdsToValidate.push(union.partner1Id, union.partner2Id);
    }

    // Run DFS cycle validation for each parent in the union
    for (const parentId of parentIdsToValidate) {
      const cycleCheck = await validateAncestryCycle({
        familyId,
        proposedParentId: parentId,
        proposedChildId: childId,
      });

      if (!cycleCheck.isValid) {
        return res.status(400).json({
          success: false,
          message: cycleCheck.error || 'Invalid relationship: Creates circular ancestry loop.',
        });
      }
    }

    // Check duplicate
    const duplicateQuery = { familyId, childId };
    if (unionId) duplicateQuery.unionId = unionId;
    if (singleParentId) duplicateQuery.singleParentId = singleParentId;

    const existingRel = await Relationship.findOne(duplicateQuery);
    if (existingRel) {
      return res.status(400).json({
        success: false,
        message: 'This parent-child relationship already exists.',
      });
    }

    const relationship = await Relationship.create({
      familyId,
      unionId: unionId || null,
      singleParentId: singleParentId || null,
      childId,
      relationshipType: ['biological', 'adoptive', 'foster', 'guardian'].includes(relationshipType)
        ? relationshipType
        : 'biological',
    });

    try {
      await ActivityLog.create({
        familyId,
        performedBy: req.user._id,
        action: 'RELATIONSHIP_CREATED',
        targetType: 'Relationship',
        targetId: relationship._id.toString(),
        summary: `Linked ${child.firstName} as ${relationshipType || 'biological'} child`,
      });
    } catch (e) {}

    emitTreeUpdated(familyId, req.user._id, `${req.user.name} linked ${child.firstName}`);

    res.status(201).json({
      success: true,
      relationship,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/relationships/:id
export async function deleteRelationship(req, res, next) {
  try {
    const rel = req.relationship; // Verified by requireRelationshipFamilyRole
    const relId = rel._id;

    await Relationship.findByIdAndDelete(relId);

    try {
      await ActivityLog.create({
        familyId: rel.familyId,
        performedBy: req.user._id,
        action: 'RELATIONSHIP_DELETED',
        targetType: 'Relationship',
        targetId: relId.toString(),
        summary: `Removed parent-child relationship link`,
      });
    } catch (e) {}

    emitTreeUpdated(rel.familyId, req.user._id, `${req.user.name} updated relationships`);

    res.json({
      success: true,
      message: 'Relationship removed successfully.',
    });
  } catch (error) {
    next(error);
  }
}
