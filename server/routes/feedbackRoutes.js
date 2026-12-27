import { Router } from 'express';
import { submitFeedback, getPublicTestimonials } from '../controllers/feedbackController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/public', getPublicTestimonials);
router.post('/', optionalAuth, submitFeedback);

export default router;
