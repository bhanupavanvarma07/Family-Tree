import Relationship from '../models/Relationship.js';
import FamilyUnion from '../models/FamilyUnion.js';

/**
 * Pure graph cycle detector: checks if adding proposedParentId -> proposedChildId
 * creates an ancestry loop inside the given unions + relationships lists.
 */
export function hasAncestryCycleInGraph({
  relationships = [],
  unions = [],
  proposedParentId,
  proposedChildId,
}) {
  const parentIdStr = proposedParentId?.toString();
  const childIdStr = proposedChildId?.toString();

  if (!parentIdStr || !childIdStr) {
    return { isValid: false, error: 'Parent and child member IDs are required.' };
  }

  // 1. Trivial check: self-parenting
  if (parentIdStr === childIdStr) {
    return {
      isValid: false,
      error: 'A family member cannot be their own parent.',
    };
  }

  // Build lookup map: childId -> Set of parent MemberIds
  const parentMap = new Map();
  const unionMap = new Map();
  unions.forEach(u => {
    const id = (u._id || u.id)?.toString();
    if (id && u.partner1Id && u.partner2Id) {
      unionMap.set(id, [u.partner1Id.toString(), u.partner2Id.toString()]);
    }
  });

  relationships.forEach(r => {
    if (!r.childId) return;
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

  // 2. BFS upward from proposedParentId using index pointer: check if proposedChildId is already an ancestor
  const visited = new Set();
  const queue = [parentIdStr];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head++];
    if (current === childIdStr) {
      return {
        isValid: false,
        error: 'Circular ancestry detected: Member is already an ancestor of the proposed parent.',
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

/**
 * Validates whether adding a parent-child relationship creates a circular ancestry loop.
 * A person cannot be an ancestor of their own parent.
 */
export async function validateAncestryCycle({
  familyId,
  proposedParentId,
  proposedChildId,
}) {
  const [relationships, unions] = await Promise.all([
    Relationship.find({ familyId }).lean(),
    FamilyUnion.find({ familyId }).lean(),
  ]);

  return hasAncestryCycleInGraph({
    relationships,
    unions,
    proposedParentId,
    proposedChildId,
  });
}
