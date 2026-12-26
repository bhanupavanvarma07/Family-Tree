import mongoose from 'mongoose';

const chatConversationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['family', 'dm'],
      required: true,
    },
    familyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Family',
      default: null,
      index: true,
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    // Canonical sorted key (`minUserId_maxUserId`) for 1-on-1 DMs; omitted on family chats
    dmKey: {
      type: String,
      trim: true,
    },
    pinnedMessageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatMessage',
      default: null,
    },
    lastMessageAt: {
      type: Date,
      default: null,
      index: true,
    },
    lastMessageText: {
      type: String,
      default: '',
      maxlength: 300,
    },
    lastMessageType: {
      type: String,
      enum: ['text', 'image', 'audio', 'poll', 'system', ''],
      default: '',
    },
    lastMessageSenderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    announcementsOnly: {
      type: Boolean,
      default: false,
    },
    mutedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  { timestamps: true }
);

chatConversationSchema.index(
  { familyId: 1, type: 1 },
  { unique: true, partialFilterExpression: { type: 'family' } }
);
chatConversationSchema.index(
  { dmKey: 1 },
  { unique: true, sparse: true }
);
chatConversationSchema.index({ participants: 1, lastMessageAt: -1 });

export default mongoose.model('ChatConversation', chatConversationSchema);
