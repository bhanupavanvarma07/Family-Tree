import mongoose from 'mongoose';
import EditSuggestion from '../models/EditSuggestion.js';
import FamilyMember from '../models/FamilyMember.js';
import ActivityLog from '../models/ActivityLog.js';
import { checkUserFamilyPermission } from '../middleware/checkRole.js';
import { sanitizeString } from '../utils/sanitizer.js';
import { emitTreeUpdated } from '../socket/chatSocket.js';
import { getFamilyAdminIds } from '../services/chatAuthService.js';
import { sendPushToUsers } from '../services/pushService.js';

const ALLOWED_SUGGESTION_FIELDS = [
  'firstName',
  'lastName',
  'teluguName',
  'gotra',
  'intiperu',
  'nativeVillage',
  'occupation',
  'location',
  'bio',
  'dateOfBirth',
  'dateOfDeath',
  'isAlive',
];

function sanitizeProposedChanges(raw = {}) {
  const clean = {};
  for (const key of ALLOWED_SUGGESTION_FIELDS) {
    if (raw[key] === undefined) continue;
    if (key === 'isAlive') {
      clean.isAlive = Boolean(raw.isAlive);
    } else if (key === 'dateOfBirth' || key === 'dateOfDeath') {
      if (raw[key] && typeof raw[key] === 'object') {
        clean[key] = {
          year: raw[key].year ? Number(raw[key].year) || null : null,
          month: raw[key].month ? Number(raw[key].month) || null : null,
          day: raw[key].day ? Number(raw[key].day) || null : null,
          isApproximated: Boolean(raw[key].isApproximated),
        };
      }
    } else if (typeof raw[key] === 'string') {
      clean[key] = sanitizeString(raw[key]);
    }
  }
  return clean;
}

// POST /api/suggestions
export async function createSuggestion(req, res, next) {
  try {
    const { familyId, memberId, proposedChanges, note } = req.body;
    if (!memberId || !mongoose.Types.ObjectId.isValid(memberId)) {
      return res.status(400).json({ success: false, message: 'Valid memberId is required.' });
    }

    const member = await FamilyMember.findOne({ _id: memberId, familyId, isDeleted: false });
    if (!member) {
      return res.status(404).json({ success: false, message: 'Family member not found in this tree.' });
    }

    const cleanChanges = sanitizeProposedChanges(proposedChanges);
    if (Object.keys(cleanChanges).length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide at least one suggested change.' });
    }

    const suggestion = await EditSuggestion.create({
      familyId,
      memberId,
      suggestedBy: req.user._id,
      proposedChanges: cleanChanges,
      note: sanitizeString(note || ''),
    });

    const populated = await EditSuggestion.findById(suggestion._id)
      .populate('suggestedBy', 'name email avatarUrl')
      .populate('memberId', 'firstName lastName profileImage');

    getFamilyAdminIds(familyId, { includeEditors: true })
      .then((adminIds) => {
        const recipients = adminIds.filter((id) => id !== req.user._id.toString());
        if (recipients.length > 0) {
          return sendPushToUsers(recipients, {
            title: 'New Edit Suggestion',
            body: `${req.user.name} suggested an edit for ${member.firstName} ${member.lastName || ''}`.trim(),
            tag: `suggestion-${suggestion._id}`,
            url: '/tree',
            familyId: familyId.toString(),
          });
        }
      })
      .catch(() => {});

    res.status(201).json({
      success: true,
      suggestion: populated,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/suggestions?familyId=...
export async function getSuggestions(req, res, next) {
  try {
    const { familyId } = req.query;
    const isEditor = req.familyRole === 'owner' || req.familyRole === 'editor';

    const query = { familyId };
    if (!isEditor) {
      query.suggestedBy = req.user._id;
    }

    const suggestions = await EditSuggestion.find(query)
      .sort({ status: 1, createdAt: -1 })
      .limit(50)
      .populate('suggestedBy', 'name email avatarUrl')
      .populate('memberId', 'firstName lastName profileImage')
      .populate('reviewedBy', 'name')
      .lean();

    res.json({
      success: true,
      suggestions,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/suggestions/:id/approve
export async function approveSuggestion(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid suggestion ID.' });
    }

    const suggestion = await EditSuggestion.findById(id);
    if (!suggestion) {
      return res.status(404).json({ success: false, message: 'Suggestion not found.' });
    }

    const perm = await checkUserFamilyPermission(req.user._id, suggestion.familyId, ['owner', 'editor']);
    if (!perm.allowed) {
      return res.status(403).json({ success: false, message: 'Only Owners or Editors can approve suggestions.' });
    }

    if (suggestion.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Suggestion is already ${suggestion.status}.` });
    }

    const member = await FamilyMember.findById(suggestion.memberId);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Target family member no longer exists.' });
    }

    const sanitized = sanitizeProposedChanges(suggestion.proposedChanges);
    Object.assign(member, sanitized);
    await member.save();

    suggestion.status = 'approved';
    suggestion.reviewedBy = req.user._id;
    suggestion.reviewedAt = new Date();
    await suggestion.save();

    try {
      await ActivityLog.create({
        familyId: suggestion.familyId,
        performedBy: req.user._id,
        action: 'SUGGESTION_APPROVED',
        targetType: 'EditSuggestion',
        targetId: suggestion._id.toString(),
        summary: `Approved edit suggestion for ${member.firstName} ${member.lastName}`,
      });
    } catch (e) {}

    emitTreeUpdated(suggestion.familyId, req.user._id, `${req.user.name} approved an edit for ${member.firstName}`);

    res.json({
      success: true,
      member,
      suggestion,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/suggestions/:id/reject
export async function rejectSuggestion(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid suggestion ID.' });
    }

    const suggestion = await EditSuggestion.findById(id);
    if (!suggestion) {
      return res.status(404).json({ success: false, message: 'Suggestion not found.' });
    }

    const perm = await checkUserFamilyPermission(req.user._id, suggestion.familyId, ['owner', 'editor']);
    if (!perm.allowed) {
      return res.status(403).json({ success: false, message: 'Only Owners or Editors can dismiss suggestions.' });
    }

    suggestion.status = 'rejected';
    suggestion.reviewedBy = req.user._id;
    suggestion.reviewedAt = new Date();
    await suggestion.save();

    res.json({
      success: true,
      suggestion,
    });
  } catch (error) {
    next(error);
  }
}
