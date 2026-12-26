import { Router } from 'express';
import {
  getConversations,
  openOrCreateDM,
  getMessages,
  sendMessage,
  markConversationRead,
  editMessage,
  deleteMessage,
  reactToMessage,
  togglePinMessage,
  toggleStarMessage,
  forwardMessage,
  toggleMuteConversation,
  updateConversationSettings,
  votePoll,
  getConversationMedia,
  getIceServers,
} from '../controllers/chatController.js';
import { requireAuth } from '../middleware/auth.js';
import { chatLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(requireAuth);

router.get('/conversations', getConversations);
router.get('/ice-servers', getIceServers);
router.post('/dm', openOrCreateDM);
router.get('/conversations/:id/messages', getMessages);
router.get('/conversations/:id/media', getConversationMedia);
router.post('/conversations/:id/messages', chatLimiter, sendMessage);
router.post('/conversations/:id/read', markConversationRead);
router.post('/conversations/:id/pin', togglePinMessage);
router.post('/conversations/:id/mute', toggleMuteConversation);
router.post('/conversations/:id/settings', updateConversationSettings);

router.patch('/messages/:id', editMessage);
router.delete('/messages/:id', deleteMessage);
router.post('/messages/:id/react', reactToMessage);
router.post('/messages/:id/vote', votePoll);
router.post('/messages/:id/star', toggleStarMessage);
router.post('/messages/:id/forward', chatLimiter, forwardMessage);

export default router;
