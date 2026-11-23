import ELK from 'elkjs/lib/elk.bundled.js';

const elk = new ELK();

export const NODE_WIDTH = 250;
export const NODE_HEIGHT = 100;
export const UNION_SIZE = 36;

export function getMemberOrderWeight(member) {
  if (!member) return 999999999;
  if (member.birthOrder !== undefined && member.birthOrder !== null && member.birthOrder !== '') {
    const num = Number(member.birthOrder);
    if (!isNaN(num) && num > 0) return num;
  }
  if (member.dateOfBirth?.year) {
    const y = Number(member.dateOfBirth.year);
    const m = Number(member.dateOfBirth.month || 1);
    const d = Number(member.dateOfBirth.day || 1);
    return 1000 + y * 10000 + m * 100 + d;
  }
  return 999999999;
}

/**
 * Calculates graph layout using ELK.js with support for:
 * - Branch collapsing
 * - Soft delete filtering
 * - Focus mode
 * - Dual direction (TB / LR)
 * - Generation band calculation
 */
export async function getTreeLayout({
  members,
  unions,
  relationships,
  direction = 'vertical',
  focusMemberId = null,
  collapsedUnionIds = new Set(),
  collapsedMemberIds = new Set(),
}) {
  const isVertical = direction === 'vertical';

  // 1. Exclude soft-deleted items
  let activeMembers = members.filter(m => !m.isDeleted);
  let activeUnions = unions.filter(u => {
    const p1 = activeMembers.find(m => m.id === u.partner1Id);
    const p2 = activeMembers.find(m => m.id === u.partner2Id);
    return Boolean(p1 && p2);
  });
  let activeRelationships = relationships.filter(r => {
    const child = activeMembers.find(m => m.id === r.childId);
    return Boolean(child);
  });

  // Early return for empty tree
  if (!activeMembers || activeMembers.length === 0) {
    return {
      nodes: [],
      edges: [],
      generationBands: [],
    };
  }

  // 2. Handle Branch Collapsing (recursively find hidden descendants)
  const hiddenMemberIds = new Set();
  const hiddenUnionIds = new Set();

  function hideDescendants(sourceUnionId, sourceMemberId) {
    const childRels = activeRelationships.filter(r => {
      if (sourceUnionId && r.unionId === sourceUnionId) return true;
      if (sourceMemberId && r.singleParentId === sourceMemberId) return true;
      return false;
    });

    childRels.forEach(r => {
      hiddenMemberIds.add(r.childId);
      // Recursively hide this child's unions and descendants
      activeUnions.forEach(u => {
        if (u.partner1Id === r.childId || u.partner2Id === r.childId) {
          hiddenUnionIds.add(u.id);
          hideDescendants(u.id, null);
        }
      });
      hideDescendants(null, r.childId);
    });
  }

  collapsedUnionIds.forEach(uId => hideDescendants(uId, null));
  collapsedMemberIds.forEach(mId => hideDescendants(null, mId));

  // Apply hidden filters
  activeMembers = activeMembers.filter(m => !hiddenMemberIds.has(m.id));
  activeUnions = activeUnions.filter(u => !hiddenUnionIds.has(u.id));
  activeRelationships = activeRelationships.filter(r => {
    if (hiddenMemberIds.has(r.childId)) return false;
    if (r.unionId && hiddenUnionIds.has(r.unionId)) return false;
    if (r.singleParentId && hiddenMemberIds.has(r.singleParentId)) return false;
    return true;
  });

  // 3. Handle Focus on Member (if active)
  if (focusMemberId) {
    const relevantMemberIds = new Set([focusMemberId]);

    // Add partners
    activeUnions.forEach(u => {
      if (u.partner1Id === focusMemberId || u.partner2Id === focusMemberId) {
        relevantMemberIds.add(u.partner1Id);
        relevantMemberIds.add(u.partner2Id);
      }
    });

    // Add parents & children
    activeRelationships.forEach(r => {
      if (r.childId === focusMemberId) {
        if (r.singleParentId) relevantMemberIds.add(r.singleParentId);
        if (r.unionId) {
          const u = activeUnions.find(x => x.id === r.unionId);
          if (u) {
            relevantMemberIds.add(u.partner1Id);
            relevantMemberIds.add(u.partner2Id);
          }
        }
      }
      if (r.singleParentId === focusMemberId) {
        relevantMemberIds.add(r.childId);
      }
      if (r.unionId) {
        const u = activeUnions.find(x => x.id === r.unionId);
        if (u && (u.partner1Id === focusMemberId || u.partner2Id === focusMemberId)) {
          relevantMemberIds.add(r.childId);
        }
      }
    });

    activeMembers = activeMembers.filter(m => relevantMemberIds.has(m.id));
    activeUnions = activeUnions.filter(u => relevantMemberIds.has(u.partner1Id) && relevantMemberIds.has(u.partner2Id));
    activeRelationships = activeRelationships.filter(r => relevantMemberIds.has(r.childId));
  }

  // Helper map for member lookup
  const memberMap = new Map();
  activeMembers.forEach(m => memberMap.set(m.id, m));

  // Sort child relationships per parent/union by sibling birth order
  const sortedRelationships = [...activeRelationships].sort((a, b) => {
    const sourceA = a.unionId || a.singleParentId;
    const sourceB = b.unionId || b.singleParentId;
    if (sourceA !== sourceB) {
      return (sourceA || '').localeCompare(sourceB || '');
    }
    const memberA = memberMap.get(a.childId);
    const memberB = memberMap.get(b.childId);
    return getMemberOrderWeight(memberA) - getMemberOrderWeight(memberB);
  });

  // Sort active members to present them in natural generation & sibling order to ELK
  const sortedMembers = [...activeMembers].sort((a, b) => {
    const genA = a.generation || 1;
    const genB = b.generation || 1;
    if (genA !== genB) return genA - genB;
    return getMemberOrderWeight(a) - getMemberOrderWeight(b);
  });

  // 4. Build ELK Nodes
  const elkNodes = [];

  sortedMembers.forEach(m => {
    elkNodes.push({
      id: m.id,
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
      properties: {
        'org.eclipse.elk.portConstraints': 'FREE',
      },
    });
  });

  activeUnions.forEach(u => {
    elkNodes.push({
      id: u.id,
      width: UNION_SIZE,
      height: UNION_SIZE,
    });
  });

  // 5. Build ELK Edges
  const elkEdges = [];

  activeUnions.forEach(u => {
    elkEdges.push({
      id: `edge_${u.partner1Id}_${u.id}`,
      sources: [u.partner1Id],
      targets: [u.id],
    });
    elkEdges.push({
      id: `edge_${u.partner2Id}_${u.id}`,
      sources: [u.partner2Id],
      targets: [u.id],
    });
  });

  sortedRelationships.forEach(r => {
    const sourceId = r.unionId || r.singleParentId;
    elkEdges.push({
      id: `rel_${r.id}`,
      sources: [sourceId],
      targets: [r.childId],
    });
  });

  // 6. Execute ELK Layout
  const elkGraph = {
    id: 'family_root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': isVertical ? 'DOWN' : 'RIGHT',
      'elk.spacing.nodeNode': isVertical ? '48' : '64',
      'elk.layered.spacing.nodeNodeBetweenLayers': isVertical ? '72' : '96',
      'elk.layered.spacing.edgeNodeBetweenLayers': '36',
      'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
      'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
      'elk.edgeRouting': 'SPLINES',
      'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
    },
    children: elkNodes,
    edges: elkEdges,
  };

  const layoutResult = await elk.layout(elkGraph);

  const positionsMap = new Map();
  layoutResult.children.forEach(c => {
    positionsMap.set(c.id, { x: c.x, y: c.y });
  });

  // Enforce partners side-by-side and siblings in birth order
  const genGroups = new Map();
  activeMembers.forEach(m => {
    const g = m.generation || 1;
    const list = genGroups.get(g) || [];
    list.push(m);
    genGroups.set(g, list);
  });

  genGroups.forEach((mList, gen) => {
    const orderedInGen = [];
    const visitedInGen = new Set();

    // 1. Children of parent unions in this generation
    activeUnions.forEach(u => {
      const childRels = sortedRelationships.filter(r => r.unionId === u.id);
      const children = childRels
        .map(r => memberMap.get(r.childId))
        .filter(c => c && (c.generation || 1) === gen);

      children.sort((a, b) => getMemberOrderWeight(a) - getMemberOrderWeight(b));

      children.forEach(c => {
        if (!visitedInGen.has(c.id)) {
          // Check if child has a spouse in this generation
          const spUnion = activeUnions.find(ux => ux.partner1Id === c.id || ux.partner2Id === c.id);
          let spouse = null;
          if (spUnion) {
            const spId = spUnion.partner1Id === c.id ? spUnion.partner2Id : spUnion.partner1Id;
            spouse = memberMap.get(spId);
          }

          if (spouse && (spouse.generation || 1) === gen) {
            if (c.gender === 'male') {
              orderedInGen.push(c);
              orderedInGen.push(spouse);
            } else {
              orderedInGen.push(spouse);
              orderedInGen.push(c);
            }
            visitedInGen.add(c.id);
            visitedInGen.add(spouse.id);
          } else {
            orderedInGen.push(c);
            visitedInGen.add(c.id);
          }
        }
      });
    });

    // 2. Children of single parents in this generation
    activeMembers.forEach(sm => {
      const childRels = sortedRelationships.filter(r => r.singleParentId === sm.id);
      const children = childRels
        .map(r => memberMap.get(r.childId))
        .filter(c => c && (c.generation || 1) === gen);

      children.sort((a, b) => getMemberOrderWeight(a) - getMemberOrderWeight(b));

      children.forEach(c => {
        if (!visitedInGen.has(c.id)) {
          const spUnion = activeUnions.find(ux => ux.partner1Id === c.id || ux.partner2Id === c.id);
          let spouse = null;
          if (spUnion) {
            const spId = spUnion.partner1Id === c.id ? spUnion.partner2Id : spUnion.partner1Id;
            spouse = memberMap.get(spId);
          }

          if (spouse && (spouse.generation || 1) === gen) {
            if (c.gender === 'male') {
              orderedInGen.push(c);
              orderedInGen.push(spouse);
            } else {
              orderedInGen.push(spouse);
              orderedInGen.push(c);
            }
            visitedInGen.add(c.id);
            visitedInGen.add(spouse.id);
          } else {
            orderedInGen.push(c);
            visitedInGen.add(c.id);
          }
        }
      });
    });

    // 3. Roots, founders, and couples without parents in this generation
    mList.forEach(m => {
      if (!visitedInGen.has(m.id)) {
        const spUnion = activeUnions.find(ux => ux.partner1Id === m.id || ux.partner2Id === m.id);
        let spouse = null;
        if (spUnion) {
          const spId = spUnion.partner1Id === m.id ? spUnion.partner2Id : spUnion.partner1Id;
          spouse = memberMap.get(spId);
        }

        if (spouse && (spouse.generation || 1) === gen && !visitedInGen.has(spouse.id)) {
          if (m.gender === 'female') {
            orderedInGen.push(m);
            orderedInGen.push(spouse);
          } else {
            orderedInGen.push(spouse);
            orderedInGen.push(m);
          }
          visitedInGen.add(m.id);
          visitedInGen.add(spouse.id);
        } else {
          orderedInGen.push(m);
          visitedInGen.add(m.id);
        }
      }
    });

    // Reassign coordinates along the layout axis so partners are strictly side-by-side
    if (isVertical) {
      const xPositions = orderedInGen
        .map(m => positionsMap.get(m.id)?.x)
        .filter(x => x !== undefined)
        .sort((a, b) => a - b);

      if (xPositions.length === orderedInGen.length) {
        orderedInGen.forEach((m, idx) => {
          const cur = positionsMap.get(m.id);
          if (cur) positionsMap.set(m.id, { ...cur, x: xPositions[idx] });
        });
      }
    } else {
      const yPositions = orderedInGen
        .map(m => positionsMap.get(m.id)?.y)
        .filter(y => y !== undefined)
        .sort((a, b) => a - b);

      if (yPositions.length === orderedInGen.length) {
        orderedInGen.forEach((m, idx) => {
          const cur = positionsMap.get(m.id);
          if (cur) positionsMap.set(m.id, { ...cur, y: yPositions[idx] });
        });
      }
    }
  });

  // Always center EVERY marriage symbol (UnionNode) between its two partners!
  activeUnions.forEach(u => {
    const pos1 = positionsMap.get(u.partner1Id);
    const pos2 = positionsMap.get(u.partner2Id);
    if (pos1 && pos2) {
      const currentU = positionsMap.get(u.id) || { x: 0, y: 0 };
      const childRels = sortedRelationships.filter(r => r.unionId === u.id);
      const hasChildren = childRels.length > 0;

      if (isVertical) {
        // Horizontally center exactly between partner 1 and partner 2
        const centerX = (pos1.x + pos2.x + NODE_WIDTH - UNION_SIZE) / 2;
        // Vertically place below partners: if children exist, center in gap; otherwise place right below
        let targetY = pos1.y + NODE_HEIGHT + 24;
        if (hasChildren) {
          const firstChildPos = positionsMap.get(childRels[0].childId);
          if (firstChildPos) {
            targetY = (pos1.y + NODE_HEIGHT + firstChildPos.y - UNION_SIZE) / 2;
          } else {
            targetY = currentU.y || targetY;
          }
        }
        positionsMap.set(u.id, { x: centerX, y: targetY });
      } else {
        // Vertically center exactly between partner 1 and partner 2
        const centerY = (pos1.y + pos2.y + NODE_HEIGHT - UNION_SIZE) / 2;
        let targetX = pos1.x + NODE_WIDTH + 24;
        if (hasChildren) {
          const firstChildPos = positionsMap.get(childRels[0].childId);
          if (firstChildPos) {
            targetX = (pos1.x + NODE_WIDTH + firstChildPos.x - UNION_SIZE) / 2;
          } else {
            targetX = currentU.x || targetX;
          }
        }
        positionsMap.set(u.id, { x: targetX, y: centerY });
      }
    }
  });

  // 7. Format React Flow Nodes
  const rfNodes = [];

  activeMembers.forEach(m => {
    const pos = positionsMap.get(m.id) || { x: 0, y: 0 };
    // Check if this member has collapsible single-parent children
    const childCount = activeRelationships.filter(r => r.singleParentId === m.id).length;
    const isCollapsed = collapsedMemberIds.has(m.id);

    rfNodes.push({
      id: m.id,
      type: 'memberNode',
      position: pos,
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
      initialWidth: NODE_WIDTH,
      initialHeight: NODE_HEIGHT,
      data: {
        ...m,
        direction,
        hasSingleParentChildren: childCount > 0,
        childCount,
        isCollapsed,
      },
    });
  });

  activeUnions.forEach(u => {
    const pos = positionsMap.get(u.id) || { x: 0, y: 0 };
    const p1 = members.find(m => m.id === u.partner1Id);
    const p2 = members.find(m => m.id === u.partner2Id);
    const childCount = relationships.filter(r => r.unionId === u.id).length;
    const isCollapsed = collapsedUnionIds.has(u.id);

    rfNodes.push({
      id: u.id,
      type: 'unionNode',
      position: pos,
      width: UNION_SIZE,
      height: UNION_SIZE,
      initialWidth: UNION_SIZE,
      initialHeight: UNION_SIZE,
      data: {
        ...u,
        partner1Name: p1 ? `${p1.firstName} ${p1.lastName}` : 'Unknown',
        partner2Name: p2 ? `${p2.firstName} ${p2.lastName}` : 'Unknown',
        direction,
        childCount,
        isCollapsed,
      },
    });
  });

  // 8. Format React Flow Edges
  const rfEdges = [];

  activeUnions.forEach(u => {
    const isDivorced = u.status === 'divorced' || u.status === 'separated';
    const edgeStyle = isDivorced
      ? { stroke: '#ef4444', strokeWidth: 2, strokeDasharray: '4 4' }
      : { stroke: '#94a3b8', strokeWidth: 2 };

    rfEdges.push({
      id: `edge_${u.partner1Id}_${u.id}`,
      source: u.partner1Id,
      target: u.id,
      type: 'smoothstep',
      style: edgeStyle,
      animated: false,
    });

    rfEdges.push({
      id: `edge_${u.partner2Id}_${u.id}`,
      source: u.partner2Id,
      target: u.id,
      type: 'smoothstep',
      style: edgeStyle,
      animated: false,
    });
  });

  activeRelationships.forEach(r => {
    const sourceId = r.unionId || r.singleParentId;
    let edgeStyle = { stroke: '#64748b', strokeWidth: 2 };

    if (r.relationshipType === 'adoptive') {
      edgeStyle = { stroke: '#8b5cf6', strokeWidth: 2.5, strokeDasharray: '6 4' };
    } else if (r.relationshipType === 'foster' || r.relationshipType === 'guardian') {
      edgeStyle = { stroke: '#f59e0b', strokeWidth: 2.5, strokeDasharray: '3 3' };
    }

    rfEdges.push({
      id: `rel_${r.id}`,
      source: sourceId,
      target: r.childId,
      type: 'smoothstep',
      style: edgeStyle,
      animated: false,
      data: {
        relationshipType: r.relationshipType,
      },
    });
  });

  // 9. Calculate Generation Bands Bounds
  const genMap = new Map();
  activeMembers.forEach(m => {
    const pos = positionsMap.get(m.id);
    if (!pos) return;
    const gen = m.generation || 1;
    const val = isVertical ? pos.y : pos.x;
    const size = isVertical ? NODE_HEIGHT : NODE_WIDTH;

    if (!genMap.has(gen)) {
      genMap.set(gen, {
        generation: gen,
        min: val,
        max: val + size,
      });
    } else {
      const g = genMap.get(gen);
      g.min = Math.min(g.min, val);
      g.max = Math.max(g.max, val + size);
    }
  });

  // Overall bounds
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  positionsMap.forEach(pos => {
    minX = Math.min(minX, pos.x);
    maxX = Math.max(maxX, pos.x + NODE_WIDTH);
    minY = Math.min(minY, pos.y);
    maxY = Math.max(maxY, pos.y + NODE_HEIGHT);
  });

  const generationBands = Array.from(genMap.values())
    .sort((a, b) => a.generation - b.generation)
    .map(g => ({
      ...g,
      paddingMin: g.min - 24,
      paddingMax: g.max + 24,
      minX: minX - 100,
      maxX: maxX + 100,
      minY: minY - 100,
      maxY: maxY + 100,
    }));

  return {
    nodes: rfNodes,
    edges: rfEdges,
    generationBands,
  };
}
