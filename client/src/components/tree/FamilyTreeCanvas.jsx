import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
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
import CoupleCardNode from '../members/CoupleCardNode.jsx';
import UnionNode from '../unions/UnionNode.jsx';
import ProfileDrawer from '../members/ProfileDrawer.jsx';
import EditMemberModal from '../members/EditMemberModal.jsx';
import UnionDetailsModal from '../unions/UnionDetailsModal.jsx';
import CommandPalette from './CommandPalette.jsx';
import QuickAddModal from './QuickAddModal.jsx';
import TreeControls from './TreeControls.jsx';
import FocusControlBar from './FocusControlBar.jsx';
import TrashArchiveDrawer from './TrashArchiveDrawer.jsx';
import FamilyStatsModal from './FamilyStatsModal.jsx';
import ExportModal from './ExportModal.jsx';
import NewFamilyModal from './NewFamilyModal.jsx';
import JoinFamilyModal from './JoinFamilyModal.jsx';
import RelationshipFinderModal from './RelationshipFinderModal.jsx';
import MilestonesDrawer, { computeFamilyMilestones } from './MilestonesDrawer.jsx';

import InviteModal from '../collaboration/InviteModal.jsx';
import CollaboratorsModal from '../collaboration/CollaboratorsModal.jsx';
import ActivityDrawer from '../collaboration/ActivityDrawer.jsx';
import SuggestionsModal from '../collaboration/SuggestionsModal.jsx';
import FamilyChatDrawer from '../chat/FamilyChatDrawer.jsx';
import FeedbackModal from '../landing/FeedbackModal.jsx';

import {
  getTreeLayout,
  NODE_WIDTH,
  COUPLE_WIDTH,
  NODE_HEIGHT,
  COUPLE_HEIGHT_HORIZONTAL,
} from '../../utils/layoutEngine.js';
import { triggerUpcomingMilestoneNotifications } from '../../utils/notifications.js';
import { usePageSeo } from '../../utils/usePageSeo.js';
import { INITIAL_FAMILY_DATA } from '../../data/mockFamilyData.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useNavigate } from 'react-router-dom';
import {
  familyAPI,
  memberAPI,
  unionAPI,
  relationshipAPI,
  activityAPI,
  invitationAPI,
  suggestionAPI,
} from '../../services/api.js';
import { disconnectChatSocket } from '../../services/socket.js';

const nodeTypes = {
  memberNode: MemberCardNode,
  coupleNode: CoupleCardNode,
  unionNode: UnionNode,
};

const getPositionsStorageKey = (famId, dir = 'vertical') =>
  `familytree_positions_v2_${famId || 'default'}_${dir || 'vertical'}`;

const loadSavedPositions = (famId, dir = 'vertical') => {
  try {
    const stored =
      localStorage.getItem(getPositionsStorageKey(famId, dir)) ||
      localStorage.getItem(getPositionsStorageKey('default', dir));
    return stored ? JSON.parse(stored) : {};
  } catch (e) {
    return {};
  }
};

const saveStoredPositions = (famId, dir = 'vertical', positions) => {
  try {
    localStorage.setItem(getPositionsStorageKey(famId, dir), JSON.stringify(positions));
    localStorage.setItem(getPositionsStorageKey('default', dir), JSON.stringify(positions));
  } catch (e) {
    console.warn('Failed to persist custom positions:', e);
  }
};

const clearStoredPositions = (famId) => {
  try {
    localStorage.removeItem(getPositionsStorageKey(famId, 'vertical'));
    localStorage.removeItem(getPositionsStorageKey(famId, 'horizontal'));
    localStorage.removeItem(getPositionsStorageKey('default', 'vertical'));
    localStorage.removeItem(getPositionsStorageKey('default', 'horizontal'));
  } catch (e) {}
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

  const rawMemberById = new Map(rawMembers.map(m => [m.id, m]));
  const unionById = new Map(unions.map(u => [u.id, u]));

  childToSingleParentRels.forEach((parentRels, childId) => {
    if (parentRels.length >= 2) {
      const p1Id = parentRels[0].singleParentId;
      const p2Id = parentRels[1].singleParentId;

      let existingUnion = unions.find(u =>
        (u.partner1Id === p1Id && u.partner2Id === p2Id) ||
        (u.partner1Id === p2Id && u.partner2Id === p1Id)
      );

      if (!existingUnion) {
        const p1 = rawMemberById.get(p1Id);
        const p2 = rawMemberById.get(p2Id);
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
        unionById.set(existingUnion.id, existingUnion);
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
      const u = unionById.get(r.unionId);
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
  usePageSeo({
    title: isDemoMode
      ? 'Interactive Family Tree Demo — F@milyTree'
      : 'My Family Tree — F@milyTree',
    description:
      'Interactive family tree canvas with couple cards, relationship finder, milestones, and collaborative editing.',
    robots: isDemoMode ? 'index, follow' : 'noindex, nofollow',
  });
  const reactFlow = useReactFlow();
  const { user, logout } = useAuth();
  const { isDark } = useTheme();
  const navigate = useNavigate();

  // Core Data & Layout State
  const [familyData, setFamilyData] = useState(INITIAL_FAMILY_DATA);
  const [direction, setDirection] = useState('vertical'); // 'vertical' | 'horizontal'
  const [focusMemberId, setFocusMemberId] = useState(null);
  const [branchFilter, setBranchFilter] = useState('immediate'); // 'immediate' | 'ancestors' | 'descendants' | 'bloodline'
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

  // Collaboration & Permissions State
  const [currentUserRole, setCurrentUserRole] = useState('owner'); // 'owner' | 'editor' | 'viewer'
  const [collaborators, setCollaborators] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [activities, setActivities] = useState([]);
  const [suggestions, setSuggestions] = useState([]);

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
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(() =>
    typeof window !== 'undefined' ? window.__deferredInstallPrompt || null : null
  );
  const [isRelationFinderOpen, setIsRelationFinderOpen] = useState(false);
  const [relationTargetBId, setRelationTargetBId] = useState(null);
  const [isMilestonesOpen, setIsMilestonesOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [quickSelfName, setQuickSelfName] = useState(() => user?.name || '');
  const [quickSelfGender, setQuickSelfGender] = useState('male');
  const [isQuickStarting, setIsQuickStarting] = useState(false);
  const [initialChatConvId, setInitialChatConvId] = useState(null);
  const [initialDmUserId, setInitialDmUserId] = useState(null);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [onlineContacts, setOnlineContacts] = useState([]);
  const [highlightedPath, setHighlightedPath] = useState(null);
  const [quickAddConfig, setQuickAddConfig] = useState({
    isOpen: false,
    targetMember: null,
    targetUnion: null,
    mode: 'child',
  });

  const [deleteConfirmFamilyId, setDeleteConfirmFamilyId] = useState(null);
  const [isDeletingFamily, setIsDeletingFamily] = useState(false);

  // Effective edit permission: real 'viewer' role is always read-only; privacy preview mode also locks edits
  const isActualViewerRole = !isDemoMode && currentUserRole === 'viewer';
  const effectivePrivacyMode = isActualViewerRole ? 'viewer' : privacyMode;
  const canEdit = !isActualViewerRole && privacyMode !== 'viewer';

  // React Flow State
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [isLayoutLoading, setIsLayoutLoading] = useState(true);

  // Layout Fix / Lock State & Custom Positions Persistence
  const [isLayoutFixed, setIsLayoutFixed] = useState(() => {
    const saved = localStorage.getItem('familytree_layout_fixed');
    return saved !== null ? saved === 'true' : true;
  });

  const [customPositions, setCustomPositions] = useState(() => loadSavedPositions('default', 'vertical'));

  const hasInitialFitViewRef = useRef(false);
  const isNodeDraggingRef = useRef(false);
  const lastTreeSignatureRef = useRef('');
  const notifiedTodayToastRef = useRef(false);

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
  const handleTriggerQuickAdd = useCallback((targetMember, mode, targetUnion = null) => {
    setQuickAddConfig({
      isOpen: true,
      targetMember,
      targetUnion,
      mode,
    });
  }, []);

  // Select member / union callbacks for node interiors
  const handleSelectMember = useCallback((member) => {
    setSelectedUnion(null);
    setSelectedMember(member || null);
  }, []);

  const handleSelectUnion = useCallback((union) => {
    setSelectedMember(null);
    setSelectedUnion(union || null);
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

  // Persist layout positions to both localStorage and MongoDB (when editable)
  const syncPositionsToCloud = useCallback(async (famId, dir, nextPositions, fixedFlag = isLayoutFixed) => {
    saveStoredPositions(famId, dir, nextPositions);
    if (isLiveDb && isMongoId(famId) && canEdit) {
      try {
        await familyAPI.updateLayout(famId, {
          direction: dir,
          positions: nextPositions,
          isLayoutFixed: fixedFlag,
        });
      } catch (e) {
        console.warn('Cloud layout sync warning:', e.message);
      }
    }
  }, [isLiveDb, canEdit, isLayoutFixed]);

  // Recalculate layout
  const refreshLayout = useCallback(async (
    dir = direction,
    focusId = focusMemberId,
    data = familyData,
    cUnions = collapsedUnionIds,
    cMembers = collapsedMemberIds,
    privMode = effectivePrivacyMode,
    positionsOverride = null,
    editAllowed = canEdit,
    bFilter = branchFilter
  ) => {
    setIsLayoutLoading(true);
    try {
      const { nodes: layoutNodes, edges: layoutEdges } = await getTreeLayout({
        members: data.members,
        unions: data.unions,
        relationships: data.relationships,
        direction: dir,
        focusMemberId: focusId,
        branchFilter: bFilter,
        collapsedUnionIds: cUnions,
        collapsedMemberIds: cMembers,
      });

      // Active custom positions (from override, state, or localStorage)
      // When Focus View is active, skip full-tree custom coordinates so the focused branch is always centered cleanly
      const famId = data.familyInfo?._id || data.familyInfo?.id || 'default';
      let activePositions = focusId
        ? {}
        : positionsOverride !== null
          ? positionsOverride
          : customPositions;
      if (!focusId && positionsOverride === null && Object.keys(activePositions).length === 0) {
        activePositions = loadSavedPositions(famId, dir);
      }

      // Inject interactive callbacks into node data & preserve custom positions
      const hydratedNodes = layoutNodes.map(node => {
        const savedPos = activePositions[node.id];
        const finalPos = savedPos ? { x: savedPos.x, y: savedPos.y } : node.position;

        if (node.type === 'coupleNode') {
          return {
            ...node,
            position: finalPos,
            data: {
              ...node.data,
              privacyMode: privMode,
              canEdit: editAllowed,
              focusMemberId: focusId,
              onFocusMember: handleFocusMember,
              onSelectMember: handleSelectMember,
              onSelectUnion: handleSelectUnion,
              onQuickAdd: handleTriggerQuickAdd,
              onToggleCollapse: handleToggleCollapseUnion,
            },
          };
        }
        if (node.type === 'memberNode') {
          return {
            ...node,
            position: finalPos,
            data: {
              ...node.data,
              privacyMode: privMode,
              canEdit: editAllowed,
              focusMemberId: focusId,
              onFocusMember: handleFocusMember,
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
    branchFilter,
    familyData,
    collapsedUnionIds,
    collapsedMemberIds,
    privacyMode,
    effectivePrivacyMode,
    canEdit,
    customPositions,
    reactFlow,
    setNodes,
    setEdges,
    handleSelectMember,
    handleSelectUnion,
    handleTriggerQuickAdd,
    handleToggleCollapseMember,
    handleToggleCollapseUnion,
  ]);

  // Toggle Fix Layout (Lock/Unlock)
  const handleToggleFixLayout = useCallback(() => {
    if (!canEdit) return;
    setIsLayoutFixed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('familytree_layout_fixed', String(next));
      } catch (e) {}

      const famId = familyData.familyInfo?._id || familyData.familyInfo?.id || 'default';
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
        syncPositionsToCloud(famId, direction, newPositions, true);
        showToast(isLiveDb ? "Tree layout fixed & synced to cloud!" : "Tree layout fixed! Positions locked.");
      } else {
        showToast("Arrange mode enabled. Drag cards to align your tree, then click 'Fix Layout'.");
      }
      return next;
    });
  }, [canEdit, reactFlow, familyData.familyInfo, direction, syncPositionsToCloud, isLiveDb, showToast]);

  // Handle Drag Stop: record new position and auto-center any secondary union heart node
  const handleNodeDragStop = useCallback((event, node) => {
    if (isLayoutFixed || !canEdit) return;

    setCustomPositions(prev => {
      const next = {
        ...prev,
        [node.id]: {
          x: Math.round(node.position.x),
          y: Math.round(node.position.y),
        },
      };

      // Check if dragged node participates in any standalone secondary unionNode
      const memberIdsInDragged = node.type === 'coupleNode'
        ? [node.data?.partner1?.id, node.data?.partner2?.id].filter(Boolean)
        : node.type === 'memberNode'
          ? [node.id]
          : [];

      if (memberIdsInDragged.length > 0) {
        const standaloneUnionNodes = nodes.filter(n => n.type === 'unionNode');
        standaloneUnionNodes.forEach(uNode => {
          const u = (familyData.unions || []).find(ux => ux.id === uNode.id);
          if (!u) return;
          if (!memberIdsInDragged.includes(u.partner1Id) && !memberIdsInDragged.includes(u.partner2Id)) return;

          const p1Node = nodes.find(
            n => n.id === u.partner1Id || n.data?.partner1?.id === u.partner1Id || n.data?.partner2?.id === u.partner1Id
          );
          const p2Node = nodes.find(
            n => n.id === u.partner2Id || n.data?.partner1?.id === u.partner2Id || n.data?.partner2?.id === u.partner2Id
          );
          if (!p1Node || !p2Node) return;

          const p1Pos = p1Node.id === node.id ? node.position : (next[p1Node.id] || p1Node.position);
          const p2Pos = p2Node.id === node.id ? node.position : (next[p2Node.id] || p2Node.position);
          const p1W = p1Node.width || NODE_WIDTH;
          const p2W = p2Node.width || NODE_WIDTH;
          const p1H = p1Node.height || NODE_HEIGHT;
          const p2H = p2Node.height || NODE_HEIGHT;

          const isVert = direction === 'vertical';
          const uPos = isVert
            ? {
                x: Math.round(((p1Pos.x + p1W / 2) + (p2Pos.x + p2W / 2) - 36) / 2),
                y: Math.round(Math.max(p1Pos.y + p1H, p2Pos.y + p2H) + 24),
              }
            : {
                x: Math.round(Math.max(p1Pos.x + p1W, p2Pos.x + p2W) + 24),
                y: Math.round(((p1Pos.y + p1H / 2) + (p2Pos.y + p2H / 2) - 36) / 2),
              };

          next[u.id] = uPos;
          setNodes(nds => nds.map(n => (n.id === u.id ? { ...n, position: uPos } : n)));
        });
      }

      const famId = familyData.familyInfo?._id || familyData.familyInfo?.id || 'default';
      syncPositionsToCloud(famId, direction, next, isLayoutFixed);
      return next;
    });
  }, [isLayoutFixed, canEdit, familyData.unions, familyData.familyInfo, nodes, direction, setNodes, syncPositionsToCloud]);

  // Reset to Auto Layout (clear custom positions and recalculate centered tree)
  const handleResetToAutoLayout = useCallback(() => {
    const famId = familyData.familyInfo?._id || familyData.familyInfo?.id || 'default';
    clearStoredPositions(famId);
    setCustomPositions({});
    if (isLiveDb && isMongoId(famId) && canEdit) {
      familyAPI.updateLayout(famId, { direction: 'vertical', positions: {}, isLayoutFixed: true }).catch(() => {});
      familyAPI.updateLayout(famId, { direction: 'horizontal', positions: {}, isLayoutFixed: true }).catch(() => {});
    }
    refreshLayout(direction, focusMemberId, familyData, collapsedUnionIds, collapsedMemberIds, privacyMode, {}, canEdit);
    setTimeout(() => {
      reactFlow.fitView({ padding: 0.2, duration: 600 });
    }, 100);
    showToast("Reset to automatic centered layout.");
  }, [familyData, direction, focusMemberId, collapsedUnionIds, collapsedMemberIds, privacyMode, canEdit, isLiveDb, refreshLayout, reactFlow, showToast]);

  // Keep stable refs to avoid re-render feedback loops
  const refreshLayoutRef = useRef(refreshLayout);
  refreshLayoutRef.current = refreshLayout;

  const directionRef = useRef(direction);
  directionRef.current = direction;

  const focusMemberIdRef = useRef(focusMemberId);
  focusMemberIdRef.current = focusMemberId;

  const branchFilterRef = useRef(branchFilter);
  branchFilterRef.current = branchFilter;

  const computeResponseSignature = useCallback((res) => {
    const mSig = (res.members || []).map(m => `${m._id || m.id}:${m.updatedAt || ''}:${m.isDeleted ? 1 : 0}`).join('|');
    const uSig = (res.unions || []).map(u => `${u._id || u.id}:${u.updatedAt || ''}`).join('|');
    const rSig = (res.relationships || []).map(r => `${r._id || r.id}`).join('|');
    return `${res.family?._id || ''}_${mSig}_${uSig}_${rSig}`;
  }, []);

  // Load Tree from MongoDB
  const loadFamilyFromDb = useCallback(async (familyId, includeArchived = true, positionsOverride = null) => {
    if (!isMongoId(familyId)) {
      console.warn("Invalid family ID passed to loadFamilyFromDb:", familyId);
      return false;
    }
    try {
      const res = await familyAPI.getCompleteTree(familyId, includeArchived);
      if (res.success && res.family) {
        lastTreeSignatureRef.current = computeResponseSignature(res);
        const normalized = normalizeData(res, user?._id || user?.id);
        normalized.familyInfo.layoutPositions = res.family.layoutPositions || { vertical: {}, horizontal: {} };
        normalized.familyInfo.isLayoutFixed = res.family.isLayoutFixed;

        const resolvedRole =
          res.currentUserRole ||
          (res.family.createdBy?.toString() === (user?._id || user?.id)?.toString() ? 'owner' : 'viewer');
        setCurrentUserRole(resolvedRole);
        const effectiveCanEdit = resolvedRole !== 'viewer' && privacyMode !== 'viewer';
        const loadedPrivacyMode = resolvedRole === 'viewer' ? 'viewer' : privacyMode;

        setFamilyData(normalized);
        setSelectedMember(prev => prev ? normalized.members.find(m => m.id === prev.id) || null : null);
        setIsLiveDb(true);

        const famId = (res.family?._id || res.family?.id || familyId).toString();
        try {
          localStorage.setItem('familytree_active_family_id', famId);
        } catch {}
        const dirKey = directionRef.current === 'horizontal' ? 'horizontal' : 'vertical';
        const cloudPositions = res.family.layoutPositions?.[dirKey] || {};
        const hasCloudPositions = cloudPositions && Object.keys(cloudPositions).length > 0;
        const savedPositions =
          positionsOverride !== null
            ? positionsOverride
            : hasCloudPositions
              ? cloudPositions
              : loadSavedPositions(famId, dirKey);

        if (hasCloudPositions) {
          saveStoredPositions(famId, dirKey, cloudPositions);
        }
        setCustomPositions(savedPositions);

        refreshLayoutRef.current(
          directionRef.current,
          focusMemberIdRef.current,
          normalized,
          undefined,
          undefined,
          loadedPrivacyMode,
          savedPositions,
          effectiveCanEdit,
          branchFilterRef.current
        );

        // Fetch activity logs, collaborators, invitations, and edit suggestions in parallel
        try {
          const [actRes, memRes, invRes, sugRes] = await Promise.allSettled([
            activityAPI.getActivityLogs(familyId),
            familyAPI.getMemberships(familyId),
            resolvedRole === 'owner' || resolvedRole === 'editor'
              ? invitationAPI.getFamilyInvitations(familyId)
              : Promise.resolve({ success: true, invitations: [] }),
            suggestionAPI.getSuggestions(familyId),
          ]);

          if (actRes.status === 'fulfilled' && actRes.value?.success && actRes.value.logs) {
            setActivities(actRes.value.logs);
          }

          if (memRes.status === 'fulfilled' && memRes.value?.success && Array.isArray(memRes.value.memberships)) {
            const myId = (user?._id || user?.id || '').toString();
            setCollaborators(
              memRes.value.memberships.map(m => {
                const uObj = m.userId || {};
                const uId = (uObj._id || uObj.id || '').toString();
                return {
                  id: m._id,
                  userId: uId,
                  name: uObj.name || 'Family Member',
                  email: uObj.email || '',
                  avatarUrl: uObj.avatarUrl || '',
                  role: m.role,
                  isYou: Boolean(myId && uId === myId),
                };
              })
            );
          }

          if (invRes.status === 'fulfilled' && invRes.value?.success && Array.isArray(invRes.value.invitations)) {
            setPendingInvites(
              invRes.value.invitations.map(inv => ({
                id: inv._id,
                email: inv.invitedEmail,
                role: inv.role,
                claimedMemberId: inv.claimedMemberId?._id || inv.claimedMemberId || null,
                sentTime: inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : 'recently',
              }))
            );
          }

          if (sugRes.status === 'fulfilled' && sugRes.value?.success && Array.isArray(sugRes.value.suggestions)) {
            setSuggestions(sugRes.value.suggestions);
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
        const savedPositions = loadSavedPositions('fam_varma_001', directionRef.current);
        setCustomPositions(savedPositions);
        refreshLayoutRef.current(directionRef.current, focusMemberIdRef.current, INITIAL_FAMILY_DATA, undefined, undefined, undefined, savedPositions);
        return;
      }

      try {
        const urlParams = new URLSearchParams(window.location.search);
        const requestedFamilyId = urlParams.get('familyId');
        let savedFamilyId = null;
        try {
          savedFamilyId = localStorage.getItem('familytree_active_family_id');
        } catch {}

        // Fetch user's family trees from MongoDB
        const famsRes = await familyAPI.getMyFamilies();
        if (famsRes.success && famsRes.families?.length > 0) {
          setAvailableFamilies(famsRes.families);
          const preferredId = requestedFamilyId || savedFamilyId;
          const targetFamily =
            (preferredId &&
              famsRes.families.find((f) => (f._id || f.id)?.toString() === preferredId.toString())) ||
            famsRes.families[0];
          await loadFamilyFromDb(targetFamily._id);
          if (requestedFamilyId) {
            urlParams.delete('familyId');
            const cleanSearch = urlParams.toString();
            window.history.replaceState(
              {},
              document.title,
              `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}`
            );
          }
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
            const savedPositions = loadSavedPositions('fam_varma_001', directionRef.current);
            setCustomPositions(savedPositions);
            refreshLayoutRef.current(directionRef.current, focusMemberIdRef.current, INITIAL_FAMILY_DATA, undefined, undefined, undefined, savedPositions);
          }
        }
      } catch (err) {
        console.warn("API server not reachable, using offline mode:", err);
        setIsLiveDb(false);
        setFamilyData(INITIAL_FAMILY_DATA);
        const savedPositions = loadSavedPositions('fam_varma_001', directionRef.current);
        setCustomPositions(savedPositions);
        refreshLayoutRef.current(directionRef.current, focusMemberIdRef.current, INITIAL_FAMILY_DATA, undefined, undefined, undefined, savedPositions);
      }
    }

    // Check for direct join link param (?join=CODE) or chat notification deep link (?chat=ID)
    const urlParams = new URLSearchParams(window.location.search);
    const joinCode = urlParams.get('join');
    if (joinCode) {
      setJoinCodeParam(joinCode.toUpperCase());
      setIsJoinOpen(true);
    }
    const chatConv = urlParams.get('chat');
    if (chatConv) {
      setInitialChatConvId(chatConv);
      setIsChatOpen(true);
    }

    initConnection();
  }, [isDemoMode, user, loadFamilyFromDb, showToast]);

  // Listen for Service Worker notification click deep-links while /tree is already open
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const onSwMessage = (event) => {
      if (event.data?.type === 'OPEN_CHAT_CONVERSATION' && event.data.conversationId) {
        setInitialChatConvId(event.data.conversationId);
        setIsChatOpen(true);
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, []);

  // Sync layout on direction/privacy/collapse/branchFilter/role change
  useEffect(() => {
    const famId = familyData.familyInfo?._id || familyData.familyInfo?.id || 'default';
    const dirKey = direction === 'horizontal' ? 'horizontal' : 'vertical';
    const cloudPos = familyData.familyInfo?.layoutPositions?.[dirKey] || {};
    const dirPositions = Object.keys(cloudPos).length > 0 ? cloudPos : loadSavedPositions(famId, direction);
    setCustomPositions(dirPositions);
    refreshLayout(direction, focusMemberId, familyData, collapsedUnionIds, collapsedMemberIds, effectivePrivacyMode, dirPositions, canEdit, branchFilter);
  }, [direction, focusMemberId, branchFilter, collapsedUnionIds, collapsedMemberIds, effectivePrivacyMode, canEdit]);

  // Smoothly auto-frame focused subtree whenever focus person or scope changes
  const prevFocusRef = useRef(null);
  useEffect(() => {
    const prev = prevFocusRef.current;
    prevFocusRef.current = focusMemberId;
    if (focusMemberId || (prev && !focusMemberId)) {
      const timer = setTimeout(() => {
        reactFlow.fitView({ padding: focusMemberId ? 0.25 : 0.2, duration: 550 });
      }, 90);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [focusMemberId, branchFilter, reactFlow]);

  // Global Cmd+K / Ctrl+K shortcut to open Command Palette search
  useEffect(() => {
    const handleGlobalKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Sync active selection & relationship path highlights onto nodes/edges without recalculating layout
  useEffect(() => {
    const selMemId = selectedMember?.id || null;
    const selUnionId = selectedUnion?.id || null;
    const hlMembers = highlightedPath ? new Set(highlightedPath.pathMemberIds || []) : null;
    const hlEdges = highlightedPath ? new Set(highlightedPath.pathEdgeIds || []) : null;
    const hlUnions = highlightedPath ? new Set(highlightedPath.pathUnionIds || []) : null;

    setNodes(nds =>
      nds.map(n => {
        if (n.type === 'coupleNode') {
          const p1In = Boolean(hlMembers?.has(n.data?.partner1?.id));
          const p2In = Boolean(hlMembers?.has(n.data?.partner2?.id));
          const isDimmed = Boolean(hlMembers && !p1In && !p2In);
          return {
            ...n,
            data: {
              ...n.data,
              canEdit,
              selectedMemberId: selMemId,
              selectedUnionId: selUnionId,
              highlightedMemberIds: hlMembers,
              isPathDimmed: isDimmed,
            },
          };
        }
        if (n.type === 'memberNode') {
          const isInPath = Boolean(hlMembers?.has(n.id));
          const isDimmed = Boolean(hlMembers && !isInPath);
          return {
            ...n,
            data: {
              ...n.data,
              canEdit,
              selectedMemberId: selMemId,
              selectedUnionId: selUnionId,
              isPathHighlighted: isInPath,
              isPathDimmed: isDimmed,
            },
          };
        }
        if (n.type === 'unionNode') {
          const isDimmed = Boolean(hlUnions && !hlUnions.has(n.id));
          return {
            ...n,
            style: isDimmed ? { opacity: 0.35 } : undefined,
          };
        }
        return n;
      })
    );

    setEdges(eds =>
      eds.map(edge => {
        if (!hlEdges) {
          if (!edge.data?.originalStyle) return edge;
          return {
            ...edge,
            animated: false,
            style: edge.data.originalStyle,
          };
        }

        const originalStyle = edge.data?.originalStyle || edge.style || { stroke: '#64748b', strokeWidth: 2 };
        const isHighlightedEdge = hlEdges.has(edge.id) || (hlUnions && Array.from(hlUnions).some(uId => edge.id.includes(uId)));

        return {
          ...edge,
          animated: isHighlightedEdge,
          data: {
            ...edge.data,
            originalStyle,
          },
          style: isHighlightedEdge
            ? { ...originalStyle, stroke: '#f59e0b', strokeWidth: 3.5 }
            : { ...originalStyle, opacity: 0.2 },
        };
      })
    );
  }, [selectedMember, selectedUnion, highlightedPath, canEdit, setNodes, setEdges]);

  // Handle Node Clicks
  const handleNodeClick = useCallback((event, node) => {
    if (node.type === 'memberNode') {
      const member = familyData.members.find(m => m.id === node.id);
      setSelectedUnion(null);
      setSelectedMember(member || null);
    } else if (node.type === 'unionNode') {
      const union = familyData.unions.find(u => u.id === node.id);
      setSelectedMember(null);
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
    if (!memberId) return;
    setFocusMemberId(memberId);
    setSelectedMember(null);
    const m = familyData.members.find(x => x.id === memberId);
    if (m) {
      showToast(`🎯 Focused on ${m.firstName} — switch scopes above`);
    }
  }, [familyData.members, showToast]);

  // Reset focus mode
  const handleResetFocus = useCallback(() => {
    setFocusMemberId(null);
    setBranchFilter('immediate');
    showToast('Returned to full family tree.');
  }, [showToast]);

  // Search Spotlight Selection (supports both single MemberCardNode and combined CoupleCardNode)
  const handleSelectFromSearch = useCallback((member) => {
    const node = nodes.find(
      n => n.id === member.id || n.data?.partner1?.id === member.id || n.data?.partner2?.id === member.id
    );
    if (node) {
      let centerX = node.position.x + NODE_WIDTH / 2;
      let centerY = node.position.y + NODE_HEIGHT / 2;
      if (node.type === 'coupleNode') {
        const isPartner2 = node.data?.partner2?.id === member.id;
        if (direction === 'vertical') {
          centerX = node.position.x + (isPartner2 ? 375 : 125);
        } else {
          centerY = node.position.y + (isPartner2 ? 162 : 54);
        }
      }
      reactFlow.setCenter(centerX, centerY, {
        zoom: 1.25,
        duration: 800,
      });
      setSelectedUnion(null);
      setSelectedMember(member);
    }
  }, [nodes, direction, reactFlow]);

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

  // Rename Family Tree (Owner only)
  const handleRenameFamily = useCallback(async (familyId, nextName) => {
    if (!nextName || !nextName.trim()) return;
    const clean = nextName.trim();
    if (isLiveDb && isMongoId(familyId)) {
      try {
        const res = await familyAPI.updateFamily(familyId, { familyName: clean });
        if (res?.family) {
          setAvailableFamilies(prev =>
            prev.map(f => ((f._id || f.id) === familyId ? { ...f, familyName: res.family.familyName } : f))
          );
          setFamilyData(prev =>
            (prev.familyInfo?._id || prev.familyInfo?.id) === familyId
              ? { ...prev, familyInfo: { ...prev.familyInfo, familyName: res.family.familyName } }
              : prev
          );
          showToast(`Renamed tree to "${res.family.familyName}"`);
        }
      } catch (err) {
        showToast(err.message || 'Could not rename family tree.');
      }
      return;
    }

    setAvailableFamilies(prev =>
      prev.map(f => ((f._id || f.id) === familyId ? { ...f, familyName: clean } : f))
    );
    setFamilyData(prev => ({ ...prev, familyInfo: { ...prev.familyInfo, familyName: clean } }));
  }, [isLiveDb, showToast]);

  // Delete Entire Family Tree from MongoDB (via accessible in-app dialog)
  const handleDeleteFamily = useCallback((familyId) => {
    setDeleteConfirmFamilyId(familyId);
  }, []);

  const executeDeleteFamily = useCallback(async () => {
    const familyId = deleteConfirmFamilyId;
    if (!familyId) return;
    setIsDeletingFamily(true);
    try {
      await familyAPI.deleteFamily(familyId);
      setDeleteConfirmFamilyId(null);
      showToast("🗑️ Family tree deleted from database.");

      const famsRes = await familyAPI.getMyFamilies();
      const remaining = famsRes.families || [];
      setAvailableFamilies(remaining);

      if (remaining.length > 0) {
        await loadFamilyFromDb(remaining[0]._id);
      } else {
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
      showToast("Failed to delete family tree: " + (err.message || 'Server error'));
    } finally {
      setIsDeletingFamily(false);
    }
  }, [deleteConfirmFamilyId, loadFamilyFromDb, showToast, user]);

  // Claim Profile (Persisted to DB)
  const handleClaimProfile = useCallback(async (memberId) => {
    let claimedName = '';
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;
    const activeUserId = user?._id || user?.id || familyData.currentUserId;

    if (isLiveDb && isMongoId(memberId) && isMongoId(currentFamId)) {
      try {
        await memberAPI.claimProfile(memberId);
        await loadFamilyFromDb(currentFamId);
        showToast('Profile claimed and linked to your account!');
        return;
      } catch (e) {
        showToast(e.message || 'Unable to claim profile.');
        return;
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

  // Preserve & adjust custom positions when nodes fuse into couples or new children/parents are added
  const updateCustomPositionsAfterAdd = useCallback(({
    famId,
    mode,
    targetMemberId,
    newMemberId,
    newUnionId = null,
    parentVisualId = null,
    existingParentId = null,
    siblingVisualIds = [],
  }) => {
    if (!customPositions || Object.keys(customPositions).length === 0) return null;

    const nextPos = { ...customPositions };
    const isVert = direction === 'vertical';
    const coupleW = isVert ? COUPLE_WIDTH : NODE_WIDTH;
    const coupleH = isVert ? NODE_HEIGHT : COUPLE_HEIGHT_HORIZONTAL;
    let changed = false;

    if (mode === 'partner' && newUnionId && nextPos[targetMemberId]) {
      const oldPos = nextPos[targetMemberId];
      delete nextPos[targetMemberId];
      nextPos[`couple_${newUnionId}`] = isVert
        ? { x: Math.round(oldPos.x - (coupleW - NODE_WIDTH) / 2), y: oldPos.y }
        : { x: oldPos.x, y: Math.round(oldPos.y - (coupleH - NODE_HEIGHT) / 2) };
      changed = true;
    } else if (mode === 'parent' && newUnionId && existingParentId && nextPos[existingParentId]) {
      const oldPos = nextPos[existingParentId];
      delete nextPos[existingParentId];
      nextPos[`couple_${newUnionId}`] = isVert
        ? { x: Math.round(oldPos.x - (coupleW - NODE_WIDTH) / 2), y: oldPos.y }
        : { x: oldPos.x, y: Math.round(oldPos.y - (coupleH - NODE_HEIGHT) / 2) };
      changed = true;
    } else if (mode === 'child' && parentVisualId && nextPos[parentVisualId]) {
      const pPos = nextPos[parentVisualId];
      const isParentCouple = parentVisualId.startsWith('couple_');
      const pW = isParentCouple ? coupleW : NODE_WIDTH;
      const pH = isParentCouple ? coupleH : NODE_HEIGHT;

      const siblingNodes = siblingVisualIds
        .map(sId => ({ id: sId, pos: nextPos[sId] || nodes.find(n => n.id === sId)?.position, node: nodes.find(n => n.id === sId) }))
        .filter(s => Boolean(s.pos));

      if (siblingNodes.length === 0) {
        // Exactly central down (or central right in horizontal) under parent card
        nextPos[newMemberId] = isVert
          ? {
              x: Math.round(pPos.x + (pW - NODE_WIDTH) / 2),
              y: Math.round(pPos.y + pH + 84),
            }
          : {
              x: Math.round(pPos.x + pW + 104),
              y: Math.round(pPos.y + (pH - NODE_HEIGHT) / 2),
            };
      } else if (isVert) {
        let maxRight = -Infinity;
        let rowY = siblingNodes[0].pos.y;
        siblingNodes.forEach(s => {
          const sW = s.node?.width || (s.id.startsWith('couple_') ? COUPLE_WIDTH : NODE_WIDTH);
          maxRight = Math.max(maxRight, s.pos.x + sW);
          rowY = s.pos.y;
        });
        nextPos[newMemberId] = { x: Math.round(maxRight + 48), y: Math.round(rowY) };
      } else {
        let maxBottom = -Infinity;
        let colX = siblingNodes[0].pos.x;
        siblingNodes.forEach(s => {
          const sH = s.node?.height || (s.id.startsWith('couple_') ? COUPLE_HEIGHT_HORIZONTAL : NODE_HEIGHT);
          maxBottom = Math.max(maxBottom, s.pos.y + sH);
          colX = s.pos.x;
        });
        nextPos[newMemberId] = { x: Math.round(colX), y: Math.round(maxBottom + 48) };
      }
      changed = true;
    }

    if (!changed) return null;
    setCustomPositions(nextPos);
    syncPositionsToCloud(famId, direction, nextPos, isLayoutFixed);
    return nextPos;
  }, [customPositions, direction, nodes, isLayoutFixed, syncPositionsToCloud]);

  // Update Union (Edit marriage status, dates, notes)
  const handleUpdateUnion = useCallback(async (unionId, updates) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;

    if (isLiveDb && isMongoId(unionId) && isMongoId(currentFamId)) {
      try {
        await unionAPI.updateUnion(unionId, updates);
        await loadFamilyFromDb(currentFamId);
        setSelectedUnion(prev => (prev && prev.id === unionId ? { ...prev, ...updates } : prev));
        showToast('Union details updated & saved to database!');
        return;
      } catch (err) {
        showToast(`Could not update union: ${err.message}`);
        return;
      }
    }

    setFamilyData(prev => {
      const updatedUnions = prev.unions.map(u => (u.id === unionId ? { ...u, ...updates } : u));
      const updated = { ...prev, unions: updatedUnions };
      refreshLayout(direction, focusMemberId, updated, collapsedUnionIds, collapsedMemberIds, privacyMode, null, canEdit);
      return updated;
    });
    setSelectedUnion(prev => (prev && prev.id === unionId ? { ...prev, ...updates } : prev));
    showToast('Union details updated!');
  }, [
    isLiveDb,
    familyData,
    loadFamilyFromDb,
    direction,
    focusMemberId,
    collapsedUnionIds,
    collapsedMemberIds,
    privacyMode,
    effectivePrivacyMode,
    canEdit,
    refreshLayout,
    showToast,
  ]);

  // Unlink / Split Union back into separate cards
  const handleDeleteUnion = useCallback(async (unionId, keepParentId) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;

    if (isLiveDb && isMongoId(unionId) && isMongoId(currentFamId)) {
      try {
        await unionAPI.deleteUnion(unionId, keepParentId);
        await loadFamilyFromDb(currentFamId);
        setSelectedUnion(null);
        showToast('Couple unlinked into separate cards.');
        return;
      } catch (err) {
        showToast(`Could not unlink union: ${err.message}`);
        return;
      }
    }

    setFamilyData(prev => {
      const targetU = prev.unions.find(u => u.id === unionId);
      const fallbackParent = keepParentId || targetU?.partner1Id;
      const updatedUnions = prev.unions.filter(u => u.id !== unionId);
      const updatedRelationships = prev.relationships.map(r =>
        r.unionId === unionId ? { ...r, unionId: null, singleParentId: fallbackParent } : r
      );
      const updated = { ...prev, unions: updatedUnions, relationships: updatedRelationships };
      refreshLayout(direction, focusMemberId, updated, collapsedUnionIds, collapsedMemberIds, privacyMode, null, canEdit);
      return updated;
    });
    setSelectedUnion(null);
    showToast('Couple unlinked into separate cards.');
  }, [
    isLiveDb,
    familyData,
    loadFamilyFromDb,
    direction,
    focusMemberId,
    collapsedUnionIds,
    collapsedMemberIds,
    privacyMode,
    effectivePrivacyMode,
    canEdit,
    refreshLayout,
    showToast,
  ]);

  // Handle Quick Add / Link Existing Submission (PERSISTED TO MONGODB!)
  const handleAddMember = useCallback(async ({ targetMemberId, mode, newMemberData, existingMemberId, childRelationType, partnerUnionStatus }) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;

    if (isLiveDb && isMongoId(currentFamId)) {
      try {
        let newMemberId;
        let displayFirstName = newMemberData?.firstName || 'Member';

        if (existingMemberId && isMongoId(existingMemberId)) {
          newMemberId = existingMemberId;
          const existingObj = familyData.members.find(m => m.id === existingMemberId);
          displayFirstName = existingObj?.firstName || 'Member';
        } else {
          // 1. Add New Member in MongoDB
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
          newMemberId = memberRes.member._id.toString();
          displayFirstName = memberRes.member.firstName;
        }

        let nextCustomPositions = null;

        if (mode === 'partner' && isMongoId(targetMemberId)) {
          // 2. Create Union in MongoDB
          const uRes = await unionAPI.createUnion({
            familyId: currentFamId,
            partner1Id: targetMemberId,
            partner2Id: newMemberId,
            status: partnerUnionStatus || 'married',
          });
          const createdUnionId = (uRes.union?._id || uRes.union?.id)?.toString();
          if (createdUnionId) {
            nextCustomPositions = updateCustomPositionsAfterAdd({
              famId: currentFamId,
              mode: 'partner',
              targetMemberId,
              newMemberId,
              newUnionId: createdUnionId,
            });
          }
          logActivity('UNION_CREATED', `Linked partner ${displayFirstName}`);
        } else if (mode === 'child' && isMongoId(targetMemberId)) {
          // 3. Link child in MongoDB (prefer explicit targetUnion if triggered from CoupleCardNode)
          const targetUnion =
            quickAddConfig.targetUnion ||
            familyData.unions.find(u => u.partner1Id === targetMemberId || u.partner2Id === targetMemberId);

          if (targetUnion && isMongoId(targetUnion._id || targetUnion.id)) {
            const uId = (targetUnion._id || targetUnion.id).toString();
            const siblingIds = familyData.relationships
              .filter(r => r.unionId === uId)
              .map(r => {
                const cUnion = familyData.unions.find(ux => ux.partner1Id === r.childId || ux.partner2Id === r.childId);
                return cUnion ? `couple_${cUnion.id}` : r.childId;
              });

            await relationshipAPI.addRelationship({
              familyId: currentFamId,
              unionId: uId,
              childId: newMemberId,
              relationshipType: childRelationType || 'biological',
            });

            nextCustomPositions = updateCustomPositionsAfterAdd({
              famId: currentFamId,
              mode: 'child',
              targetMemberId,
              newMemberId,
              parentVisualId: `couple_${uId}`,
              siblingVisualIds: siblingIds,
            });
          } else {
            const siblingIds = familyData.relationships
              .filter(r => r.singleParentId === targetMemberId)
              .map(r => {
                const cUnion = familyData.unions.find(ux => ux.partner1Id === r.childId || ux.partner2Id === r.childId);
                return cUnion ? `couple_${cUnion.id}` : r.childId;
              });

            await relationshipAPI.addRelationship({
              familyId: currentFamId,
              singleParentId: targetMemberId,
              childId: newMemberId,
              relationshipType: childRelationType || 'biological',
            });

            nextCustomPositions = updateCustomPositionsAfterAdd({
              famId: currentFamId,
              mode: 'child',
              targetMemberId,
              newMemberId,
              parentVisualId: targetMemberId,
              siblingVisualIds: siblingIds,
            });
          }
          logActivity('RELATIONSHIP_CREATED', `Linked ${displayFirstName} as ${childRelationType || 'biological'} child`);
        } else if (mode === 'parent' && isMongoId(targetMemberId)) {
          // Check if targetMember ALREADY has an existing single parent
          const existingParentRels = familyData.relationships.filter(
            r => (r.childId === targetMemberId || r.childId === targetMemberId.toString()) && !r.isDeleted
          );
          const existingSingleParentRel = existingParentRels.find(r => r.singleParentId);

          if (existingSingleParentRel && isMongoId(existingSingleParentRel.singleParentId)) {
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

            nextCustomPositions = updateCustomPositionsAfterAdd({
              famId: currentFamId,
              mode: 'parent',
              targetMemberId,
              newMemberId,
              newUnionId,
              existingParentId,
            });

            logActivity('UNION_CREATED', `Linked parents ${existingParent?.firstName} & ${displayFirstName} in marriage for ${quickAddConfig.targetMember?.firstName}`);
          } else {
            await relationshipAPI.addRelationship({
              familyId: currentFamId,
              singleParentId: newMemberId,
              childId: targetMemberId,
              relationshipType: 'biological',
            });
            logActivity('RELATIONSHIP_CREATED', `Linked parent ${displayFirstName}`);
          }
        } else if (mode === 'root') {
          logActivity('MEMBER_CREATED', `Added first member ${displayFirstName}`);
        }

        // Re-fetch clean state from MongoDB
        await loadFamilyFromDb(currentFamId, true, nextCustomPositions);
        showToast(existingMemberId ? `🔗 Linked ${displayFirstName} & saved to database!` : `✅ Added ${displayFirstName} & saved to database!`);
        return;
      } catch (err) {
        if (existingMemberId) {
          showToast(`⚠️ ${err.message || 'Could not link existing member.'}`);
          return;
        }
        console.warn("DB add member failed, falling back to local state:", err);
      }
    }

    // Local / Offline fallback
    const existingObj = existingMemberId ? familyData.members.find(m => m.id === existingMemberId) : null;
    const newMemberId = existingObj ? existingObj.id : `mem_${Date.now()}`;
    const newMember = existingObj || {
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
      const updatedMembers = existingObj ? prev.members : [...prev.members, newMember];
      let updatedUnions = [...prev.unions];
      let updatedRelationships = [...prev.relationships];
      let nextCustomPositions = null;

      if (mode === 'root') {
        logActivity('MEMBER_CREATED', `Added first member ${newMember.firstName}`);
      } else if (mode === 'partner') {
        const dup = prev.unions.some(
          u =>
            (u.partner1Id === targetMemberId && u.partner2Id === newMemberId) ||
            (u.partner1Id === newMemberId && u.partner2Id === targetMemberId)
        );
        if (!dup && targetMemberId !== newMemberId) {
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
          nextCustomPositions = updateCustomPositionsAfterAdd({
            famId: currentFamId,
            mode: 'partner',
            targetMemberId,
            newMemberId,
            newUnionId,
          });
          logActivity('UNION_CREATED', `Linked partner ${newMember.firstName} for ${quickAddConfig.targetMember?.firstName}`);
        }
      } else if (mode === 'child') {
        const targetUnion =
          quickAddConfig.targetUnion ||
          prev.unions.find(u => u.partner1Id === targetMemberId || u.partner2Id === targetMemberId);

        if (targetUnion) {
          const siblingIds = prev.relationships
            .filter(r => r.unionId === targetUnion.id)
            .map(r => {
              const cUnion = prev.unions.find(ux => ux.partner1Id === r.childId || ux.partner2Id === r.childId);
              return cUnion ? `couple_${cUnion.id}` : r.childId;
            });

          updatedRelationships.push({
            id: `rel_${Date.now()}`,
            unionId: targetUnion.id,
            childId: newMemberId,
            relationshipType: childRelationType || 'biological',
          });
          nextCustomPositions = updateCustomPositionsAfterAdd({
            famId: currentFamId,
            mode: 'child',
            targetMemberId,
            newMemberId,
            parentVisualId: `couple_${targetUnion.id}`,
            siblingVisualIds: siblingIds,
          });
        } else {
          const siblingIds = prev.relationships
            .filter(r => r.singleParentId === targetMemberId)
            .map(r => {
              const cUnion = prev.unions.find(ux => ux.partner1Id === r.childId || ux.partner2Id === r.childId);
              return cUnion ? `couple_${cUnion.id}` : r.childId;
            });

          updatedRelationships.push({
            id: `rel_${Date.now()}`,
            singleParentId: targetMemberId,
            childId: newMemberId,
            relationshipType: childRelationType || 'biological',
          });
          nextCustomPositions = updateCustomPositionsAfterAdd({
            famId: currentFamId,
            mode: 'child',
            targetMemberId,
            newMemberId,
            parentVisualId: targetMemberId,
            siblingVisualIds: siblingIds,
          });
        }
        logActivity('RELATIONSHIP_CREATED', `Linked ${newMember.firstName} as ${childRelationType || 'biological'} child`);
      } else if (mode === 'parent') {
        const existingSingleParentRel = prev.relationships.find(
          r => r.childId === targetMemberId && r.singleParentId && !r.isDeleted
        );

        if (existingSingleParentRel && existingSingleParentRel.singleParentId !== newMemberId) {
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
          nextCustomPositions = updateCustomPositionsAfterAdd({
            famId: currentFamId,
            mode: 'parent',
            targetMemberId,
            newMemberId,
            newUnionId,
            existingParentId,
          });
          logActivity('UNION_CREATED', `Linked parents ${existingParent?.firstName} & ${newMember.firstName} in marriage for ${quickAddConfig.targetMember?.firstName}`);
        } else {
          updatedRelationships.push({
            id: `rel_${Date.now()}`,
            singleParentId: newMemberId,
            childId: targetMemberId,
            relationshipType: 'biological',
          });
          logActivity('RELATIONSHIP_CREATED', `Linked parent ${newMember.firstName} for ${quickAddConfig.targetMember?.firstName}`);
        }
      }

      const updated = {
        ...prev,
        members: updatedMembers,
        unions: updatedUnions,
        relationships: updatedRelationships,
      };

      refreshLayout(direction, focusMemberId, updated, collapsedUnionIds, collapsedMemberIds, privacyMode, nextCustomPositions, canEdit);
      showToast(existingObj ? `Linked ${newMember.firstName}` : `Added ${newMember.firstName}`);
      return updated;
    });
  }, [
    isLiveDb,
    familyData,
    loadFamilyFromDb,
    quickAddConfig.targetMember,
    quickAddConfig.targetUnion,
    direction,
    focusMemberId,
    collapsedUnionIds,
    collapsedMemberIds,
    privacyMode,
    effectivePrivacyMode,
    canEdit,
    refreshLayout,
    updateCustomPositionsAfterAdd,
    logActivity,
    showToast,
  ]);

  // Collaboration Handlers (Wired to MongoDB with Demo Fallback)
  const handleSendInvite = useCallback(async ({ email, role, claimedMemberId }) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;

    if (isLiveDb && isMongoId(currentFamId)) {
      const res = await invitationAPI.sendInvitation({
        familyId: currentFamId,
        invitedEmail: email,
        role,
        claimedMemberId: claimedMemberId || null,
      });
      if (res.invitation) {
        const invEntry = {
          id: res.invitation._id,
          email: res.invitation.invitedEmail,
          role: res.invitation.role,
          claimedMemberId: res.invitation.claimedMemberId,
          sentTime: 'Just now',
        };
        setPendingInvites(prev => [invEntry, ...prev]);
      }
      const inviteLink = res.rawToken
        ? `${window.location.origin}/invite/${res.rawToken}`
        : res.inviteLink;
      showToast(`Invitation link created for ${email}`);
      return { ...res, inviteLink };
    }

    const mockToken = Math.random().toString(36).substring(2, 15);
    const link = `${window.location.origin}/invite/${mockToken}`;
    const newInvite = {
      id: `inv_${Date.now()}`,
      email,
      role,
      claimedMemberId,
      sentTime: 'Just now',
    };
    setPendingInvites(prev => [newInvite, ...prev]);
    logActivity('INVITATION_SENT', `Sent ${role} invitation to ${email}`);
    return { inviteLink: link };
  }, [isLiveDb, familyData.familyInfo, logActivity, showToast]);

  const handleRevokeInvite = useCallback(async (inviteId) => {
    if (isLiveDb && isMongoId(inviteId)) {
      try {
        await invitationAPI.revokeInvitation(inviteId);
        showToast('Invitation revoked.');
      } catch (err) {
        showToast(err.message || 'Could not revoke invitation');
        return;
      }
    }
    setPendingInvites(prev => prev.filter(inv => inv.id !== inviteId));
  }, [isLiveDb, showToast]);

  const handleUpdateRole = useCallback(async (collaboratorId, newRole) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;
    if (isLiveDb && isMongoId(currentFamId) && isMongoId(collaboratorId)) {
      try {
        await familyAPI.updateMembershipRole(currentFamId, collaboratorId, newRole);
        showToast(`Collaborator role updated to ${newRole}.`);
      } catch (err) {
        showToast(err.message || 'Failed to update role');
        return;
      }
    }
    setCollaborators(prev =>
      prev.map(c => (c.id === collaboratorId ? { ...c, role: newRole } : c))
    );
    const target = collaborators.find(c => c.id === collaboratorId);
    if (target) {
      logActivity('PROFILE_CLAIMED', `Updated ${target.name}'s role to ${newRole}`);
    }
  }, [isLiveDb, familyData.familyInfo, collaborators, logActivity, showToast]);

  const handleRemoveCollaborator = useCallback(async (collaboratorId) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;
    if (isLiveDb && isMongoId(currentFamId) && isMongoId(collaboratorId)) {
      try {
        await familyAPI.removeMembership(currentFamId, collaboratorId);
        showToast('Collaborator removed.');
      } catch (err) {
        showToast(err.message || 'Failed to remove collaborator');
        return;
      }
    }
    const target = collaborators.find(c => c.id === collaboratorId);
    setCollaborators(prev => prev.filter(c => c.id !== collaboratorId));
    if (target) {
      logActivity('PROFILE_CLAIMED', `Removed collaborator ${target.name}`);
    }
  }, [isLiveDb, familyData.familyInfo, collaborators, logActivity, showToast]);

  const focusedMemberObj = useMemo(() => {
    return focusMemberId ? familyData.members.find(m => m.id === focusMemberId) : null;
  }, [focusMemberId, familyData.members]);

  const activeMembersList = useMemo(() => {
    return familyData.members.filter(m => !m.isDeleted);
  }, [familyData.members]);

  const focusedVisibleCount = useMemo(() => {
    if (!focusMemberId) return activeMembersList.length;
    const ids = new Set();
    nodes.forEach(n => {
      if (n.type === 'memberNode') ids.add(n.id);
      else if (n.type === 'coupleNode') {
        if (n.data?.partner1?.id) ids.add(n.data.partner1.id);
        if (n.data?.partner2?.id) ids.add(n.data.partner2.id);
      }
    });
    return ids.size;
  }, [focusMemberId, nodes, activeMembersList.length]);

  const archivedMembersList = useMemo(() => {
    return familyData.members.filter(m => m.isDeleted);
  }, [familyData.members]);

  const unclaimedMembersList = useMemo(() => {
    return activeMembersList.filter(m => !m.userId);
  }, [activeMembersList]);

  const currentUserMemberId = useMemo(() => {
    const activeUId = (user?._id || user?.id || familyData.currentUserId || '').toString();
    const match = activeMembersList.find(m => m.userId && m.userId.toString() === activeUId);
    return match?.id || null;
  }, [activeMembersList, user, familyData.currentUserId]);

  const privacySafeFamilyData = useMemo(() => {
    if (effectivePrivacyMode !== 'viewer') return familyData;
    const myId = (user?._id || user?.id || familyData.currentUserId || '').toString();
    const memberById = new Map((familyData.members || []).map(m => [m.id, m]));
    return {
      ...familyData,
      members: (familyData.members || []).map(m => {
        if (!m.isAlive || (m.userId && myId && m.userId.toString() === myId)) return m;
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
      }),
      unions: (familyData.unions || []).map(u => {
        const p1 = memberById.get(u.partner1Id);
        const p2 = memberById.get(u.partner2Id);
        const involvesSelf =
          (p1?.userId && myId && p1.userId.toString() === myId) ||
          (p2?.userId && myId && p2.userId.toString() === myId);
        const hasLiving = Boolean(p1?.isAlive || p2?.isAlive);
        if (!hasLiving || involvesSelf) return u;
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
      }),
    };
  }, [familyData, effectivePrivacyMode, user]);

  const allMilestones = useMemo(() => {
    return computeFamilyMilestones(privacySafeFamilyData.members, privacySafeFamilyData.unions);
  }, [privacySafeFamilyData]);

  const upcomingMilestonesCount = useMemo(() => {
    return allMilestones.filter(item => item.daysUntil <= 30).length;
  }, [allMilestones]);

  const pendingSuggestionsCount = useMemo(() => {
    return suggestions.filter(s => s.status === 'pending').length;
  }, [suggestions]);

  // PWA Install Prompt capture
  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      window.__deferredInstallPrompt = e;
      setDeferredInstallPrompt(e);
    };
    const handleAppInstalled = () => {
      window.__deferredInstallPrompt = null;
      setDeferredInstallPrompt(null);
      showToast('F@milyTree installed on your device!');
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [showToast]);

  const handleInstallApp = useCallback(async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    try {
      await deferredInstallPrompt.userChoice;
    } catch (e) {}
    window.__deferredInstallPrompt = null;
    setDeferredInstallPrompt(null);
  }, [deferredInstallPrompt]);

  // Trigger browser notifications & in-app celebration banner for Important Dates
  useEffect(() => {
    if (!allMilestones || allMilestones.length === 0) return;
    const famName = familyData.familyInfo?.familyName || 'F@milyTree';
    triggerUpcomingMilestoneNotifications(allMilestones, famName);

    if (!notifiedTodayToastRef.current) {
      const todayItem = allMilestones.find(m => m.daysUntil === 0);
      if (todayItem) {
        notifiedTodayToastRef.current = true;
        showToast(
          todayItem.type === 'birthday'
            ? `🎂 Today is ${todayItem.title}'s Birthday!`
            : todayItem.type === 'anniversary'
              ? `💍 Today is ${todayItem.title}'s Wedding Anniversary!`
              : `🕯️ Remembrance Day today for ${todayItem.title}`
        );
      }
    }
  }, [allMilestones, familyData.familyInfo?.familyName, showToast]);

  // Active-tab Live Sync polling (syncs collaborator changes seamlessly without full page reload)
  useEffect(() => {
    const famId = familyData.familyInfo?._id || familyData.familyInfo?.id;
    if (isDemoMode || !isLiveDb || !isMongoId(famId)) return undefined;

    const checkForUpdates = async () => {
      if (document.visibilityState !== 'visible') return;
      if (editingMember || quickAddConfig.isOpen || selectedUnion || isNodeDraggingRef.current) return;
      try {
        const res = await familyAPI.getCompleteTree(famId, true);
        if (res?.success && res?.family) {
          const nextSig = computeResponseSignature(res);
          if (lastTreeSignatureRef.current && nextSig !== lastTreeSignatureRef.current) {
            await loadFamilyFromDb(famId, true);
          }
        }
      } catch (e) {
        // Silent background sync error handling
      }
    };

    const intervalId = setInterval(checkForUpdates, 15000);
    const onVisChange = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdates();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [
    isDemoMode,
    isLiveDb,
    familyData.familyInfo?._id,
    familyData.familyInfo?.id,
    editingMember,
    quickAddConfig.isOpen,
    selectedUnion,
    computeResponseSignature,
    loadFamilyFromDb,
  ]);

  // Edit Suggestions Handlers
  const handleCreateSuggestion = useCallback(async ({ memberId, proposedChanges, note }) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;
    if (!isLiveDb || !isMongoId(currentFamId)) {
      throw new Error('Suggestions require a live saved family tree.');
    }
    const res = await suggestionAPI.createSuggestion({
      familyId: currentFamId,
      memberId,
      proposedChanges,
      note,
    });
    if (res.suggestion) {
      setSuggestions(prev => [res.suggestion, ...prev]);
    }
    showToast('Edit suggestion sent to family editors!');
  }, [isLiveDb, familyData.familyInfo, showToast]);

  const handleApproveSuggestion = useCallback(async (suggestionId) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;
    await suggestionAPI.approveSuggestion(suggestionId);
    if (isLiveDb && isMongoId(currentFamId)) {
      await loadFamilyFromDb(currentFamId, true);
    }
    showToast('Suggestion approved and applied to profile!');
  }, [isLiveDb, familyData.familyInfo, loadFamilyFromDb, showToast]);

  const handleRejectSuggestion = useCallback(async (suggestionId) => {
    await suggestionAPI.rejectSuggestion(suggestionId);
    setSuggestions(prev =>
      prev.map(s => (s._id === suggestionId ? { ...s, status: 'rejected' } : s))
    );
    showToast('Edit suggestion dismissed.');
  }, [showToast]);

  // 1-Click Instant Self-Start for Brand-New Empty Trees
  useEffect(() => {
    if (user?.name && !quickSelfName) {
      setQuickSelfName(user.name);
    }
  }, [user?.name, quickSelfName]);

  const handleQuickStartSelf = useCallback(async (e) => {
    e?.preventDefault();
    if (!canEdit || isQuickStarting) return;
    const rawName = (quickSelfName || user?.name || 'Me').trim();
    const parts = rawName.split(/\s+/);
    const firstName = parts[0] || 'Me';
    const lastName = parts.slice(1).join(' ');
    const currentFamId = familyData.familyInfo?._id || familyData.familyInfo?.id;

    setIsQuickStarting(true);
    try {
      if (isLiveDb && isMongoId(currentFamId)) {
        const res = await memberAPI.addMember({
          familyId: currentFamId,
          firstName,
          lastName,
          gender: quickSelfGender,
          isAlive: true,
          generation: 1,
        });
        const newId = res?.member?._id || res?.member?.id;
        if (newId) {
          try {
            await memberAPI.claimProfile(newId);
          } catch {}
        }
        await loadFamilyFromDb(currentFamId, true);
        showToast('Started your tree! Click your card to add Parents, Partner, or Children.');
      }
    } catch (err) {
      showToast(err?.message || 'Could not create your starter card.');
    } finally {
      setIsQuickStarting(false);
    }
  }, [canEdit, isQuickStarting, quickSelfName, quickSelfGender, user?.name, familyData.familyInfo, isLiveDb, loadFamilyFromDb, showToast]);

  // JSON / GEDCOM Import Handler
  const handleImportTree = useCallback(async (parsedData) => {
    const currentFamId = familyData.familyInfo._id || familyData.familyInfo.id;
    if (isLiveDb && isMongoId(currentFamId) && canEdit) {
      const res = await familyAPI.importTree(currentFamId, parsedData);
      await loadFamilyFromDb(currentFamId, true);
      showToast(`Imported ${res.imported?.members || 0} members & ${res.imported?.unions || 0} unions!`);
      return;
    }

    // Offline / Demo fallback
    setFamilyData(prev => {
      const next = {
        ...prev,
        members: [...prev.members, ...(parsedData.members || [])],
        unions: [...prev.unions, ...(parsedData.unions || [])],
        relationships: [...prev.relationships, ...(parsedData.relationships || [])],
      };
      refreshLayout(direction, focusMemberId, next, collapsedUnionIds, collapsedMemberIds, privacyMode, customPositions, canEdit, branchFilter);
      return next;
    });
    showToast(`Imported ${parsedData.members?.length || 0} members into canvas!`);
  }, [
    isLiveDb,
    canEdit,
    familyData.familyInfo,
    loadFamilyFromDb,
    showToast,
    refreshLayout,
    direction,
    focusMemberId,
    collapsedUnionIds,
    collapsedMemberIds,
    privacyMode,
    customPositions,
    branchFilter,
  ]);

  return (
    <div className="fixed inset-0 w-full h-[100dvh] bg-slate-50 dark:bg-[#07090e] text-slate-900 overflow-hidden font-['Plus_Jakarta_Sans',sans-serif]">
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
        privacyMode={effectivePrivacyMode}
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
        onRenameFamily={handleRenameFamily}
        onDeleteFamily={handleDeleteFamily}
        currentFamily={familyData.familyInfo}
        availableFamilies={availableFamilies}
        onSelectFamily={handleSelectFamily}
        isLiveDb={isLiveDb}
        currentUser={user}
        onLogout={async () => {
          disconnectChatSocket();
          await logout();
          navigate('/login');
        }}
        isDemoMode={isDemoMode}
        onQuickAdd={() => handleTriggerQuickAdd(null, 'root')}
        isLayoutFixed={isLayoutFixed}
        onToggleFixLayout={handleToggleFixLayout}
        onResetToAutoLayout={handleResetToAutoLayout}
        canEdit={canEdit}
        userRole={currentUserRole}
        isActualViewerRole={isActualViewerRole}
        onOpenRelationFinder={() => {
          setRelationTargetBId(null);
          setIsRelationFinderOpen(true);
        }}
        onOpenMilestones={() => setIsMilestonesOpen(true)}
        upcomingMilestonesCount={upcomingMilestonesCount}
        branchFilter={branchFilter}
        onChangeBranchFilter={setBranchFilter}
        onOpenSuggestions={() => setIsSuggestionsOpen(true)}
        pendingSuggestionsCount={pendingSuggestionsCount}
        canInstallApp={Boolean(deferredInstallPrompt)}
        onInstallApp={handleInstallApp}
        onOpenChat={() => setIsChatOpen(true)}
        unreadChatCount={unreadChatCount}
        onlineContacts={onlineContacts}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
        onNotify={showToast}
      />

      {/* Interactive Glassic Focus View Studio Bar (Desktop + Mobile) */}
      <FocusControlBar
        focusMember={focusedMemberObj}
        branchFilter={branchFilter}
        onChangeBranchFilter={setBranchFilter}
        onSelectFocusMember={handleFocusMember}
        onOpenProfile={(m) => setSelectedMember(m)}
        onFitView={() => reactFlow.fitView({ padding: 0.25, duration: 500 })}
        onResetFocus={handleResetFocus}
        allMembers={familyData.members}
        unions={familyData.unions}
        relationships={familyData.relationships}
        visibleMemberCount={focusedVisibleCount}
        totalMemberCount={activeMembersList.length}
      />

      {/* Highlighted Relationship Path Banner */}
      {highlightedPath && (
        <div className="fixed top-[4.5rem] sm:top-20 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-1.5rem)] bg-amber-500 text-slate-950 px-3.5 sm:px-4 py-2 rounded-2xl shadow-xl border border-amber-300 flex items-center gap-2 sm:gap-3 text-xs font-bold animate-in slide-in-from-top-3">
          <span className="truncate">✨ {highlightedPath.label}</span>
          <button
            onClick={() => setHighlightedPath(null)}
            className="px-2 py-0.5 rounded-lg bg-slate-950/15 hover:bg-slate-950/25 text-slate-950 text-[11px] font-bold transition-colors cursor-pointer shrink-0"
          >
            Clear
          </button>
        </div>
      )}

      {/* Toast Notification for MongoDB persistence feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.button
            type="button"
            onClick={() => setToastMessage(null)}
            title="Dismiss notification"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="fixed bottom-24 md:bottom-6 right-3 md:right-6 z-50 max-w-[calc(100vw-1.5rem)] bg-slate-900/95 backdrop-blur-md text-white px-4 py-2.5 rounded-2xl shadow-2xl border border-slate-700/60 flex items-center gap-2.5 text-xs font-semibold cursor-pointer active:scale-95 text-left"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
            <span>{toastMessage}</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Empty State Banner when family tree has 0 members */}
      {activeMembersList.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 p-4">
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-6 sm:p-7 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xl max-w-md w-full text-center pointer-events-auto animate-in zoom-in-95 space-y-4">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900 flex items-center justify-center mx-auto mb-2.5 text-2xl shadow-sm">
                🌱
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{familyData.familyInfo.familyName}</h3>
              {familyData.familyInfo.familyCode && (
                <p className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300 font-bold mt-1.5 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 rounded-full inline-block border border-indigo-200 dark:border-indigo-800">
                  Family ID: {familyData.familyInfo.familyCode}
                </p>
              )}
            </div>

            {canEdit && isLiveDb ? (
              <form
                onSubmit={handleQuickStartSelf}
                className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50/90 via-teal-50/60 to-indigo-50/70 dark:from-emerald-950/40 dark:via-slate-800/80 dark:to-indigo-950/40 border border-emerald-200/80 dark:border-emerald-800/50 text-left space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                    ⚡ Quick Start With Yourself
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">10 sec setup</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={quickSelfName}
                    onChange={(e) => setQuickSelfName(e.target.value)}
                    placeholder="Your Full Name"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                  />
                  <select
                    aria-label="Your gender"
                    value={quickSelfGender}
                    onChange={(e) => setQuickSelfGender(e.target.value)}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 outline-none"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={isQuickStarting}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-60"
                >
                  {isQuickStarting ? 'Creating Your Card...' : 'Create My Card & Start →'}
                </button>
              </form>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {canEdit
                  ? 'Add your first family member, or join an existing tree with a Family ID.'
                  : 'This family tree has no members yet. Contact the tree owner to add members.'}
              </p>
            )}

            <div className="flex flex-col gap-2">
              {canEdit && (
                <button
                  onClick={() => handleTriggerQuickAdd(null, 'root')}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>+ Add First Member</span>
                </button>
              )}
              <button
                onClick={() => setIsJoinOpen(true)}
                className="px-4 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-indigo-200/60 dark:border-indigo-800/60"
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
        onNodeDragStart={() => { isNodeDraggingRef.current = true; }}
        onNodeDragStop={(event, node) => {
          isNodeDraggingRef.current = false;
          handleNodeDragStop(event, node);
        }}
        nodesDraggable={!isLayoutFixed && canEdit}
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
            if (n.type === 'coupleNode') return '#6366f1';
            if (n.type === 'unionNode') return '#f59e0b';
            if (n.data?.gender === 'female') return '#f43f5e';
            return '#3b82f6';
          }}
          nodeBorderRadius={6}
          maskColor={isDark ? "rgba(7, 9, 14, 0.75)" : "rgba(241, 245, 249, 0.7)"}
          style={{ width: 180, height: 110 }}
          className="!hidden md:!block !bottom-6 !left-6 !w-[180px] !h-[110px] !m-0 !bg-white/95 dark:!bg-slate-900/95 !border !border-slate-200/90 dark:!border-slate-800 !rounded-2xl !shadow-lg !overflow-hidden backdrop-blur-md z-10"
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
        privacyMode={effectivePrivacyMode}
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        onSelectMember={(m) => setSelectedMember(m)}
        onFocusMember={handleFocusMember}
        onClaimProfile={handleClaimProfile}
        onQuickAdd={handleTriggerQuickAdd}
        onEditProfile={(m) => setEditingMember(m)}
        onSoftDeleteMember={handleSoftDeleteMember}
        onFindRelationship={(m) => {
          setRelationTargetBId(m?.id || null);
          setIsRelationFinderOpen(true);
        }}
        onSuggestEdit={isLiveDb ? handleCreateSuggestion : undefined}
        onMessageMember={
          isLiveDb
            ? (targetUid) => {
                setInitialDmUserId(targetUid);
                setIsChatOpen(true);
              }
            : undefined
        }
        canEdit={canEdit}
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

      {/* Export Canvas Poster & JSON/GEDCOM Backup Modal */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        familyName={privacySafeFamilyData.familyInfo.familyName}
        nodes={nodes}
        familyData={privacySafeFamilyData}
        isDark={isDark}
        canEdit={canEdit}
        onImportTree={handleImportTree}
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
        currentUserRole={currentUserRole}
      />

      {/* Collaboration Activity Drawer */}
      <ActivityDrawer
        isOpen={isActivityOpen}
        onClose={() => setIsActivityOpen(false)}
        activities={activities}
      />

      {/* Upcoming Birthdays & Anniversaries Drawer */}
      <MilestonesDrawer
        isOpen={isMilestonesOpen}
        onClose={() => setIsMilestonesOpen(false)}
        members={privacySafeFamilyData.members}
        unions={privacySafeFamilyData.unions}
        familyName={privacySafeFamilyData.familyInfo.familyName}
        onSelectMember={handleSelectFromSearch}
      />

      {/* Viewer Edit Suggestions Queue Modal */}
      <SuggestionsModal
        isOpen={isSuggestionsOpen}
        onClose={() => setIsSuggestionsOpen(false)}
        suggestions={suggestions}
        members={familyData.members}
        canEdit={canEdit}
        onApprove={handleApproveSuggestion}
        onReject={handleRejectSuggestion}
      />

      {/* Relationship Finder Modal */}
      <RelationshipFinderModal
        isOpen={isRelationFinderOpen}
        onClose={() => setIsRelationFinderOpen(false)}
        members={familyData.members}
        unions={familyData.unions}
        relationships={familyData.relationships}
        currentUserMemberId={currentUserMemberId}
        initialMemberBId={relationTargetBId}
        onHighlightPath={(res) => {
          setHighlightedPath(res);
          showToast(`Highlighted relationship: ${res.label}`);
        }}
        onClearHighlight={() => setHighlightedPath(null)}
        hasActiveHighlight={Boolean(highlightedPath)}
      />

      {/* Union Details / Edit / Unlink Dialog */}
      <UnionDetailsModal
        union={selectedUnion}
        allMembers={familyData.members}
        relationships={familyData.relationships}
        isOpen={Boolean(selectedUnion)}
        onClose={() => setSelectedUnion(null)}
        onUpdateUnion={handleUpdateUnion}
        onDeleteUnion={handleDeleteUnion}
        canEdit={canEdit}
      />

      {/* Real-Time WhatsApp-Style Family Chat & Direct Messages */}
      <FamilyChatDrawer
        isOpen={isChatOpen}
        onClose={() => {
          setIsChatOpen(false);
          setInitialDmUserId(null);
          if (window.location.search.includes('chat=')) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        }}
        familyId={familyData.familyInfo?._id || familyData.familyInfo?.id}
        familyName={familyData.familyInfo?.familyName}
        currentUser={user}
        userRole={currentUserRole}
        isDemoMode={isDemoMode}
        initialConversationId={initialChatConvId}
        initialDmUserId={initialDmUserId}
        onClearInitialTarget={() => {
          setInitialChatConvId(null);
          setInitialDmUserId(null);
        }}
        familyMembers={familyData.members}
        familyUnions={familyData.unions}
        familyRelationships={familyData.relationships}
        currentUserMemberId={currentUserMemberId}
        milestones={allMilestones}
        onOpenInvite={() => setIsInviteOpen(true)}
        onUnreadCountChange={setUnreadChatCount}
        onOnlineContactsChange={setOnlineContacts}
        onTreeSyncEvent={(payload) => {
          const activeFamId = (familyData.familyInfo?._id || familyData.familyInfo?.id || '').toString();
          const myId = (user?._id || user?.id || '').toString();
          if (payload?.familyId === activeFamId && payload?.actorUserId !== myId) {
            loadFamilyFromDb(activeFamId, true);
            if (payload.summary) showToast(`🔄 ${payload.summary}`);
          }
        }}
        onNotify={showToast}
      />

      {/* Command Palette */}
      <CommandPalette
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        members={activeMembersList}
        onSelectMember={handleSelectFromSearch}
        onFocusMember={handleFocusMember}
      />

      {/* Quick Add / Link Existing Modal */}
      <QuickAddModal
        isOpen={quickAddConfig.isOpen}
        onClose={() => setQuickAddConfig({ isOpen: false, targetMember: null, targetUnion: null, mode: 'child' })}
        targetMember={quickAddConfig.targetMember}
        mode={quickAddConfig.mode}
        allMembers={familyData.members}
        onAddMember={handleAddMember}
      />

      {/* Feedback & Story Collection Modal */}
      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        defaultName={user?.name || ''}
        defaultCategory="testimonial"
        onSubmitted={() => showToast('Thank you for sharing your story & feedback!')}
      />

      {/* Delete Family Confirmation Dialog */}
      {deleteConfirmFamilyId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete family tree"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in"
          onClick={() => !isDeletingFamily && setDeleteConfirmFamilyId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100"
          >
            <h3 className="text-base font-bold text-rose-600 dark:text-rose-400">
              Delete Family Tree?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This will permanently remove this family tree and all its members, unions, and history from the database. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isDeletingFamily}
                onClick={() => setDeleteConfirmFamilyId(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingFamily}
                onClick={executeDeleteFamily}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50"
              >
                {isDeletingFamily ? 'Deleting...' : 'Yes, Delete Tree'}
              </button>
            </div>
          </div>
        </div>
      )}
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
