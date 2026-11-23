import mongoose from 'mongoose';

const relationshipSchema = new mongoose.Schema(
  {
    familyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Family',
      required: true,
      index: true,
    },
    unionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FamilyUnion',
      default: null,
      index: true,
    },
    singleParentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FamilyMember',
      default: null,
      index: true,
    },
    childId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FamilyMember',
      required: true,
      index: true,
    },
    relationshipType: {
      type: String,
      enum: ['biological', 'adoptive', 'foster', 'guardian'],
      default: 'biological',
    },
  },
  { timestamps: true }
);

// Prevent duplicate relationship links for same child in same union
relationshipSchema.index({ familyId: 1, unionId: 1, childId: 1 });
relationshipSchema.index({ familyId: 1, singleParentId: 1, childId: 1 });

export default mongoose.model('Relationship', relationshipSchema);
