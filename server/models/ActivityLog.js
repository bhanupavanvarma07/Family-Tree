import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    familyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Family',
      required: true,
      index: true,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'MEMBER_CREATED',
        'MEMBER_UPDATED',
        'MEMBER_ARCHIVED',
        'MEMBER_RESTORED',
        'MEMBER_DELETED',
        'UNION_CREATED',
        'UNION_UPDATED',
        'UNION_DELETED',
        'RELATIONSHIP_CREATED',
        'RELATIONSHIP_DELETED',
        'INVITATION_SENT',
        'PROFILE_CLAIMED',
        'COLLABORATOR_INVITED',
        'COLLABORATOR_JOINED',
        'FAMILY_CREATED',
        'TREE_IMPORTED',
        'SUGGESTION_APPROVED',
      ],
    },
    targetType: {
      type: String,
      required: true,
      enum: [
        'FamilyMember',
        'FamilyUnion',
        'Relationship',
        'Invitation',
        'Family',
        'User',
        'FamilyMembership',
        'EditSuggestion',
      ],
    },
    targetId: {
      type: String,
      default: '',
    },
    summary: {
      type: String,
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Query recent activity for a family quickly
activityLogSchema.index({ familyId: 1, createdAt: -1 });

export default mongoose.model('ActivityLog', activityLogSchema);
