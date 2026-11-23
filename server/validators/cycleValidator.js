import Relationship from '../models/Relationship.js';
import FamilyUnion from '../models/FamilyUnion.js';

/**
 * Validates whether adding a parent-child relationship creates a circular ancestry loop.
 * A person cannot be an ancestor of their own parent.
 *
 * @param {Object} params
 * @param {string} params.familyId - Family ID
 * @param {string} params.proposedParentId - The parent member ID
 * @param {string} params.proposedChildId - The child member ID
 * @returns {Promise<{ isValid: boolean, error?: string }>}
 */
export async function validateAncestryCycle({
  familyId,
  proposedParentId,
  proposedChildId,
}) {
  const parentIdStr = proposedParentId.toString();
  const childIdStr = proposedChildId.toString();

  // 1. Trivial check: self-parenting
  if (parentIdStr === childIdStr) {
    return {
      isValid: false,
      error: 'A family member cannot be their own parent.',
    };
  }

  // 2. Fetch all existing active relationships and unions for this family
  const [relationships, unions] = await Promise.all([
    Relationship.find({ familyId }).lean(),
    FamilyUnion.find({ familyId }).lean(),
  ]);

  // Build lookup map: childId -> Array of parent MemberIds
  const parentMap = new Map();

  // Map unions for quick lookup: unionId -> [partner1Id, partner2Id]
  const unionMap = new Map();
  unions.forEach(u => {
    unionMap.set(u._id.toString(), [u.partner1Id.toString(), u.partner2Id.toString()]);
  });

  relationships.forEach(r => {
    const cId = r.childId.toString();
    if (!parentMap.has(cId)) {
      parentMap.set(cId, new Set());
    }

    if (r.singleParentId) {
      parentMap.get(cId).add(r.singleParentId.toString());
    } else if (r.unionId && unionMap.has(r.unionId.toString())) {
      const [p1, p2] = unionMap.get(r.unionId.toString());
      parentMap.get(cId).add(p1);
      parentMap.get(cId).add(p2);
    }
  });

  // 3. DFS Upward from proposedParentId: check if proposedChildId is already an ancestor of proposedParentId
  const visited = new Set();
  const queue = [parentIdStr];

  while (queue.length > 0) {
    const current = queue.shift();
    if (current === childIdStr) {
      return {
        isValid: false,
        error: `Circular ancestry detected: Member is already an ancestor of the proposed parent.`,
      };
    }

    if (!visited.has(current)) {
      visited.add(current);
      const ancestors = parentMap.get(current);
      if (ancestors) {
        ancestors.forEach(aId => {
          if (!visited.has(aId)) {
            queue.push(aId);
          }
        });
      }
    }
  }

  return { isValid: true };
}
