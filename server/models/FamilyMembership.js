import mongoose from 'mongoose';

const familyMembershipSchema = new mongoose.Schema(
  {
    familyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Family',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['owner', 'editor', 'viewer'],
      default: 'viewer',
    },
    status: {
      type: String,
      enum: ['active', 'pending', 'invited'],
      default: 'active',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Unique membership per user per family
familyMembershipSchema.index({ familyId: 1, userId: 1 }, { unique: true });

export default mongoose.model('FamilyMembership', familyMembershipSchema);
