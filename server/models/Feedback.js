import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Please provide your name'],
      trim: true,
      maxlength: 100,
    },
    location: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    badge: {
      type: String,
      default: 'Verified Family Story',
      trim: true,
      maxlength: 80,
    },
    category: {
      type: String,
      enum: ['testimonial', 'feature', 'bug', 'general'],
      default: 'testimonial',
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 5,
    },
    message: {
      type: String,
      required: [true, 'Please share your feedback or family story'],
      trim: true,
      maxlength: 1200,
    },
    allowPublicDisplay: {
      type: Boolean,
      default: false,
    },
    isApproved: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

feedbackSchema.index({ allowPublicDisplay: 1, isApproved: 1, createdAt: -1 });

export default mongoose.model('Feedback', feedbackSchema);
