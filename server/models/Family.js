import mongoose from 'mongoose';

const familySchema = new mongoose.Schema(
  {
    familyName: {
      type: String,
      required: [true, 'Please provide a family tree name'],
      trim: true,
    },
    familyCode: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    defaultLayout: {
      type: String,
      enum: ['vertical', 'horizontal'],
      default: 'vertical',
    },
    layoutPositions: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ vertical: {}, horizontal: {} }),
    },
    isLayoutFixed: {
      type: Boolean,
      default: true,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Family', familySchema);
