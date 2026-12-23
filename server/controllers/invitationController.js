import crypto from 'crypto';
import mongoose from 'mongoose';
import Invitation from '../models/Invitation.js';
import FamilyMembership from '../models/FamilyMembership.js';
import FamilyMember from '../models/FamilyMember.js';
import Family from '../models/Family.js';
import ActivityLog from '../models/ActivityLog.js';
import { emitTreeUpdated } from '../socket/chatSocket.js';
import { getFamilyAdminIds } from '../services/chatAuthService.js';
import { sendPushToUsers } from '../services/pushService.js';

// POST /api/invitations
export async function sendInvitation(req, res, next) {
  try {
    const { familyId, invitedEmail, role, claimedMemberId } = req.body;

    if (!familyId || !invitedEmail) {
      return res.status(400).json({ success: false, message: 'familyId and invitedEmail are required.' });
    }

    const email = invitedEmail.toLowerCase().trim();

    // Check if user is already an active member of this family
    const existingMemberships = await FamilyMembership.find({
      familyId,
      status: 'active',
    }).populate('userId', 'email');

    const alreadyMember = existingMemberships.some(
      m => m.userId?.email?.toLowerCase() === email
    );

    if (alreadyMember) {
      return res.status(400).json({
        success: false,
        message: 'This user is already a member of this family tree.',
      });
    }

    // Generate random 32-byte invitation token and hash
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Expires in 7 days
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await Invitation.create({
      familyId,
      invitedEmail: email,
      invitedBy: req.user._id,
      role: role || 'viewer',
      tokenHash,
      claimedMemberId: claimedMemberId || null,
      status: 'pending',
      expiresAt,
    });

    await ActivityLog.create({
      familyId,
      performedBy: req.user._id,
      action: 'INVITATION_SENT',
      targetType: 'Invitation',
      targetId: invitation._id.toString(),
      summary: `Sent ${role || 'viewer'} invitation to ${email}`,
    });

    const inviteLink = `${process.env.CLIENT_URL || 'http://localhost:3000'}/invite/${rawToken}`;

    res.status(201).json({
      success: true,
      message: 'Invitation generated successfully.',
      invitation: {
        _id: invitation._id,
        invitedEmail: invitation.invitedEmail,
        role: invitation.role,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
        claimedMemberId: invitation.claimedMemberId,
      },
      inviteLink,
      rawToken,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/invitations?familyId=...
export async function getFamilyInvitations(req, res, next) {
  try {
    const familyId = req.query.familyId;
    if (!familyId) {
      return res.status(400).json({ success: false, message: 'familyId query parameter is required.' });
    }

    const invitations = await Invitation.find({
      familyId,
      status: 'pending',
      expiresAt: { $gt: new Date() },
    })
      .populate('invitedBy', 'name email avatarUrl')
      .populate('claimedMemberId', 'firstName lastName profileImage');

    res.json({
      success: true,
      invitations,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/invitations/verify/:token
export async function verifyInvitation(req, res, next) {
  try {
    const rawToken = req.params.token;
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const invitation = await Invitation.findOne({
      tokenHash,
      status: 'pending',
      expiresAt: { $gt: new Date() },
    })
      .populate('familyId', 'familyName description')
      .populate('invitedBy', 'name email avatarUrl')
      .populate('claimedMemberId', 'firstName lastName profileImage');

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: 'Invitation link is invalid, expired, or has already been accepted.',
      });
    }

    res.json({
      success: true,
      invitation,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/invitations/accept/:token
export async function acceptInvitation(req, res, next) {
  try {
    const rawToken = req.params.token;
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Atomically mark pending non-expired invitation as accepted (prevents double-accept race)
    const invitation = await Invitation.findOneAndUpdate(
      {
        tokenHash,
        status: 'pending',
        expiresAt: { $gt: new Date() },
      },
      { $set: { status: 'accepted' } },
      { new: false }
    );

    if (!invitation) {
      return res.status(400).json({
        success: false,
        message: 'Invalid, expired, or already accepted invitation.',
      });
    }

    // Check if membership already exists (preserve or create)
    let membership = await FamilyMembership.findOne({
      familyId: invitation.familyId,
      userId: req.user._id,
    });

    if (!membership) {
      membership = await FamilyMembership.create({
        familyId: invitation.familyId,
        userId: req.user._id,
        role: invitation.role,
        status: 'active',
      });
    } else if (membership.status !== 'active') {
      membership.status = 'active';
      membership.role = invitation.role;
      await membership.save();
    }

    // Link claimed profile only if unclaimed and user does not already own another profile in this family
    if (invitation.claimedMemberId) {
      const alreadyClaimedInFamily = await FamilyMember.exists({
        familyId: invitation.familyId,
        userId: req.user._id,
      });
      if (!alreadyClaimedInFamily) {
        await FamilyMember.findOneAndUpdate(
          { _id: invitation.claimedMemberId, familyId: invitation.familyId, userId: null },
          { $set: { userId: req.user._id } }
        );
      }
    }

    try {
      await ActivityLog.create({
        familyId: invitation.familyId,
        performedBy: req.user._id,
        action: 'PROFILE_CLAIMED',
        targetType: 'FamilyMembership',
        targetId: membership._id.toString(),
        summary: `${req.user.name} accepted invitation as ${invitation.role}`,
      });
    } catch (logErr) {
      console.warn('Could not write activity log for invitation accept:', logErr);
    }

    emitTreeUpdated(invitation.familyId, req.user._id, `${req.user.name} joined the family tree`);

    getFamilyAdminIds(invitation.familyId, { includeEditors: false })
      .then((ownerIds) => {
        const recipients = ownerIds.filter((id) => id !== req.user._id.toString());
        if (recipients.length > 0) {
          return sendPushToUsers(recipients, {
            title: 'Invitation Accepted!',
            body: `${req.user.name} accepted their invitation and joined as ${invitation.role}.`,
            tag: `invite-accepted-${invitation._id}`,
            url: '/tree',
            familyId: invitation.familyId.toString(),
          });
        }
      })
      .catch(() => {});

    res.json({
      success: true,
      message: 'Invitation accepted successfully.',
      familyId: invitation.familyId,
      role: invitation.role,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/invitations/:id (Revoke)
export async function revokeInvitation(req, res, next) {
  try {
    const invitationId = req.params.id;
    if (!invitationId || !mongoose.Types.ObjectId.isValid(invitationId)) {
      return res.status(400).json({ success: false, message: 'Invalid invitation ID.' });
    }

    const invitation = await Invitation.findById(invitationId);
    if (!invitation) {
      return res.status(404).json({ success: false, message: 'Invitation not found.' });
    }

    // IDOR Protection: Check user has owner or editor role on the invitation's family
    const family = await Family.findById(invitation.familyId);
    if (!family) {
      return res.status(404).json({ success: false, message: 'Family not found.' });
    }

    const isOwner = family.createdBy?.toString() === req.user._id.toString();
    const membership = await FamilyMembership.findOne({
      familyId: invitation.familyId,
      userId: req.user._id,
      status: 'active',
      role: { $in: ['owner', 'editor'] },
    });

    if (!isOwner && !membership) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to revoke invitations for this family.',
      });
    }

    invitation.status = 'revoked';
    await invitation.save();

    res.json({
      success: true,
      message: 'Invitation revoked successfully.',
    });
  } catch (error) {
    next(error);
  }
}
