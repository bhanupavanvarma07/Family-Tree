import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { uploadToCloudinary } from '../config/cloudinary.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Whitelist of permitted image MIME types (SVG excluded to prevent Stored XSS)
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp|gif)$/i;

/**
 * Inspects file buffer magic bytes to guard against spoofed MIME headers/extensions.
 */
export function isValidImageMagicBytes(buffer) {
  if (!buffer || buffer.length < 12) return false;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // GIF: 47 49 46 38 (GIF87a / GIF89a)
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return true;
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }

  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1, // Only 1 file per request
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    // Check both extension and MIME type
    if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.test(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file format. Only JPEG, PNG, WEBP, and GIF images are permitted.'), false);
    }
  },
});

// Upload profile photo to Cloudinary
// Protected by requireAuth and uploadLimiter to prevent denial-of-service and quota drainage
router.post('/', requireAuth, uploadLimiter, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select an image file to upload.' });
    }

    if (!isValidImageMagicBytes(req.file.buffer)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image file signature. File content does not match JPEG, PNG, WEBP, or GIF.',
      });
    }

    // Sanitize filename to prevent directory traversal
    const safeFilename = path.basename(req.file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');

    const result = await uploadToCloudinary(req.file.buffer, safeFilename);

    res.json({
      success: true,
      message: 'Image uploaded successfully.',
      imageUrl: result.secure_url,
      publicId: result.public_id,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
