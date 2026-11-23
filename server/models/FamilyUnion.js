import mongoose from 'mongoose';

const dateSubSchema = new mongoose.Schema(
  {
    year: { type: Number, default: null },
    month: { type: Number, default: null, min: 1, max: 12 },
    day: { type: Number, default: null, min: 1, max: 31 },
    isApproximated: { type: Boolean, default: false },
  },
  { _id: false }
);

const familyUnionSchema = new mongoose.Schema(
  {
    familyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Family',
      required: true,
      index: true,
    },
    partner1Id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FamilyMember',
      required: true,
      index: true,
    },
    partner2Id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FamilyMember',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['married', 'divorced', 'separated', 'partner'],
      default: 'married',
    },
    marriageDate: {
      type: dateSubSchema,
      default: null,
    },
    divorceDate: {
      type: dateSubSchema,
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

// Prevent exact duplicate union of the same two partners in the same family
familyUnionSchema.index({ familyId: 1, partner1Id: 1, partner2Id: 1 });

export default mongoose.model('FamilyUnion', familyUnionSchema);
