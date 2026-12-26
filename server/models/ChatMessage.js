import mongoose from 'mongoose';

const reactionSchema = new mongoose.Schema(
  {
    emoji: {
      type: String,
      required: true,
      maxlength: 16,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { _id: false }
);

const chatMessageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatConversation',
      required: true,
      index: true,
    },
    familyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Family',
      default: null,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['text', 'image', 'audio', 'poll', 'system'],
      default: 'text',
    },
    text: {
      type: String,
      default: '',
      trim: true,
      maxlength: 4000,
    },
    poll: {
      question: {
        type: String,
        default: '',
        maxlength: 280,
      },
      allowMultiple: {
        type: Boolean,
        default: false,
      },
      options: [
        {
          _id: false,
          id: { type: String, required: true },
          text: { type: String, required: true, maxlength: 120 },
          votes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
        },
      ],
    },
    mediaUrl: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    mediaDurationSec: {
      type: Number,
      default: 0,
      min: 0,
      max: 600,
    },
    replyTo: {
      messageId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ChatMessage',
        default: null,
      },
      senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      senderName: {
        type: String,
        default: '',
        maxlength: 120,
      },
      text: {
        type: String,
        default: '',
        maxlength: 300,
      },
      type: {
        type: String,
        default: 'text',
      },
    },
    reactions: [reactionSchema],
    deliveredTo: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    editedAt: {
      type: Date,
      default: null,
    },
    deletedForEveryone: {
      type: Boolean,
      default: false,
    },
    deletedFor: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    starredBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    forwarded: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

chatMessageSchema.index({ conversationId: 1, createdAt: -1 });
chatMessageSchema.index({ conversationId: 1, readBy: 1 });

export default mongoose.model('ChatMessage', chatMessageSchema);
