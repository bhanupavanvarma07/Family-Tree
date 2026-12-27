import Feedback from '../models/Feedback.js';
import { sanitizeString } from '../utils/sanitizer.js';

const ALLOWED_CATEGORIES = ['testimonial', 'feature', 'bug', 'general'];

// POST /api/feedback
export async function submitFeedback(req, res, next) {
  try {
    const {
      name,
      location = '',
      badge = '',
      category = 'testimonial',
      rating = 5,
      message,
      allowPublicDisplay = false,
    } = req.body || {};

    const cleanName = sanitizeString(String(name || req.user?.name || '')).trim();
    const cleanMessage = sanitizeString(String(message || '')).trim();
    const cleanLocation = sanitizeString(String(location || '')).trim().slice(0, 120);
    const cleanBadge = sanitizeString(String(badge || '')).trim().slice(0, 80);
    const safeCategory = ALLOWED_CATEGORIES.includes(category) ? category : 'general';
    const numericRating = Math.min(5, Math.max(1, parseInt(rating, 10) || 5));
    const consentPublic = Boolean(allowPublicDisplay);

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your name (at least 2 characters).',
      });
    }

    if (!cleanMessage || cleanMessage.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Please enter at least 10 characters in your message.',
      });
    }

    // Only authenticated users who explicitly consent to a positive testimonial auto-qualify for public showcase
    const isAutoApproved =
      Boolean(req.user?._id) &&
      consentPublic &&
      safeCategory === 'testimonial' &&
      numericRating >= 4;

    const feedback = await Feedback.create({
      userId: req.user?._id || null,
      name: cleanName.slice(0, 100),
      location: cleanLocation,
      badge: cleanBadge || 'Verified Family Builder',
      category: safeCategory,
      rating: numericRating,
      message: cleanMessage.slice(0, 1000),
      allowPublicDisplay: consentPublic,
      isApproved: isAutoApproved,
    });

    res.status(201).json({
      success: true,
      message: isAutoApproved
        ? 'Thank you! Your family story has been saved and shared.'
        : 'Thank you for your feedback! We have recorded it safely.',
      feedback: {
        _id: feedback._id,
        name: feedback.name,
        location: feedback.location,
        badge: feedback.badge,
        category: feedback.category,
        rating: feedback.rating,
        message: feedback.message,
        allowPublicDisplay: feedback.allowPublicDisplay,
        isApproved: feedback.isApproved,
        createdAt: feedback.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/feedback/public
export async function getPublicTestimonials(req, res, next) {
  try {
    const items = await Feedback.find({
      allowPublicDisplay: true,
      isApproved: true,
      category: 'testimonial',
    })
      .select('name location badge rating message createdAt')
      .sort({ createdAt: -1 })
      .limit(12)
      .lean();

    res.json({
      success: true,
      testimonials: items,
    });
  } catch (error) {
    next(error);
  }
}
