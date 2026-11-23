import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ReactFlow,
  Background,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';

import MemberCardNode from '../members/MemberCardNode.jsx';
import UnionNode from '../unions/UnionNode.jsx';
import ProfileDrawer from '../members/ProfileDrawer.jsx';
import EditMemberModal from '../members/EditMemberModal.jsx';
import UnionDetailsModal from '../unions/UnionDetailsModal.jsx';
import CommandPalette from './CommandPalette.jsx';
import QuickAddModal from './QuickAddModal.jsx';
import TreeControls from './TreeControls.jsx';
import TrashArchiveDrawer from './TrashArchiveDrawer.jsx';
import FamilyStatsModal from './FamilyStatsModal.jsx';
import ExportModal from './ExportModal.jsx';
import NewFamilyModal from './NewFamilyModal.jsx';
import JoinFamilyModal from './JoinFamilyModal.jsx';

import InviteModal from '../collaboration/InviteModal.jsx';
import CollaboratorsModal from '../collaboration/CollaboratorsModal.jsx';
import ActivityDrawer from '../collaboration/ActivityDrawer.jsx';

import { getTreeLayout } from '../../utils/layoutEngine.js';
import { INITIAL_FAMILY_DATA } from '../../data/mockFamilyData.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useNavigate } from 'react-router-dom';
import {
  authAPI,
  familyAPI,
  memberAPI,
  unionAPI,
  relationshipAPI,
  activityAPI,
  setAccessToken,
} from '../../services/api.js';

const nodeTypes = {
  memberNode: MemberCardNode,
  unionNode: UnionNode,
};

const isMongoId = (id) => typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);

const PRESET_BIRTH_ORDERS = {
  'venkata narasa': 1,
  'haribabu': 2,
  'aruna': 3,
  'srinivasa': 4,
  'rama raju': 2,
};

function normalizeData(treeResponse, activeUserId = null) {
  const rawMembers = (treeResponse.members || []).map(m => {
    let bOrder = (m.birthOrder !== undefined && m.birthOrder !== null && m.birthOrder !== '') ? Number(m.birthOrder) : null;
    if (!bOrder && m.firstName) {
      const lower = m.firstName.toLowerCase();
      for (const [key, val] of Object.entries(PRESET_BIRTH_ORDERS)) {
        if (lower.includes(key)) {
          bOrder = val;
          break;
        }
      }
    }
    return {
      ...m,
      id: (m._id || m.id).toString(),
      birthOrder: bOrder,
    };
  });

  const unions = (treeResponse.unions || []).map(u => ({
    ...u,
    id: (u._id || u.id).toString(),
    partner1Id: (u.partner1Id?._id || u.partner1Id || '').toString(),
    partner2Id: (u.partner2Id?._id || u.partner2Id || '').toString(),
  }));

  const relationships = (treeResponse.relationships || []).map(r => ({
    ...r,
    id: (r._id || r.id).toString(),
    unionId: r.unionId ? (r.unionId._id || r.unionId).toString() : null,
    singleParentId: r.singleParentId ? (r.singleParentId._id || r.singleParentId).toString() : null,
    childId: (r.childId?._id || r.childId || '').toString(),
  }));

  // Auto-pair multiple single parents sharing the same child into a marriage Union
  const childToSingleParentRels = new Map();
  relationships.forEach(r => {
    if (r.singleParentId && r.childId) {
      const list = childToSingleParentRels.get(r.childId) || [];
      list.push(r);
      childToSingleParentRels.set(r.childId, list);
    }
  });

  const relsToRemove = new Set();
  const relsToAdd = [];

  childToSingleParentRels.forEach((parentRels, childId) => {
    if (parentRels.length >= 2) {
      const p1Id = parentRels[0].singleParentId;
      const p2Id = parentRels[1].singleParentId;

      let existingUnion = unions.find(u =>
        (u.partner1Id === p1Id && u.partner2Id === p2Id) ||
        (u.partner1Id === p2Id && u.partner2Id === p1Id)
      );

      if (!existingUnion) {
        const p1 = rawMembers.find(m => m.id === p1Id);
        const p2 = rawMembers.find(m => m.id === p2Id);
        const isP1Male = p1?.gender === 'male';
        const partner1Id = isP1Male ? p1Id : p2Id;
        const partner2Id = isP1Male ? p2Id : p1Id;
        existingUnion = {
          id: `union_${partner1Id}_${partner2Id}`,
          _id: `union_${partner1Id}_${partner2Id}`,
          familyId: (treeResponse.family?._id || treeResponse.family?.id || 'fam_001').toString(),
          partner1Id,
          partner2Id,
          status: 'married',
          marriageDate: null,
          divorceDate: null,
          notes: '',
        };
        unions.push(existingUnion);
      }

      relsToRemove.add(parentRels[0].id);
      relsToRemove.add(parentRels[1].id);

      relsToAdd.push({
        id: `rel_${childId}_${existingUnion.id}`,
        _id: `rel_${childId}_${existingUnion.id}`,
        familyId: (treeResponse.family?._id || treeResponse.family?.id || 'fam_001').toString(),
        unionId: existingUnion.id,
        childId,
        relationshipType: parentRels[0].relationshipType || 'biological',
      });
    }
  });

  const finalRelationships = relationships
    .filter(r => !relsToRemove.has(r.id))
    .concat(relsToAdd);

  // Dynamically compute true genealogical generations
  // Roots (members with no parents) = Gen 1, their children = Gen 2, etc.
  const childToParents = new Map();
  rawMembers.forEach(m => childToParents.set(m.id, []));

  finalRelationships.forEach(r => {
    if (!r.childId) return;
    const parents = [];
    if (r.singleParentId) {
      parents.push(r.singleParentId);
    } else if (r.unionId) {
      const u = unions.find(x => x.id === r.unionId);
      if (u) {
        if (u.partner1Id) parents.push(u.partner1Id);
        if (u.partner2Id) parents.push(u.partner2Id);
      }
    }
    const curr = childToParents.get(r.childId) || [];
    childToParents.set(r.childId, [...curr, ...parents]);
  });

  const genMap = new Map();
  const visited = new Set();

  function getGen(memberId) {
    if (genMap.has(memberId)) return genMap.get(memberId);
    if (visited.has(memberId)) return 1;
    visited.add(memberId);

    const parents = childToParents.get(memberId) || [];
    if (parents.length === 0) {
      return 1;
    }

    let maxParentGen = 1;
    for (const pId of parents) {
      const pGen = getGen(pId);
      if (pGen > maxParentGen) maxParentGen = pGen;
    }
    const computed = maxParentGen + 1;
    genMap.set(memberId, computed);
    return computed;
  }

  // Pass 1: compute blood ancestor generations
  rawMembers.forEach(m => {
    visited.clear();
    const g = getGen(m.id);
    genMap.set(m.id, g);
  });

  // Pass 2: propagate generations through marriage unions so spouses share the same generation
  let genChanged = true;
  for (let pass = 0; pass < 3 && genChanged; pass++) {
    genChanged = false;
    unions.forEach(u => {
      const g1 = genMap.get(u.partner1Id) || 1;
      const g2 = genMap.get(u.partner2Id) || 1;
      if (g1 > g2) {
        genMap.set(u.partner2Id, g1);
        genChanged = true;
      } else if (g2 > g1) {
        genMap.set(u.partner1Id, g2);
        genChanged = true;
      }
    });
  }

  const finalMembers = rawMembers.map(m => ({
    ...m,
    generation: genMap.get(m.id) || 1,
  }));

  return {
    familyInfo: {
      id: (treeResponse.family?._id || treeResponse.family?.id || 'fam_001').toString(),
      _id: (treeResponse.family?._id || treeResponse.family?.id || 'fam_001').toString(),
      familyName: treeResponse.family?.familyName || 'Family Tree',
      familyCode: treeResponse.family?.familyCode || '',
      description: treeResponse.family?.description || '',
      defaultLayout: treeResponse.family?.defaultLayout || 'vertical',
    },
    members: finalMembers,
    unions,
    relationships: finalRelationships,
    currentUserId: activeUserId || (treeResponse.family?.createdBy ? treeResponse.family.createdBy.toString() : 'user_bhanu_001'),
  };
}

function FamilyTreeCanvasInternal({ isDemoMode = false }) {
  const reactFlow = useReactFlow();
  const { user, logout } = useAuth();
  const { isDark } = useTheme();
  const navigate = useNavigate();

  // Core Data & Layout State
  const [familyData, setFamilyData] = useState(INITIAL_FAMILY_DATA);
  const [direction, setDirection] = useState('vertical'); // 'vertical' | 'horizontal'
  const [focusMemberId, setFocusMemberId] = useState(null);
  const [collapsedUnionIds, setCollapsedUnionIds] = useState(new Set());
  const [collapsedMemberIds, setCollapsedMemberIds] = useState(new Set());
  const [privacyMode, setPrivacyMode] = useState('editor'); // 'editor' | 'viewer'

  // Database & Family Trees State
  const [availableFamilies, setAvailableFamilies] = useState([]);
  const [isLiveDb, setIsLiveDb] = useState(false);
  const [isNewTreeOpen, setIsNewTreeOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [joinCodeParam, setJoinCodeParam] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => prev === msg ? null : prev);
    }, 3500);
  }, []);

  // Collaboration State
  const [collaborators, setCollaborators] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [activities, setActivities] = useState([]);

  // Modals & Panels State
  const [selectedMember, setSelectedMember] = useState(null);
  const [editingMember, setEditingMember] = useState(null);
  const [selectedUnion, setSelectedUnion] = useState(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isCollaboratorsOpen, setIsCollaboratorsOpen] = useState(false);
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [quickAddConfig, setQuickAddConfig] = useState({ isOpen: false, targetMember: null, mode: 'child' });

  // React Flow State
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [isLayoutLoading, setIsLayoutLoading] = useState(true);

  // Layout Fix / Lock State & Custom Positions Persistence
  const [isLayoutFixed, setIsLayoutFixed] = useState(() => {
    const saved = localStorage.getItem('familytree_layout_fixed');
    return saved !== null ? saved === 'true' : true;
  });

  const [customPositions, setCustomPositions] = useState(() => {
    try {
      const saved = localStorage.getItem('familytree_positions_default');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  const hasInitialFitViewRef = useRef(false);

  // Helper to log activities
  const logActivity = useCallback((action, summary) => {
    setActivities(prev => [
      {
        id: `act_${Date.now()}`,
        performedBy: { name: "Bhanu Varma" },
        action,
        summary,
        timestamp: "Just now",
      },
      ...prev,
    ]);
  }, []);

  // Trigger quick add from anywhere
  const handleTriggerQuickAdd = useCallback((targetMember, mode) => {
    setQuickAddConfig({
      isOpen: true,
      targetMember,
      mode,
    });
  }, []);

  // Toggle Collapse on Unions
  const handleToggleCollapseUnion = useCallback((unionId) => {
    setCollapsedUnionIds(prev => {
      const next = new Set(prev);
      if (next.has(unionId)) next.delete(unionId);
      else next.add(unionId);
      return next;
    });
  }, []);

  // Toggle Collapse on Single-Parent Members
  const handleToggleCollapseMember = useCallback((memberId) => {
    setCollapsedMemberIds(prev => {
      const next = new Set(prev);
      if (next.has(memberId)) next.delete(memberId);
      else next.add(memberId);
      return next;
    });
  }, []);

  // Recalculate layout
  const refreshLayout = useCallback(async (
    dir = direction,
    focusId = focusMemberId,
    data = familyData,
    cUnions = collapsedUnionIds,
    cMembers = collapsedMemberIds,
    privMode = privacyMode,
    positionsOverride = null
  ) => {
    setIsLayoutLoading(true);
    try {
      const { nodes: layoutNodes, edges: layoutEdges, generationBands: bands } = await getTreeLayout({
        members: data.members,
        unions: data.unions,
        relationships: data.relationships,
        direction: dir,
        focusMemberId: focusId,
        collapsedUnionIds: cUnions,
        collapsedMemberIds: cMembers,
      });

      // Active custom positions (from override, state, or localStorage)
      const famId = data.familyInfo?._id || data.familyInfo?.id || 'default';
      let activePositions = positionsOverride !== null ? positionsOverride : customPositions;
      if (positionsOverride === null && Object.keys(activePositions).length === 0) {
        try {
          const stored = localStorage.getItem(`familytree_positions_${famId}`) || localStorage.getItem('familytree_positions_default');
          if (stored) {
            activePositions = JSON.parse(stored);
          }
        } catch (e) {}
      }

      // Inject interactive callbacks into node data & preserve custom positions
      const hydratedNodes = layoutNodes.map(node => {
        const savedPos = activePositions[node.id];
        const finalPos = savedPos ? { x: savedPos.x, y: savedPos.y } : node.position;

        if (node.type === 'memberNode') {
          return {
            ...node,
            position: finalPos,
            data: {
              ...node.data,
              privacyMode: privMode,
              onQuickAdd: handleTriggerQuickAdd,
              onToggleCollapse: handleToggleCollapseMember,
            },
          };
        }
        if (node.type === 'unionNode') {
          return {
            ...node,
            position: finalPos,
            data: {
              ...node.data,
              onToggleCollapse: handleToggleCollapseUnion,
            },
          };
        }
        return {
          ...node,
          position: finalPos,
        };
      });

      setNodes(hydratedNodes);
      setEdges(layoutEdges);

      // Only fit view automatically on initial mount, preventing unwanted viewport jumps on edits/clicks
      if (!hasInitialFitViewRef.current) {
        hasInitialFitViewRef.current = true;
        setTimeout(() => {
          reactFlow.fitView({ padding: 0.2, duration: 600 });
        }, 50);
      }
    } catch (err) {
      console.error("Layout calculation failed:", err);
    } finally {
      setIsLayoutLoading(false);
    }
  }, [
    direction,
    focusMemberId,
    familyData,
    collapsedUnionIds,
    collapsedMemberIds,
    privacyMode,
    customPositions,
    reactFlow,
    setNodes,
    setEdges,
    handleTriggerQuickAdd,
    handleToggleCollapseMember,
    handleToggleCollapseUnion,
  ]);

  // Toggle Fix Layout (Lock/Unlock)
  const handleToggleFixLayout = useCallback(() => {
    setIsLayoutFixed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('familytree_layout_fixed', String(next));
      } catch (e) {}

      if (next) {
        // Freeze and capture all current positions from React Flow nodes
        const currentNodes = reactFlow.getNodes();
        const newPositions = {};
        currentNodes.forEach(node => {
          if (node.id && node.position) {
            newPositions[node.id] = {
              x: Math.round(node.position.x),
              y: Math.round(node.position.y),
            };
          }
        });
        setCustomPositions(newPositions);
        const famId = familyData.familyInfo?._id || familyData.familyInfo?.id || 'default';
        try {
          localStorage.setItem(`familytree_positions_${famId}`, JSON.stringify(newPositions));
          localStorage.setItem('familytree_positions_default', JSON.stringify(newPositions));
        } catch (e) {
          console.warn("Failed to persist custom positions to localStorage:", e);
        }
        showToast("Tree layout fixed! Positions locked.");
      } else {
        showToast("Arrange mode enabled. Drag cards to align your tree, then click 'Fix Layout'.");
      }
      return next;
    });
  }, [reactFlow, familyData.familyInfo, showToast]);

  // Handle Drag Stop: record new position and auto-center marriage union heart between spouses
  const handleNodeDragStop = useCallback((event, node) => {
    if (isLayoutFixed) return;

    setCustomPositions(prev => {
      const next = {
        ...prev,
        [node.id]: {
          x: Math.round(node.position.x),
          y: Math.round(node.position.y),
        },
      };

      // If dragged node is a member, check if they belong to any unions
      // and re-center the union heart node between the partners
      if (node.type === 'memberNode') {
        const memberUnions = (familyData.unions || []).filter(
          u => u.partner1Id === node.id || u.partner2Id === node.id
        );

        memberUnions.forEach(u => {
          const partnerId = u.partner1Id === node.id ? u.partner2Id : u.partner1Id;
          const partnerPos = next[partnerId] || nodes.find(n => n.id === partnerId)?.position;

          if (partnerPos) {
            const p1Pos = u.partner1Id === node.id ? node.position : partnerPos;
            const p2Pos = u.partner2Id === node.id ? node.position : partnerPos;

            const isVert = direction === 'vertical';
            let uPos;
            if (isVert) {
              const centerX = Math.round((p1Pos.x + p2Pos.x + 250 - 36) / 2);
              const targetY = Math.round(Math.max(p1Pos.y, p2Pos.y) + 100 + 24);
              uPos = { x: centerX, y: targetY };
            } else {
              const centerY = Math.round((p1Pos.y + p2Pos.y + 100 - 36) / 2);
              const targetX = Math.round(Math.max(p1Pos.x, p2Pos.x) + 250 + 24);
              uPos = { x: targetX, y: centerY };
            }
            next[u.id] = uPos;

            // Also update the union node position in React Flow's live nodes state
            setNodes(nds => nds.map(n => n.id === u.id ? { ...n, position: uPos } : n));
          }
        });
      }

      const famId = familyData.familyInfo?._id || familyData.familyInfo?.id || 'default';
      try {
        localStorage.setItem(`familytree_positions_${famId}`, JSON.stringify(next));
        localStorage.setItem('familytree_positions_default', JSON.stringify(next));
      } catch (e) {
        console.warn("Failed to persist custom positions:", e);
      }
      return next;
    });
  }, [isLayoutFixed, familyData.unions, familyData.familyInfo, nodes, direction, setNodes]);

  // Reset to Auto Layout (clear custom positions and re-run ELK algorithm)
  const handleResetToAutoLayout = useCallback(() => {
    const famId = familyData.familyInfo?._id || familyData.familyInfo?.id || 'default';
    try {
      localStorage.removeItem(`familytree_positions_${famId}`);
      localStorage.removeItem('familytree_positions_default');
    } catch (e) {}
    setCustomPositions({});
    refreshLayout(direction, focusMemberId, familyData, collapsedUnionIds, collapsedMemberIds, privacyMode, {});
    setTimeout(() => {
      reactFlow.fitView({ padding: 0.2, duration: 600 });
    }, 100);
    showToast("Reset to automatic layout.");
  }, [familyData, direction, focusMemberId, collapsedUnionIds, collapsedMemberIds, privacyMode, refreshLayout, reactFlow, showToast]);

  // Keep stable refs to avoid re-render feedback loops
  const refreshLayoutRef = useRef(refreshLayout);
  refreshLayoutRef.current = refreshLayout;

  const directionRef = useRef(direction);
  directionRef.current = direction;

  const focusMemberIdRef = useRef(focusMemberId);
  focusMemberIdRef.current = focusMemberId;

  // Load Tree from MongoDB
  const loadFamilyFromDb = useCallback(async (familyId, includeArchived = true) => {
    if (!isMongoId(familyId)) {
      console.warn("Invalid family ID passed to loadFamilyFromDb:", familyId);
      return false;
    }
    try {
      const res = await familyAPI.getCompleteTree(familyId, includeArchived);
      if (res.success && res.family) {
        const normalized = normalizeData(res, user?._id || user?.id);
        setFamilyData(normalized);
        setIsLiveDb(true);

        // Load custom positions for this family if saved
        const famId = (res.family?._id || res.family?.id || familyId).toString();
        let savedPositions = {};
        try {
          const stored = localStorage.getItem(`familytree_positions_${famId}`) || localStorage.getItem('familytree_positions_default');
          if (stored) {
            savedPositions = JSON.parse(stored);
          }
        } catch (e) {}
        setCustomPositions(savedPositions);

        refreshLayoutRef.current(directionRef.current, focusMemberIdRef.current, normalized, undefined, undefined, undefined, savedPositions);

        // Fetch activity logs for this family
        try {
          const actRes = await activityAPI.getActivityLogs(familyId);
          if (actRes.success && actRes.logs) {
            setActivities(actRes.logs);
          }
        } catch (e) {}

        // Auto-heal in DB: If any child in DB has 2 single parents without a union, unite them in MongoDB
        const singleParentsByChild = new Map();
        (res.relationships || []).forEach(r => {
          if (r.singleParentId && r.childId) {
            const cId = (r.childId?._id || r.childId).toString();
            const list = singleParentsByChild.get(cId) || [];
            list.push(r);
            singleParentsByChild.set(cId, list);
          }
        });

        for (const [cId, pRels] of singleParentsByChild.entries()) {
          if (pRels.length >= 2) {
            const p1 = (pRels[0].singleParentId?._id || pRels[0].singleParentId).toString();
            const p2 = (pRels[1].singleParentId?._id || pRels[1].singleParentId).toString();
            const existingU = (res.unions || []).find(u => {
              const uP1 = (u.partner1Id?._id || u.partner1Id).toString();
              const uP2 = (u.partner2Id?._id || u.partner2Id).toString();
              return (uP1 === p1 && uP2 === p2) || (uP1 === p2 && uP2 === p1);
            });

            if (!existingU) {
              try {
                const uRes = await unionAPI.createUnion({
                  familyId,
                  partner1Id: p1,
                  partner2Id: p2,
                  status: 'married',
                });
                const newUnionId = uRes.union?._id || uRes.union?.id;
                if (newUnionId) {
                  await relationshipAPI.deleteRelationship(pRels[0]._id || pRels[0].id);
                  await relationshipAPI.deleteRelationship(pRels[1]._id || pRels[1].id);
                  await relationshipAPI.addRelationship({
                    familyId,
                    unionId: newUnionId,
                    childId: cId,
                    relationshipType: 'biological',
                  });
                }
              } catch (autoErr) {
                console.warn("Auto-healing parents union in MongoDB:", autoErr);
              }
            }
          }
        }

        // Auto-persist birth orders in MongoDB for designated members if not already stored
        for (const m of (res.members || [])) {
          if (m.birthOrder === null || m.birthOrder === undefined || m.birthOrder === '') {
            const lower = (m.firstName || '').toLowerCase();
            for (const [key, val] of Object.entries(PRESET_BIRTH_ORDERS)) {
              if (lower.includes(key)) {
                try {
                  await memberAPI.updateMember(m._id || m.id, { birthOrder: val });
                } catch (e) {
                  console.warn(`Could not persist birthOrder for ${m.firstName}:`, e);
                }
                break;
              }
            }
          }
        }

        return true;
      }
    } catch (err) {
      console.warn("Could not load family from DB:", err);
    }
    return false;
  }, [user]);

  // Initial Load Sequence - run only once on mount or mode switch
  const isInitializedRef = useRef(false);
  useEffect(() => {
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;

    async function initConnection() {
      if (isDemoMode) {
        setIsLiveDb(false);
        setFamilyData(INITIAL_FAMILY_DATA);
        let savedPositions = {};
        try {
          const stored = localStorage.getItem('familytree_positions_default');
          if (stored) savedPositions = JSON.parse(stored);
        } catch (e) {}
        setCustomPositions(savedPositions);
        refreshLayoutRef.current(directionRef.current, focusMemberIdRef.current, INITIAL_FAMILY_DATA, undefined, undefined, undefined, savedPositions);
        return;
      }

      try {
        // Fetch user's family trees from MongoDB
        const famsRes = await familyAPI.getMyFamilies();
        if (famsRes.success && famsRes.families?.length > 0) {
          setAvailableFamilies(famsRes.families);
          const firstFamily = famsRes.families[0];
          await loadFamilyFromDb(firstFamily._id);
        } else {
          // New user with no trees in DB yet: automatically create their personal family tree document
          const defaultFamName = `${user?.name ? user.name.split(' ')[0] + "'s" : 'My'} Family Tree`;
          const createRes = await familyAPI.createFamily({
            familyName: defaultFamName,
            description: 'My family ancestry and heritage',
          });
          if (createRes.success && createRes.family) {
            setAvailableFamilies([createRes.family]);
            await loadFamilyFromDb(createRes.family._id);
            showToast(`Created "${defaultFamName}" in database!`);
          } else {
            setIsLiveDb(false);
            setFamilyData(INITIAL_FAMILY_DATA);
            let savedPositions = {};
            try {
              const stored = localStorage.getItem('familytree_positions_default');
              if (stored) savedPositions = JSON.parse(stored);
            } catch (e) {}
            setCustomPositions(savedPositions);
            refreshLayoutRef.current(directionRef.current, focusMemberIdRef.current, INITIAL_FAMILY_DATA, undefined, undefined, undefined, savedPositions);
          }
        }
      } catch (err) {
        console.warn("API server not reachable, using offline mode:", err);
        setIsLiveDb(false);
        setFamilyData(INITIAL_FAMILY_DATA);
        let savedPositions = {};
        try {
          const stored = localStorage.getItem('familytree_positions_default');
          if (stored) savedPositions = JSON.parse(stored);
        } catch (e) {}
        setCustomPositions(savedPositions);
        refreshLayoutRef.current(directionRef.current, focusMemberIdRef.current, INITIAL_FAMILY_DATA, undefined, undefined, undefined, savedPositions);
      }
    }

    // Check for direct join link param (?join=CODE)
    const urlParams = new URLSearchParams(window.location.search);
    const joinCode = urlParams.get('join');
    if (joinCode) {
      setJoinCodeParam(joinCode.toUpperCase());
      setIsJoinOpen(true);
    }

    initConnection();
  }, [isDemoMode, user, loadFamilyFromDb, showToast]);

  // Sync layout on direction/privacy/collapse change
  useEffect(() => {
    refreshLayout(direction, focusMemberId, familyData, collapsedUnionIds, collapsedMemberIds, privacyMode);
  }, [direction, focusMemberId, collapsedUnionIds, collapsedMemberIds, privacyMode]);

  // Handle Node Clicks
  const handleNodeClick = useCallback((event, node) => {
    if (node.type === 'memberNode') {
      const member = familyData.members.find(m => m.id === node.id);
      setSelectedMember(member || null);
    } else if (node.type === 'unionNode') {
      const union = familyData.unions.find(u => u.id === node.id);
      setSelectedUnion(union || null);
    }
  }, [familyData]);

  // Toggle layout direction
  const handleToggleDirection = useCallback(() => {
    const nextDir = direction === 'vertical' ? 'horizontal' : 'vertical';
    setDirection(nextDir);
  }, [direction]);

  // Focus on member
  const handleFocusMember = useCallback((memberId) => {
    setFocusMemberId(memberId);
    setSelectedMember(null);
  }, []);

  // Reset focus mode
  const handleResetFocus = useCallback(() => {
    setFocusMemberId(null);
  }, []);

  // Search Spotlight Selection
  const handleSelectFromSearch = useCallback((member) => {
    const node = nodes.find(n => n.id === member.id);
    if (node) {
      reactFlow.setCenter(node.position.x + 125, node.position.y + 50, {
        zoom: 1.25,
        duration: 800,
      });
      setSelectedMember(member);
    }
  }, [nodes, reactFlow]);

  // Center on logged-in user
  const handleCenterOnMe = useCallback(() => {
    const myProfile = familyData.members.find(m => m.userId && !m.isDeleted);
    if (myProfile) {
      handleSelectFromSearch(myProfile);
    }
  }, [familyData, handleSelectFromSearch]);

  // Switch Active Family
  const handleSelectFamily = useCallback(async (family) => {
    const familyId = family._id || family.id;
    await loadFamilyFromDb(familyId);
    showToast(`Loaded "${family.familyName}" from database`);
  }, [loadFamilyFromDb, showToast]);

  // CREATE NEW FAMILY TREE IN DATABASE!
  const handleCreateNewFamily = useCallback(async ({ familyName, description, rootMember, familyCode }) => {
    try {
      // 1. Create family in MongoDB
      const famRes = await familyAPI.createFamily({ familyName, description, familyCode });
      const createdFamily = famRes.family;

      // 2. Create root member in MongoDB if provided
      if (rootMember) {
        await memberAPI.addMember({
          familyId: createdFamily._id,
          ...rootMember,
        });
      }

      // 3. Update available families list
      setAvailableFamilies(prev => [createdFamily, ...prev]);

      // 4. Load the brand new family tree
      await loadFamilyFromDb(createdFamily._id);

      showToast(`🎉 "${familyName}" created & saved to database!`);
      logActivity(
        'MEMBER_CREATED',
        rootMember
          ? `Created new family tree "${familyName}" with founding member ${rootMember.firstName}`
          : `Created new blank family tree "${familyName}"`
      );
    } catch (err) {
      console.error("Error creating tree in MongoDB:", err);
      // Offline fallback
      const newFamId = `fam_${Date.now()}`;
      const customTree = {
        familyInfo: { id: newFamId, _id: newFamId, familyName, familyCode: familyCode || 'FAM-OFFLINE', description, defaultLayout: 'vertical' },
        members: rootMember ? [{ id: `mem_${Date.now()}`, _id: `mem_${Date.now()}`, ...rootMember, familyId: newFamId }] : [],
        unions: [],
        relationships: [],
        currentUserId: 'user_bhanu_001',
      };
      setFamilyData(customTree);
      refreshLayout(direction, null, customTree);
      showToast(`Created tree "${familyName}" (offline mode)`);
    }
  }, [direction, loadFamilyFromDb, logActivity, refreshLayout, showToast]);

  // JOIN FAMILY TREE BY ID / CODE (In MongoDB)
  const handleJoinFamily = useCallback(async (codeToJoin) => {
    try {
      const res = await familyAPI.joinFamily(codeToJoin);
      if (res.success && res.family) {
        const joinedFam = res.family;
        setAvailableFamilies(prev => {
          const exists = prev.some(f => (f._id || f.id) === (joinedFam._id || joinedFam.id));
          return exists ? prev : [joinedFam, ...prev];
        });

        await loadFamilyFromDb(joinedFam._id);
        showToast(res.message || `🎉 Successfully joined "${joinedFam.familyName}"!`);

        // Clean query params from URL if present
        if (window.location.search.includes('join=')) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }
    } catch (err) {
      console.error("Join family error:", err);
      throw err;
    }
  }, [loadFamilyFromDb, showToast]);

  // Delete Entire Family Tree from MongoDB
  const handleDeleteFamily = useCallback(async (familyId) => {
    if (!window.confirm("Are you sure you want to delete this family tree from the database? This cannot be undone.")) {
      return;
    }
    try {
      await familyAPI.deleteFamily(familyId);
      showToast("🗑️ Family tree deleted from database.");
      
      const famsRes = await familyAPI.getMyFamilies();
      const remaining = famsRes.families || [];
      setAvailableFamilies(remaining);

      if (remaining.length > 0) {
        await loadFamilyFromDb(remaining[0]._id);
      } else {
        // Automatically create a fresh tree in MongoDB
        const defaultFamName = `${user?.name ? user.name.split(' ')[0] + "'s" : 'My'} Family Tree`;
        const createRes = await familyAPI.createFamily({
          familyName: defaultFamName,
          description: 'My family ancestry and heritage',
        });
        if (createRes.success && createRes.family) {
          setAvailableFamilies([createRes.family]);
          await loadFamilyFromDb(createRes.family._id);
        }
      }
    } catch (err) {
      console.error("Failed to delete family:", err);
      alert("Failed to delete family tree: " + (err.message || 'Server error'));
    }
  }, [direction, loadFamilyFromDb, refreshLayout, showToast, user]);

  // Claim Profile (Persisted to DB)
  const handleClaimProfile = useCallback(async (memberId) => {
    let claimedName = '';
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;
    const activeUserId = user?._id || user?.id || familyData.currentUserId;

    if (isLiveDb && isMongoId(memberId) && isMongoId(currentFamId)) {
      try {
        await memberAPI.claimProfile(memberId);
        await loadFamilyFromDb(currentFamId);
        return;
      } catch (e) {
        console.warn("DB claim failed, falling back to local state:", e);
      }
    }

    setFamilyData(prev => {
      const updatedMembers = prev.members.map(m => {
        if (m.id === memberId) {
          claimedName = `${m.firstName} ${m.lastName}`;
          return { ...m, userId: activeUserId };
        }
        return m;
      });
      const updated = { ...prev, members: updatedMembers };
      refreshLayout(direction, focusMemberId, updated);
      return updated;
    });

    logActivity('PROFILE_CLAIMED', `${user?.name || 'User'} claimed and linked profile of ${claimedName}`);
    setSelectedMember(prev => prev ? { ...prev, userId: activeUserId } : null);
  }, [isLiveDb, familyData, loadFamilyFromDb, direction, focusMemberId, refreshLayout, logActivity, user]);

  // Save Member Changes (Persisted to DB)
  const handleSaveMember = useCallback(async (updatedMember) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;
    const memberDbId = updatedMember._id || updatedMember.id;

    if (isLiveDb && isMongoId(memberDbId) && isMongoId(currentFamId)) {
      try {
        // Strip client-only or immutable fields before sending to API
        const { _id, id, familyId, createdAt, updatedAt, ...cleanPayload } = updatedMember;

        // If userId is a mock string like 'user_bhanu_001' (not a 24-hex Mongo ObjectId), remove it
        if (cleanPayload.userId && !isMongoId(cleanPayload.userId)) {
          delete cleanPayload.userId;
        }

        await memberAPI.updateMember(memberDbId, cleanPayload);
        await loadFamilyFromDb(currentFamId);
        setSelectedMember(updatedMember);
        showToast(`✅ Profile for ${updatedMember.firstName} saved to database!`);
        return;
      } catch (e) {
        console.warn("DB update failed, falling back to local state:", e);
      }
    }

    setFamilyData(prev => {
      const updatedMembers = prev.members.map(m => m.id === updatedMember.id ? updatedMember : m);
      const updated = { ...prev, members: updatedMembers };
      refreshLayout(direction, focusMemberId, updated);
      return updated;
    });
    logActivity('MEMBER_UPDATED', `Updated profile of ${updatedMember.firstName} ${updatedMember.lastName}`);
    setSelectedMember(updatedMember);
    showToast(`Updated profile of ${updatedMember.firstName}`);
  }, [isLiveDb, familyData, loadFamilyFromDb, direction, focusMemberId, refreshLayout, logActivity, showToast]);

  // Soft-Delete Member (Persisted to DB)
  const handleSoftDeleteMember = useCallback(async (memberId) => {
    let deletedName = '';
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;

    if (isLiveDb && isMongoId(memberId) && isMongoId(currentFamId)) {
      try {
        await memberAPI.softDelete(memberId);
        await loadFamilyFromDb(currentFamId);
        setSelectedMember(null);
        showToast("🗑️ Member moved to archive in database");
        return;
      } catch (e) {
        console.warn("DB soft delete failed, falling back to local state:", e);
      }
    }

    setFamilyData(prev => {
      const updatedMembers = prev.members.map(m => {
        if (m.id === memberId) {
          deletedName = `${m.firstName} ${m.lastName}`;
          return { ...m, isDeleted: true };
        }
        return m;
      });
      const updated = { ...prev, members: updatedMembers };
      refreshLayout(direction, focusMemberId, updated);
      return updated;
    });
    logActivity('MEMBER_ARCHIVED', `Moved ${deletedName} to Archive`);
    setSelectedMember(null);
  }, [isLiveDb, familyData, loadFamilyFromDb, direction, focusMemberId, refreshLayout, logActivity, showToast]);

  // Restore Member (Persisted to DB)
  const handleRestoreMember = useCallback(async (memberId) => {
    let restoredName = '';
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;

    if (isLiveDb && isMongoId(memberId) && isMongoId(currentFamId)) {
      try {
        await memberAPI.restore(memberId);
        await loadFamilyFromDb(currentFamId);
        showToast("♻️ Member restored in database");
        return;
      } catch (e) {
        console.warn("DB restore failed, falling back to local state:", e);
      }
    }

    setFamilyData(prev => {
      const updatedMembers = prev.members.map(m => {
        if (m.id === memberId) {
          restoredName = `${m.firstName} ${m.lastName}`;
          return { ...m, isDeleted: false };
        }
        return m;
      });
      const updated = { ...prev, members: updatedMembers };
      refreshLayout(direction, focusMemberId, updated);
      return updated;
    });
    logActivity('MEMBER_RESTORED', `Restored ${restoredName} from Archive`);
    showToast(`Restored member from archive`);
  }, [isLiveDb, familyData, loadFamilyFromDb, direction, focusMemberId, refreshLayout, logActivity, showToast]);

  // Permanently Delete Member (Persisted to DB)
  const handlePermanentlyDeleteMember = useCallback(async (memberId) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;

    if (isLiveDb && isMongoId(memberId) && isMongoId(currentFamId)) {
      try {
        await memberAPI.permanentDelete(memberId);
        await loadFamilyFromDb(currentFamId);
        return;
      } catch (e) {
        console.warn("DB permanent delete failed, falling back to local state:", e);
      }
    }

    setFamilyData(prev => {
      const target = prev.members.find(m => m.id === memberId);
      const updatedMembers = prev.members.filter(m => m.id !== memberId);
      const updatedUnions = prev.unions.filter(u => u.partner1Id !== memberId && u.partner2Id !== memberId);
      const updatedRelationships = prev.relationships.filter(r => r.childId !== memberId && r.singleParentId !== memberId);
      const updated = {
        ...prev,
        members: updatedMembers,
        unions: updatedUnions,
        relationships: updatedRelationships,
      };
      if (target) {
        logActivity('MEMBER_ARCHIVED', `Permanently deleted member ${target.firstName} ${target.lastName}`);
      }
      refreshLayout(direction, focusMemberId, updated);
      return updated;
    });
  }, [isLiveDb, familyData, loadFamilyFromDb, direction, focusMemberId, refreshLayout, logActivity]);

  // Handle Quick Add Submission (PERSISTED TO MONGODB!)
  const handleAddMember = useCallback(async ({ targetMemberId, mode, newMemberData, childRelationType, partnerUnionStatus }) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;

    if (isLiveDb && isMongoId(currentFamId)) {
      try {
        // 1. Add Member in MongoDB
        const memberRes = await memberAPI.addMember({
          familyId: currentFamId,
          ...newMemberData,
          generation: mode === 'root'
            ? 1
            : mode === 'parent'
            ? (quickAddConfig.targetMember?.generation || 2) - 1
            : mode === 'child'
            ? (quickAddConfig.targetMember?.generation || 1) + 1
            : quickAddConfig.targetMember?.generation || 2,
        });

        const newDbMember = memberRes.member;
        const newMemberId = newDbMember._id.toString();

        if (mode === 'partner' && isMongoId(targetMemberId)) {
          // 2. Create Union in MongoDB
          await unionAPI.createUnion({
            familyId: currentFamId,
            partner1Id: targetMemberId,
            partner2Id: newMemberId,
            status: partnerUnionStatus || 'married',
          });
          logActivity('UNION_CREATED', `Added partner ${newDbMember.firstName}`);
        } else if (mode === 'child' && isMongoId(targetMemberId)) {
          // 3. Link child in MongoDB
          const targetUnion = familyData.unions.find(u => u.partner1Id === targetMemberId || u.partner2Id === targetMemberId);
          if (targetUnion && isMongoId(targetUnion._id || targetUnion.id)) {
            await relationshipAPI.addRelationship({
              familyId: currentFamId,
              unionId: targetUnion._id || targetUnion.id,
              childId: newMemberId,
              relationshipType: childRelationType || 'biological',
            });
          } else {
            await relationshipAPI.addRelationship({
              familyId: currentFamId,
              singleParentId: targetMemberId,
              childId: newMemberId,
              relationshipType: childRelationType || 'biological',
            });
          }
          logActivity('RELATIONSHIP_CREATED', `Added ${newDbMember.firstName} as ${childRelationType || 'biological'} child`);
        } else if (mode === 'parent' && isMongoId(targetMemberId)) {
          // Check if targetMember ALREADY has an existing single parent
          const existingParentRels = familyData.relationships.filter(
            r => (r.childId === targetMemberId || r.childId === targetMemberId.toString()) && !r.isDeleted
          );
          const existingSingleParentRel = existingParentRels.find(r => r.singleParentId);

          if (existingSingleParentRel && isMongoId(existingSingleParentRel.singleParentId)) {
            // Target member already has 1 parent! This new member is the second parent.
            // Create a marriage union between the two parents:
            const existingParentId = existingSingleParentRel.singleParentId.toString();
            const existingParent = familyData.members.find(m => m.id === existingParentId);

            const isExistingMale = existingParent?.gender === 'male';
            const partner1Id = isExistingMale ? existingParentId : newMemberId;
            const partner2Id = isExistingMale ? newMemberId : existingParentId;

            const unionRes = await unionAPI.createUnion({
              familyId: currentFamId,
              partner1Id,
              partner2Id,
              status: 'married',
            });
            const newUnionId = (unionRes.union?._id || unionRes.union?.id).toString();

            try {
              await relationshipAPI.deleteRelationship(existingSingleParentRel._id || existingSingleParentRel.id);
            } catch (e) {
              console.warn("Could not delete old singleParent relationship:", e);
            }

            await relationshipAPI.addRelationship({
              familyId: currentFamId,
              unionId: newUnionId,
              childId: targetMemberId,
              relationshipType: 'biological',
            });

            logActivity('UNION_CREATED', `Linked parents ${existingParent?.firstName} & ${newDbMember.firstName} in marriage for ${quickAddConfig.targetMember?.firstName}`);
          } else {
            // First parent for targetMember
            await relationshipAPI.addRelationship({
              familyId: currentFamId,
              singleParentId: newMemberId,
              childId: targetMemberId,
              relationshipType: 'biological',
            });
            logActivity('RELATIONSHIP_CREATED', `Added parent ${newDbMember.firstName}`);
          }
        } else if (mode === 'root') {
          logActivity('MEMBER_CREATED', `Added first member ${newDbMember.firstName}`);
        }

        // Re-fetch clean state from MongoDB
        await loadFamilyFromDb(currentFamId);
        showToast(`✅ Added ${newDbMember.firstName} & saved to MongoDB database!`);
        return;
      } catch (err) {
        console.warn("DB add member failed, falling back to local state:", err);
      }
    }

    // Local / Offline fallback
    const newMemberId = `mem_${Date.now()}`;
    const newMember = {
      ...newMemberData,
      id: newMemberId,
      isDeleted: false,
      generation: mode === 'root'
        ? 1
        : mode === 'parent'
        ? (quickAddConfig.targetMember?.generation || 2) - 1
        : mode === 'child'
        ? (quickAddConfig.targetMember?.generation || 1) + 1
        : quickAddConfig.targetMember?.generation || 2,
    };

    setFamilyData(prev => {
      const updatedMembers = [...prev.members, newMember];
      let updatedUnions = [...prev.unions];
      let updatedRelationships = [...prev.relationships];

      if (mode === 'root') {
        logActivity('MEMBER_CREATED', `Added first member ${newMember.firstName}`);
      } else if (mode === 'partner') {
        const newUnionId = `union_${Date.now()}`;
        updatedUnions.push({
          id: newUnionId,
          partner1Id: targetMemberId,
          partner2Id: newMemberId,
          status: partnerUnionStatus || 'married',
          marriageDate: null,
          divorceDate: null,
          notes: 'Added via quick add',
        });
        logActivity('UNION_CREATED', `Added partner ${newMember.firstName} for ${quickAddConfig.targetMember?.firstName}`);
      } else if (mode === 'child') {
        const targetUnion = prev.unions.find(u => u.partner1Id === targetMemberId || u.partner2Id === targetMemberId);
        if (targetUnion) {
          updatedRelationships.push({
            id: `rel_${Date.now()}`,
            unionId: targetUnion.id,
            childId: newMemberId,
            relationshipType: childRelationType || 'biological',
          });
        } else {
          updatedRelationships.push({
            id: `rel_${Date.now()}`,
            singleParentId: targetMemberId,
            childId: newMemberId,
            relationshipType: childRelationType || 'biological',
          });
        }
        logActivity('RELATIONSHIP_CREATED', `Added ${newMember.firstName} as ${childRelationType || 'biological'} child`);
      } else if (mode === 'parent') {
        const existingSingleParentRel = prev.relationships.find(
          r => r.childId === targetMemberId && r.singleParentId && !r.isDeleted
        );

        if (existingSingleParentRel) {
          const existingParentId = existingSingleParentRel.singleParentId;
          const newUnionId = `union_${Date.now()}`;
          const existingParent = prev.members.find(m => m.id === existingParentId);
          const isExistingMale = existingParent?.gender === 'male';

          updatedUnions.push({
            id: newUnionId,
            partner1Id: isExistingMale ? existingParentId : newMemberId,
            partner2Id: isExistingMale ? newMemberId : existingParentId,
            status: 'married',
            marriageDate: null,
            divorceDate: null,
            notes: '',
          });

          updatedRelationships = updatedRelationships.filter(r => r.id !== existingSingleParentRel.id);
          updatedRelationships.push({
            id: `rel_${Date.now()}`,
            unionId: newUnionId,
            childId: targetMemberId,
            relationshipType: 'biological',
          });
          logActivity('UNION_CREATED', `Linked parents ${existingParent?.firstName} & ${newMember.firstName} in marriage for ${quickAddConfig.targetMember?.firstName}`);
        } else {
          updatedRelationships.push({
            id: `rel_${Date.now()}`,
            singleParentId: newMemberId,
            childId: targetMemberId,
            relationshipType: 'biological',
          });
          logActivity('RELATIONSHIP_CREATED', `Added parent ${newMember.firstName} for ${quickAddConfig.targetMember?.firstName}`);
        }
      }

      const updated = {
        ...prev,
        members: updatedMembers,
        unions: updatedUnions,
        relationships: updatedRelationships,
      };

      refreshLayout(direction, focusMemberId, updated);
      showToast(`Added ${newMember.firstName}`);
      return updated;
    });
  }, [isLiveDb, familyData, loadFamilyFromDb, quickAddConfig.targetMember, direction, focusMemberId, refreshLayout, logActivity, showToast]);

  // Collaboration Handlers
  const handleSendInvite = useCallback(({ email, role, claimedMemberId }) => {
    const newInvite = {
      id: `inv_${Date.now()}`,
      email,
      role,
      claimedMemberId,
      sentTime: 'Just now',
    };
    setPendingInvites(prev => [newInvite, ...prev]);
    logActivity('INVITATION_SENT', `Sent ${role} invitation to ${email}`);
  }, [logActivity]);

  const handleRevokeInvite = useCallback((inviteId) => {
    setPendingInvites(prev => prev.filter(inv => inv.id !== inviteId));
  }, []);

  const handleUpdateRole = useCallback((collaboratorId, newRole) => {
    setCollaborators(prev =>
      prev.map(c => (c.id === collaboratorId ? { ...c, role: newRole } : c))
    );
    const target = collaborators.find(c => c.id === collaboratorId);
    if (target) {
      logActivity('PROFILE_CLAIMED', `Updated ${target.name}'s role to ${newRole}`);
    }
  }, [collaborators, logActivity]);

  const handleRemoveCollaborator = useCallback((collaboratorId) => {
    const target = collaborators.find(c => c.id === collaboratorId);
    setCollaborators(prev => prev.filter(c => c.id !== collaboratorId));
    if (target) {
      logActivity('PROFILE_CLAIMED', `Removed collaborator ${target.name}`);
    }
  }, [collaborators, logActivity]);

  const focusedMemberObj = useMemo(() => {
    return focusMemberId ? familyData.members.find(m => m.id === focusMemberId) : null;
  }, [focusMemberId, familyData.members]);

  const activeMembersList = useMemo(() => {
    return familyData.members.filter(m => !m.isDeleted);
  }, [familyData.members]);

  const archivedMembersList = useMemo(() => {
    return familyData.members.filter(m => m.isDeleted);
  }, [familyData.members]);

  const unclaimedMembersList = useMemo(() => {
    return activeMembersList.filter(m => !m.userId);
  }, [activeMembersList]);

  return (
    <div className="relative w-screen h-screen bg-slate-50 text-slate-900 overflow-hidden font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Floating Controls Bar */}
      <TreeControls
        direction={direction}
        onToggleDirection={handleToggleDirection}
        onFitView={() => reactFlow.fitView({ padding: 0.2, duration: 600 })}
        onZoomIn={() => reactFlow.zoomIn({ duration: 300 })}
        onZoomOut={() => reactFlow.zoomOut({ duration: 300 })}
        onOpenSearch={() => setIsSearchOpen(true)}
        onCenterOnMe={handleCenterOnMe}
        focusMember={focusedMemberObj}
        onResetFocus={handleResetFocus}
        stats={{
          memberCount: activeMembersList.length,
          unionCount: familyData.unions.length,
        }}
        privacyMode={privacyMode}
        onTogglePrivacy={() => setPrivacyMode(prev => prev === 'editor' ? 'viewer' : 'editor')}
        onOpenStats={() => setIsStatsOpen(true)}
        onOpenArchive={() => setIsArchiveOpen(true)}
        archivedCount={archivedMembersList.length}
        onOpenInvite={() => setIsInviteOpen(true)}
        onOpenCollaborators={() => setIsCollaboratorsOpen(true)}
        onOpenActivity={() => setIsActivityOpen(true)}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenNewTreeModal={() => setIsNewTreeOpen(true)}
        onOpenJoinModal={() => setIsJoinOpen(true)}
        onDeleteFamily={handleDeleteFamily}
        currentFamily={familyData.familyInfo}
        availableFamilies={availableFamilies}
        onSelectFamily={handleSelectFamily}
        isLiveDb={isLiveDb}
        currentUser={user}
        onLogout={async () => {
          await logout();
          navigate('/login');
        }}
        isDemoMode={isDemoMode}
        onQuickAdd={() => handleTriggerQuickAdd(null, 'root')}
        isLayoutFixed={isLayoutFixed}
        onToggleFixLayout={handleToggleFixLayout}
        onResetToAutoLayout={handleResetToAutoLayout}
      />

      {/* Toast Notification for MongoDB persistence feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900/95 backdrop-blur-md text-white px-4 py-2.5 rounded-2xl shadow-2xl border border-slate-700/60 flex items-center gap-2.5 text-xs font-semibold animate-in slide-in-from-bottom-3 duration-200">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Empty State Banner when family tree has 0 members */}
      {activeMembersList.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="bg-white/95 backdrop-blur-md p-8 rounded-3xl border border-slate-200/90 shadow-2xl max-w-sm text-center pointer-events-auto animate-in zoom-in-95">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mx-auto mb-3 text-2xl shadow-sm">
              🌱
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">{familyData.familyInfo.familyName}</h3>
            {familyData.familyInfo.familyCode && (
              <p className="text-[11px] font-mono text-indigo-700 font-bold mb-2 bg-indigo-50 px-2.5 py-0.5 rounded-full inline-block border border-indigo-200">
                Family ID: {familyData.familyInfo.familyCode}
              </p>
            )}
            <p className="text-xs text-slate-500 mb-5">
              This family tree structure is ready in your database. Add your first member, or join an existing tree with a Family ID.
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => handleTriggerQuickAdd(null, 'root')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>+ Add First Member</span>
              </button>
              <button
                onClick={() => setIsJoinOpen(true)}
                className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-indigo-200/60"
              >
                <span>🔗 Or Join Tree with Family ID</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main React Flow Canvas */}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        onNodeDragStop={handleNodeDragStop}
        nodesDraggable={!isLayoutFixed}
        nodesConnectable={false}
        elementsSelectable={true}
        panOnDrag={true}
        zoomOnScroll={true}
        panOnScroll={false}
        zoomOnPinch={true}
        zoomOnDoubleClick={true}
        minZoom={0.1}
        maxZoom={3.0}
        defaultViewport={{ x: 0, y: 0, zoom: 0.85 }}
        proOptions={{ hideAttribution: true }}
        fitViewOptions={{ padding: 0.2 }}
        className="bg-slate-50 dark:bg-[#07090e] transition-colors duration-300"
      >
        <Background color={isDark ? "#1e293b" : "#cbd5e1"} gap={24} size={1.2} />

        {/* MiniMap in bottom-left */}
        <MiniMap
          position="bottom-left"
          nodeStrokeColor={isDark ? "#334155" : "#94a3b8"}
          nodeColor={(n) => {
            if (n.type === 'unionNode') return '#f59e0b';
            if (n.data?.gender === 'female') return '#f43f5e';
            return '#3b82f6';
          }}
          nodeBorderRadius={6}
          maskColor={isDark ? "rgba(7, 9, 14, 0.75)" : "rgba(241, 245, 249, 0.7)"}
          style={{ width: 180, height: 110 }}
          className="!bottom-6 !left-6 !w-[180px] !h-[110px] !m-0 !bg-white/95 dark:!bg-slate-900/95 !border !border-slate-200/90 dark:!border-slate-800 !rounded-2xl !shadow-lg !overflow-hidden backdrop-blur-md z-10"
          zoomable
          pannable
        />
      </ReactFlow>

      {/* Slide-over Profile Drawer (shadcn Sheet style) */}
      <ProfileDrawer
        member={selectedMember}
        unions={familyData.unions}
        relationships={familyData.relationships}
        allMembers={familyData.members}
        currentUserId={familyData.currentUserId}
        privacyMode={privacyMode}
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        onFocusMember={handleFocusMember}
        onClaimProfile={handleClaimProfile}
        onQuickAdd={handleTriggerQuickAdd}
        onEditProfile={(m) => setEditingMember(m)}
        onSoftDeleteMember={handleSoftDeleteMember}
      />

      {/* Edit Member Profile Modal */}
      <EditMemberModal
        member={editingMember}
        isOpen={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        onSaveMember={handleSaveMember}
      />

      {/* Create New Family Tree Modal (In MongoDB) */}
      <NewFamilyModal
        isOpen={isNewTreeOpen}
        onClose={() => setIsNewTreeOpen(false)}
        onCreateFamily={handleCreateNewFamily}
      />

      {/* Join Existing Family Tree Modal (Using Family ID / Code) */}
      <JoinFamilyModal
        isOpen={isJoinOpen}
        onClose={() => setIsJoinOpen(false)}
        onJoinFamily={handleJoinFamily}
        initialCode={joinCodeParam}
      />

      {/* Trash / Archive Drawer */}
      <TrashArchiveDrawer
        isOpen={isArchiveOpen}
        onClose={() => setIsArchiveOpen(false)}
        archivedMembers={archivedMembersList}
        onRestoreMember={handleRestoreMember}
        onPermanentlyDeleteMember={handlePermanentlyDeleteMember}
      />

      {/* Family Statistics Analytics Modal */}
      <FamilyStatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        members={familyData.members}
        unions={familyData.unions}
      />

      {/* Export Canvas Image & Vector Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        familyName={familyData.familyInfo.familyName}
      />

      {/* Invite Collaborators Modal */}
      <InviteModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        unclaimedMembers={unclaimedMembersList}
        onSendInvite={handleSendInvite}
        pendingInvites={pendingInvites}
        onRevokeInvite={handleRevokeInvite}
        familyCode={familyData.familyInfo.familyCode}
        familyName={familyData.familyInfo.familyName}
      />

      {/* Manage Collaborators Modal */}
      <CollaboratorsModal
        isOpen={isCollaboratorsOpen}
        onClose={() => setIsCollaboratorsOpen(false)}
        collaborators={collaborators}
        onUpdateRole={handleUpdateRole}
        onRemoveCollaborator={handleRemoveCollaborator}
        currentUserRole="owner"
      />

      {/* Collaboration Activity Drawer */}
      <ActivityDrawer
        isOpen={isActivityOpen}
        onClose={() => setIsActivityOpen(false)}
        activities={activities}
      />

      {/* Union Details Dialog */}
      <UnionDetailsModal
        union={selectedUnion}
        allMembers={familyData.members}
        relationships={familyData.relationships}
        isOpen={Boolean(selectedUnion)}
        onClose={() => setSelectedUnion(null)}
      />

      {/* Cmd + K Command Palette */}
      <CommandPalette
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        members={activeMembersList}
        onSelectMember={handleSelectFromSearch}
      />

      {/* Quick Add Modal */}
      <QuickAddModal
        isOpen={quickAddConfig.isOpen}
        onClose={() => setQuickAddConfig({ isOpen: false, targetMember: null, mode: 'child' })}
        targetMember={quickAddConfig.targetMember}
        mode={quickAddConfig.mode}
        onAddMember={handleAddMember}
      />
    </div>
  );
}

export default function FamilyTreeCanvas({ isDemoMode = false }) {
  return (
    <ReactFlowProvider>
      <FamilyTreeCanvasInternal isDemoMode={isDemoMode} />
    </ReactFlowProvider>
  );
}
