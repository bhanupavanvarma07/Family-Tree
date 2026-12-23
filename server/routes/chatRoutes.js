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
} from '../controllers/chatController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/conversations', getConversations);
router.post('/dm', openOrCreateDM);
router.get('/conversations/:id/messages', getMessages);
router.post('/conversations/:id/messages', sendMessage);
router.post('/conversations/:id/read', markConversationRead);
router.post('/conversations/:id/pin', togglePinMessage);

router.patch('/messages/:id', editMessage);
router.delete('/messages/:id', deleteMessage);
router.post('/messages/:id/react', reactToMessage);

export default router;
