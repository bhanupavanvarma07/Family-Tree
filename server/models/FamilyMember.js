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
      default: null,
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
    gotra: {
      type: String,
      default: '',
      trim: true,
    },
    intiperu: {
      type: String,
      default: '',
      trim: true,
    },
    nativeVillage: {
      type: String,
      default: '',
      trim: true,
    },
    teluguName: {
      type: String,
      default: '',
      trim: true,
    },
    gallery: [
      {
        _id: false,
        id: { type: String, required: true },
        url: { type: String, required: true },
        caption: { type: String, default: '', trim: true },
        year: { type: Number, default: null },
      },
    ],
    lifeEvents: [
      {
        _id: false,
        id: { type: String, required: true },
        year: { type: Number, default: null },
        title: { type: String, required: true, trim: true },
        category: {
          type: String,
          enum: ['milestone', 'education', 'career', 'marriage', 'move', 'achievement', 'memorial'],
          default: 'milestone',
        },
        description: { type: String, default: '', trim: true },
      },
    ],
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
// Allow a user to claim one profile per family tree (and join multiple separate trees)
familyMemberSchema.index(
  { familyId: 1, userId: 1 },
  {
    unique: true,
    partialFilterExpression: { userId: { $type: 'objectId' } },
  }
);

export default mongoose.model('FamilyMember', familyMemberSchema);
