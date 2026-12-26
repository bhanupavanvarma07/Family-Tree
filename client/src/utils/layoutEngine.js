export const NODE_WIDTH = 250;
export const COUPLE_WIDTH = 500;
export const NODE_HEIGHT = 108;
export const COUPLE_HEIGHT_HORIZONTAL = 216;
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
 * Deterministic recursive subtree layout for pure tree/forest family structures.
 * Guarantees every child (or group of children) is centered beneath its parent card,
 * and every parent card is centered above its children without overlap.
 */
function computeExactTreePositions({
  visualNodes,
  visualEdges,
  isVertical,
}) {
  const nodeMap = new Map(visualNodes.map(n => [n.id, n]));
  const childrenOf = new Map();
  const inDegree = new Map(visualNodes.map(n => [n.id, 0]));

  visualEdges.forEach(e => {
    const list = childrenOf.get(e.source) || [];
    list.push(e);
    childrenOf.set(e.source, list);
    inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
  });

  // Sort children by birth order / DOB
  childrenOf.forEach((edges, parentId) => {
    edges.sort((a, b) => (a.orderWeight ?? 999999999) - (b.orderWeight ?? 999999999));
  });

  const BREADTH_GAP = 48;
  const DEPTH_GAP = isVertical ? 84 : 104;
  const COMPONENT_GAP = 88;
  const BREADTH_AXIS = isVertical ? 'width' : 'height';

  const subtreeBreadth = new Map();
  const visiting = new Set();

  function measure(nodeId) {
    if (subtreeBreadth.has(nodeId)) return subtreeBreadth.get(nodeId);
    if (visiting.has(nodeId)) return nodeMap.get(nodeId)?.[BREADTH_AXIS] || NODE_WIDTH;
    visiting.add(nodeId);

    const v = nodeMap.get(nodeId);
    const selfSize = v ? v[BREADTH_AXIS] : NODE_WIDTH;
    const childEdges = childrenOf.get(nodeId) || [];

    if (childEdges.length === 0) {
      subtreeBreadth.set(nodeId, selfSize);
      visiting.delete(nodeId);
      return selfSize;
    }

    let childrenTotal = 0;
    childEdges.forEach((edge, idx) => {
      childrenTotal += measure(edge.target);
      if (idx < childEdges.length - 1) childrenTotal += BREADTH_GAP;
    });

    const total = Math.max(selfSize, childrenTotal);
    subtreeBreadth.set(nodeId, total);
    visiting.delete(nodeId);
    return total;
  }

  const breadthPositions = new Map();

  function shiftSubtree(nodeId, delta) {
    if (delta === 0) return;
    if (breadthPositions.has(nodeId)) {
      breadthPositions.set(nodeId, breadthPositions.get(nodeId) + delta);
    }
    const childEdges = childrenOf.get(nodeId) || [];
    childEdges.forEach(edge => shiftSubtree(edge.target, delta));
  }

  function place(nodeId, startPos) {
    const v = nodeMap.get(nodeId);
    const selfSize = v ? v[BREADTH_AXIS] : NODE_WIDTH;
    const subSize = subtreeBreadth.get(nodeId) || selfSize;
    const childEdges = childrenOf.get(nodeId) || [];

    if (childEdges.length === 0) {
      breadthPositions.set(nodeId, startPos + (subSize - selfSize) / 2);
      return;
    }

    let childrenTotal = 0;
    childEdges.forEach((edge, idx) => {
      childrenTotal += subtreeBreadth.get(edge.target) || NODE_WIDTH;
      if (idx < childEdges.length - 1) childrenTotal += BREADTH_GAP;
    });

    let cursor = childrenTotal < subSize
      ? startPos + (subSize - childrenTotal) / 2
      : startPos;

    childEdges.forEach(edge => {
      const cSize = subtreeBreadth.get(edge.target) || NODE_WIDTH;
      place(edge.target, cursor);
      cursor += cSize + BREADTH_GAP;
    });

    const firstId = childEdges[0].target;
    const lastId = childEdges[childEdges.length - 1].target;
    const firstNode = nodeMap.get(firstId);
    const lastNode = nodeMap.get(lastId);

    const firstCenter = breadthPositions.get(firstId) + (firstNode?.[BREADTH_AXIS] || NODE_WIDTH) / 2;
    const lastCenter = breadthPositions.get(lastId) + (lastNode?.[BREADTH_AXIS] || NODE_WIDTH) / 2;
    const midpoint = (firstCenter + lastCenter) / 2;
    let selfPos = midpoint - selfSize / 2;

    if (selfPos < startPos) {
      const shift = startPos - selfPos;
      childEdges.forEach(edge => shiftSubtree(edge.target, shift));
      selfPos = startPos;
    }

    breadthPositions.set(nodeId, selfPos);
  }

  // Roots sorted by generation then natural order
  const roots = visualNodes
    .filter(n => (inDegree.get(n.id) || 0) === 0)
    .sort((a, b) => {
      if ((a.generation || 1) !== (b.generation || 1)) {
        return (a.generation || 1) - (b.generation || 1);
      }
      return (a.orderWeight ?? 999999999) - (b.orderWeight ?? 999999999);
    });

  let minGen = Infinity;
  visualNodes.forEach(n => {
    minGen = Math.min(minGen, n.generation || 1);
  });
  if (!isFinite(minGen)) minGen = 1;

  let rootCursor = 0;
  roots.forEach(r => {
    const w = measure(r.id);
    place(r.id, rootCursor);
    rootCursor += w + COMPONENT_GAP;
  });

  // Fallback for any disconnected/cyclic nodes not reached
  visualNodes.forEach(n => {
    if (!breadthPositions.has(n.id)) {
      const w = measure(n.id);
      place(n.id, rootCursor);
      rootCursor += w + COMPONENT_GAP;
    }
  });

  const positionsMap = new Map();
  const depthStride = (isVertical ? NODE_HEIGHT : NODE_WIDTH) + DEPTH_GAP;

  visualNodes.forEach(n => {
    const bPos = breadthPositions.get(n.id) || 0;
    const dPos = ((n.generation || 1) - minGen) * depthStride;
    positionsMap.set(
      n.id,
      isVertical
        ? { x: Math.round(bPos), y: Math.round(dPos) }
        : { x: Math.round(dPos), y: Math.round(bPos) }
    );
  });

  return positionsMap;
}

/**
 * Calculates graph layout with attached Couple Cards, exact parent-child centering,
 * branch collapsing, soft-delete filtering, focus mode, and dual direction (TB / LR).
 */
export async function getTreeLayout({
  members,
  unions,
  relationships,
  direction = 'vertical',
  focusMemberId = null,
  branchFilter = 'immediate', // 'immediate' | 'siblings' | 'ancestors' | 'descendants' | 'bloodline'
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
      memberToVisualId: new Map(),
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

  activeMembers = activeMembers.filter(m => !hiddenMemberIds.has(m.id));
  activeUnions = activeUnions.filter(u => !hiddenUnionIds.has(u.id));
  activeRelationships = activeRelationships.filter(r => {
    if (hiddenMemberIds.has(r.childId)) return false;
    if (r.unionId && hiddenUnionIds.has(r.unionId)) return false;
    if (r.singleParentId && hiddenMemberIds.has(r.singleParentId)) return false;
    return true;
  });

  // 3. Handle Focus on Member + Branch Filtering (Nuclear / Siblings / Ancestors / Descendants / Bloodline)
  if (focusMemberId) {
    const relevantMemberIds = new Set([focusMemberId]);

    const addPartnersOf = (memberId) => {
      activeUnions.forEach(u => {
        if (u.partner1Id === memberId || u.partner2Id === memberId) {
          relevantMemberIds.add(u.partner1Id);
          relevantMemberIds.add(u.partner2Id);
        }
      });
    };

    const addImmediateFamily = (targetId, includeSiblings = false) => {
      addPartnersOf(targetId);

      const parentUnionIds = new Set();
      const singleParentIds = new Set();

      activeRelationships.forEach(r => {
        if (r.childId === targetId) {
          if (r.singleParentId) {
            relevantMemberIds.add(r.singleParentId);
            singleParentIds.add(r.singleParentId);
          }
          if (r.unionId) {
            parentUnionIds.add(r.unionId);
            const u = activeUnions.find(x => x.id === r.unionId);
            if (u) {
              relevantMemberIds.add(u.partner1Id);
              relevantMemberIds.add(u.partner2Id);
            }
          }
        }
        if (r.singleParentId === targetId) {
          relevantMemberIds.add(r.childId);
        }
        if (r.unionId) {
          const u = activeUnions.find(x => x.id === r.unionId);
          if (u && (u.partner1Id === targetId || u.partner2Id === targetId)) {
            relevantMemberIds.add(r.childId);
          }
        }
      });

      if (includeSiblings) {
        activeRelationships.forEach(r => {
          const sharesUnion = r.unionId && parentUnionIds.has(r.unionId);
          const sharesSingleParent = r.singleParentId && singleParentIds.has(r.singleParentId);
          if ((sharesUnion || sharesSingleParent) && r.childId) {
            relevantMemberIds.add(r.childId);
            addPartnersOf(r.childId);
          }
        });
      }
    };

    const addAncestors = (startId) => {
      const queue = [startId];
      const visited = new Set([startId]);
      while (queue.length > 0) {
        const curr = queue.shift();
        activeRelationships.forEach(r => {
          if (r.childId !== curr) return;
          const pIds = [];
          if (r.singleParentId) pIds.push(r.singleParentId);
          if (r.unionId) {
            const u = activeUnions.find(x => x.id === r.unionId);
            if (u) pIds.push(u.partner1Id, u.partner2Id);
          }
          pIds.forEach(pId => {
            if (pId) {
              relevantMemberIds.add(pId);
              if (!visited.has(pId)) {
                visited.add(pId);
                queue.push(pId);
              }
            }
          });
        });
      }
    };

    const addDescendants = (startId) => {
      const queue = [startId];
      const visited = new Set([startId]);
      while (queue.length > 0) {
        const curr = queue.shift();
        addPartnersOf(curr);
        activeRelationships.forEach(r => {
          let isParent = r.singleParentId === curr;
          if (!isParent && r.unionId) {
            const u = activeUnions.find(x => x.id === r.unionId);
            if (u && (u.partner1Id === curr || u.partner2Id === curr)) isParent = true;
          }
          if (isParent && r.childId) {
            relevantMemberIds.add(r.childId);
            if (!visited.has(r.childId)) {
              visited.add(r.childId);
              queue.push(r.childId);
            }
          }
        });
      }
    };

    if (branchFilter === 'ancestors') {
      addPartnersOf(focusMemberId);
      addAncestors(focusMemberId);
    } else if (branchFilter === 'descendants') {
      addDescendants(focusMemberId);
    } else if (branchFilter === 'bloodline') {
      addAncestors(focusMemberId);
      addDescendants(focusMemberId);
    } else if (branchFilter === 'siblings') {
      addImmediateFamily(focusMemberId, true);
    } else {
      addImmediateFamily(focusMemberId, false);
    }

    activeMembers = activeMembers.filter(m => relevantMemberIds.has(m.id));
    activeUnions = activeUnions.filter(
      u => relevantMemberIds.has(u.partner1Id) && relevantMemberIds.has(u.partner2Id)
    );
    const validUnionSet = new Set(activeUnions.map(u => u.id));
    activeRelationships = activeRelationships.filter(r => {
      if (!relevantMemberIds.has(r.childId)) return false;
      if (r.unionId) return validUnionSet.has(r.unionId);
      if (r.singleParentId) return relevantMemberIds.has(r.singleParentId);
      return false;
    });
  }

  // Helper map for member lookup
  const memberMap = new Map();
  activeMembers.forEach(m => memberMap.set(m.id, m));

  const hasParentsSet = new Set(activeRelationships.map(r => r.childId));

  // Sort relationships by birth order
  const sortedRelationships = [...activeRelationships].sort((a, b) => {
    const sourceA = a.unionId || a.singleParentId || '';
    const sourceB = b.unionId || b.singleParentId || '';
    if (sourceA !== sourceB) return sourceA.localeCompare(sourceB);
    return getMemberOrderWeight(memberMap.get(a.childId)) - getMemberOrderWeight(memberMap.get(b.childId));
  });

  // 4. Fuse 1-to-1 couples into combined Couple Cards (prioritize active marriages over divorced unions)
  const prioritizedUnions = [...activeUnions].sort((a, b) => {
    const aDiv = a.status === 'divorced' || a.status === 'separated' ? 1 : 0;
    const bDiv = b.status === 'divorced' || b.status === 'separated' ? 1 : 0;
    return aDiv - bDiv;
  });

  const memberToCoupleId = new Map();
  const unionToCoupleId = new Map();
  const couplesList = [];
  const secondaryUnions = [];

  prioritizedUnions.forEach(u => {
    if (!memberToCoupleId.has(u.partner1Id) && !memberToCoupleId.has(u.partner2Id)) {
      const m1 = memberMap.get(u.partner1Id);
      const m2 = memberMap.get(u.partner2Id);
      if (!m1 || !m2) return;

      // Put the member with parents in this tree on the left (partner1) when only one partner has parents
      const m1HasParents = hasParentsSet.has(m1.id);
      const m2HasParents = hasParentsSet.has(m2.id);
      const leftPartner = !m1HasParents && m2HasParents ? m2 : m1;
      const rightPartner = !m1HasParents && m2HasParents ? m1 : m2;

      const coupleId = `couple_${u.id}`;
      memberToCoupleId.set(leftPartner.id, coupleId);
      memberToCoupleId.set(rightPartner.id, coupleId);
      unionToCoupleId.set(u.id, coupleId);

      const gen = Math.max(leftPartner.generation || 1, rightPartner.generation || 1);
      const weight = Math.min(getMemberOrderWeight(leftPartner), getMemberOrderWeight(rightPartner));

      couplesList.push({
        id: coupleId,
        union: u,
        partner1: leftPartner,
        partner2: rightPartner,
        generation: gen,
        orderWeight: weight,
      });
    } else {
      secondaryUnions.push(u);
    }
  });

  const singleMembers = activeMembers.filter(m => !memberToCoupleId.has(m.id));
  const memberToVisualId = new Map();
  activeMembers.forEach(m => {
    memberToVisualId.set(m.id, memberToCoupleId.get(m.id) || m.id);
  });

  // 5. Build unified visual nodes and edges for layout
  const visualNodes = [];

  couplesList.forEach(c => {
    visualNodes.push({
      id: c.id,
      type: 'coupleNode',
      width: isVertical ? COUPLE_WIDTH : NODE_WIDTH,
      height: isVertical ? NODE_HEIGHT : COUPLE_HEIGHT_HORIZONTAL,
      generation: c.generation,
      orderWeight: c.orderWeight,
      coupleData: c,
    });
  });

  singleMembers.forEach(m => {
    visualNodes.push({
      id: m.id,
      type: 'memberNode',
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
      generation: m.generation || 1,
      orderWeight: getMemberOrderWeight(m),
      memberData: m,
    });
  });

  secondaryUnions.forEach(u => {
    const p1 = memberMap.get(u.partner1Id);
    const p2 = memberMap.get(u.partner2Id);
    visualNodes.push({
      id: u.id,
      type: 'unionNode',
      width: UNION_SIZE,
      height: UNION_SIZE,
      generation: Math.max(p1?.generation || 1, p2?.generation || 1),
      orderWeight: 999999999,
      unionData: u,
    });
  });

  const visualEdges = [];
  const inDegreeMap = new Map(visualNodes.map(n => [n.id, 0]));
  const seenVisualEdge = new Set();

  sortedRelationships.forEach(r => {
    const sourceId = r.unionId
      ? unionToCoupleId.get(r.unionId) || r.unionId
      : memberToVisualId.get(r.singleParentId);
    const targetId = memberToVisualId.get(r.childId);
    if (!sourceId || !targetId || sourceId === targetId) return;

    const edgeKey = `${sourceId}->${targetId}`;
    if (!seenVisualEdge.has(edgeKey)) {
      seenVisualEdge.add(edgeKey);
      visualEdges.push({
        id: `v_${r.id}`,
        source: sourceId,
        target: targetId,
        orderWeight: getMemberOrderWeight(memberMap.get(r.childId)),
      });
      inDegreeMap.set(targetId, (inDegreeMap.get(targetId) || 0) + 1);
    }
  });

  // Determine whether pure tree layout applies (no secondary union nodes, max 1 parent node per visual node)
  let isPureForest = secondaryUnions.length === 0;
  if (isPureForest) {
    for (const deg of inDegreeMap.values()) {
      if (deg > 1) {
        isPureForest = false;
        break;
      }
    }
  }

  let positionsMap = new Map();

  if (isPureForest) {
    positionsMap = computeExactTreePositions({
      visualNodes,
      visualEdges,
      isVertical,
    });
  } else {
    // Complex DAG / multi-marriage fallback via ELK
    const elkNodes = visualNodes
      .sort((a, b) => (a.generation - b.generation) || (a.orderWeight - b.orderWeight))
      .map(n => ({
        id: n.id,
        width: n.width,
        height: n.height,
        properties: {
          'org.eclipse.elk.portConstraints': 'FREE',
        },
      }));

    const elkEdges = [];
    secondaryUnions.forEach(u => {
      const s1 = memberToVisualId.get(u.partner1Id);
      const s2 = memberToVisualId.get(u.partner2Id);
      if (s1) elkEdges.push({ id: `sec_${s1}_${u.id}`, sources: [s1], targets: [u.id] });
      if (s2) elkEdges.push({ id: `sec_${s2}_${u.id}`, sources: [s2], targets: [u.id] });
    });

    visualEdges.forEach(e => {
      elkEdges.push({ id: e.id, sources: [e.source], targets: [e.target] });
    });

    const elkGraph = {
      id: 'family_root',
      layoutOptions: {
        'elk.algorithm': 'layered',
        'elk.direction': isVertical ? 'DOWN' : 'RIGHT',
        'elk.spacing.nodeNode': isVertical ? '48' : '64',
        'elk.layered.spacing.nodeNodeBetweenLayers': isVertical ? '84' : '104',
        'elk.layered.spacing.edgeNodeBetweenLayers': '36',
        'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
        'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
        'elk.layered.nodePlacement.bk.fixedAlignment': 'BALANCED',
        'elk.edgeRouting': 'SPLINES',
        'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
      },
      children: elkNodes,
      edges: elkEdges,
    };

    const { default: ELK } = await import('elkjs/lib/elk.bundled.js');
    const elk = new ELK();
    const layoutResult = await elk.layout(elkGraph);
    layoutResult.children.forEach(c => {
      positionsMap.set(c.id, { x: Math.round(c.x), y: Math.round(c.y) });
    });

    // Center secondary union nodes neatly between their partner visual nodes
    secondaryUnions.forEach(u => {
      const s1Id = memberToVisualId.get(u.partner1Id);
      const s2Id = memberToVisualId.get(u.partner2Id);
      const p1 = positionsMap.get(s1Id);
      const p2 = positionsMap.get(s2Id);
      const n1 = visualNodes.find(v => v.id === s1Id);
      const n2 = visualNodes.find(v => v.id === s2Id);

      if (p1 && p2 && n1 && n2) {
        if (isVertical) {
          const c1 = p1.x + n1.width / 2;
          const c2 = p2.x + n2.width / 2;
          positionsMap.set(u.id, {
            x: Math.round((c1 + c2 - UNION_SIZE) / 2),
            y: Math.round(Math.max(p1.y + n1.height, p2.y + n2.height) + 24),
          });
        } else {
          const c1 = p1.y + n1.height / 2;
          const c2 = p2.y + n2.height / 2;
          positionsMap.set(u.id, {
            x: Math.round(Math.max(p1.x + n1.width, p2.x + n2.width) + 24),
            y: Math.round((c1 + c2 - UNION_SIZE) / 2),
          });
        }
      }
    });
  }

  // 6. Format React Flow Nodes (O(V + M + R) pre-indexed Maps for fast 500+ member trees)
  const memberByIdMap = new Map(members.map(m => [m.id, m]));
  const unionChildCountMap = new Map();
  relationships.forEach(r => {
    if (r.unionId) {
      unionChildCountMap.set(r.unionId, (unionChildCountMap.get(r.unionId) || 0) + 1);
    }
  });
  const singleParentChildCountMap = new Map();
  activeRelationships.forEach(r => {
    if (r.singleParentId) {
      singleParentChildCountMap.set(r.singleParentId, (singleParentChildCountMap.get(r.singleParentId) || 0) + 1);
    }
  });

  const rfNodes = [];

  visualNodes.forEach(v => {
    const pos = positionsMap.get(v.id) || { x: 0, y: 0 };

    if (v.type === 'coupleNode') {
      const { union, partner1, partner2 } = v.coupleData;
      const childCount = unionChildCountMap.get(union.id) || 0;
      const isCollapsed = collapsedUnionIds.has(union.id);

      rfNodes.push({
        id: v.id,
        type: 'coupleNode',
        position: pos,
        width: v.width,
        height: v.height,
        initialWidth: v.width,
        initialHeight: v.height,
        data: {
          id: v.id,
          union,
          partner1,
          partner2,
          direction,
          childCount,
          isCollapsed,
        },
      });
    } else if (v.type === 'memberNode') {
      const m = v.memberData;
      const childCount = singleParentChildCountMap.get(m.id) || 0;
      const isCollapsed = collapsedMemberIds.has(m.id);

      rfNodes.push({
        id: m.id,
        type: 'memberNode',
        position: pos,
        width: v.width,
        height: v.height,
        initialWidth: v.width,
        initialHeight: v.height,
        data: {
          ...m,
          direction,
          hasSingleParentChildren: childCount > 0,
          childCount,
          isCollapsed,
        },
      });
    } else if (v.type === 'unionNode') {
      const u = v.unionData;
      const p1 = memberByIdMap.get(u.partner1Id);
      const p2 = memberByIdMap.get(u.partner2Id);
      const childCount = unionChildCountMap.get(u.id) || 0;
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
    }
  });

  // 7. Format React Flow Edges
  const rfEdges = [];

  secondaryUnions.forEach(u => {
    const isDivorced = u.status === 'divorced' || u.status === 'separated';
    const edgeStyle = isDivorced
      ? { stroke: '#ef4444', strokeWidth: 2, strokeDasharray: '4 4' }
      : { stroke: '#94a3b8', strokeWidth: 2 };

    const s1 = memberToVisualId.get(u.partner1Id);
    const s2 = memberToVisualId.get(u.partner2Id);

    if (s1) {
      rfEdges.push({
        id: `edge_${u.partner1Id}_${u.id}`,
        source: s1,
        sourceHandle: 'bottom',
        target: u.id,
        type: 'smoothstep',
        style: edgeStyle,
        animated: false,
      });
    }
    if (s2) {
      rfEdges.push({
        id: `edge_${u.partner2Id}_${u.id}`,
        source: s2,
        sourceHandle: 'bottom',
        target: u.id,
        type: 'smoothstep',
        style: edgeStyle,
        animated: false,
      });
    }
  });

  activeRelationships.forEach(r => {
    const sourceVisualId = r.unionId
      ? unionToCoupleId.get(r.unionId) || r.unionId
      : memberToVisualId.get(r.singleParentId);
    const targetVisualId = memberToVisualId.get(r.childId);
    if (!sourceVisualId || !targetVisualId) return;

    const targetIsCouple = Boolean(memberToCoupleId.get(r.childId));
    const sourceIsUnionNode = secondaryUnions.some(u => u.id === sourceVisualId);

    let edgeStyle = { stroke: '#64748b', strokeWidth: 2 };
    if (r.relationshipType === 'adoptive') {
      edgeStyle = { stroke: '#8b5cf6', strokeWidth: 2.5, strokeDasharray: '6 4' };
    } else if (r.relationshipType === 'foster' || r.relationshipType === 'guardian') {
      edgeStyle = { stroke: '#f59e0b', strokeWidth: 2.5, strokeDasharray: '3 3' };
    }

    rfEdges.push({
      id: `rel_${r.id}`,
      source: sourceVisualId,
      sourceHandle: sourceIsUnionNode ? undefined : 'bottom',
      target: targetVisualId,
      targetHandle: targetIsCouple ? r.childId : 'top',
      type: 'smoothstep',
      style: edgeStyle,
      animated: false,
      data: {
        relationshipType: r.relationshipType,
      },
    });
  });

  // 8. Calculate Generation Bands Bounds
  const genMap = new Map();
  visualNodes.forEach(v => {
    if (v.type === 'unionNode') return;
    const pos = positionsMap.get(v.id);
    if (!pos) return;
    const gen = v.generation || 1;
    const val = isVertical ? pos.y : pos.x;
    const size = isVertical ? v.height : v.width;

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

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  visualNodes.forEach(v => {
    const pos = positionsMap.get(v.id);
    if (!pos) return;
    minX = Math.min(minX, pos.x);
    maxX = Math.max(maxX, pos.x + v.width);
    minY = Math.min(minY, pos.y);
    maxY = Math.max(maxY, pos.y + v.height);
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
    memberToVisualId,
  };
}
