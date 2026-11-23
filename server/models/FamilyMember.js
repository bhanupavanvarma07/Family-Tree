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

const familyMemberSchema = new mongoose.Schema(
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
      index: { unique: true, sparse: true },
    },
    firstName: {
      type: String,
      required: [true, 'Please provide first name'],
      trim: true,
    },
    lastName: {
      type: String,
      default: '',
      trim: true,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      default: 'other',
    },
    isAlive: {
      type: Boolean,
      default: true,
    },
    dateOfBirth: {
      type: dateSubSchema,
      default: () => ({ year: null, month: null, day: null, isApproximated: false }),
    },
    dateOfDeath: {
      type: dateSubSchema,
      default: null,
    },
    profileImage: {
      type: String,
      default: '',
    },
    occupation: {
      type: String,
      default: '',
    },
    location: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      default: '',
    },
    generation: {
      type: Number,
      default: 1,
    },
    birthOrder: {
      type: Number,
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

// Compound index for querying members of a family
familyMemberSchema.index({ familyId: 1, isDeleted: 1 });

export default mongoose.model('FamilyMember', familyMemberSchema);
