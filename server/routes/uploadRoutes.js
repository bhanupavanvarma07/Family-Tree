import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { uploadToCloudinary, uploadChatMediaToCloudinary } from '../config/cloudinary.js';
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

// Whitelist of permitted chat voice-note audio MIME types
const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'video/webm', // Some Chromium builds report MediaRecorder audio as video/webm
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/mpeg',
  'audio/wav',
]);

const ALLOWED_AUDIO_EXTENSIONS = /\.(webm|ogg|opus|m4a|mp4|mp3|wav)$/i;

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

/**
 * Inspects audio buffer magic bytes (WebM/EBML, OggS, WAV, MP3, MP4/M4A).
 */
export function isValidAudioMagicBytes(buffer) {
  if (!buffer || buffer.length < 12) return false;

  // WebM / Matroska EBML header: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return true;
  }
  // Ogg / Opus: OggS
  if (buffer.subarray(0, 4).toString('ascii') === 'OggS') {
    return true;
  }
  // WAV: RIFF....WAVE
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    return true;
  }
  // MP3 with ID3 header or MPEG sync word
  if (
    buffer.subarray(0, 3).toString('ascii') === 'ID3' ||
    (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0)
  ) {
    return true;
  }
  // MP4 / M4A / AAC container: ....ftyp
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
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

const uploadChatMedia = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max for chat photos or voice notes
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const baseMime = (file.mimetype || '').split(';')[0].trim().toLowerCase();

    const isImg = ALLOWED_MIME_TYPES.has(baseMime) && ALLOWED_EXTENSIONS.test(ext);
    const isAud = ALLOWED_AUDIO_MIME_TYPES.has(baseMime) && ALLOWED_AUDIO_EXTENSIONS.test(ext);

    if (isImg || isAud) {
      cb(null, true);
    } else {
      cb(
        new Error('Unsupported chat attachment. Only JPEG/PNG/WEBP/GIF images or WEBM/OGG/MP3/M4A/WAV voice notes are allowed.'),
        false
      );
    }
  },
});

// Upload chat photo or voice note to Cloudinary
router.post('/chat-media', requireAuth, uploadLimiter, uploadChatMedia.single('media'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach an image or voice note file.' });
    }

    const baseMime = (req.file.mimetype || '').split(';')[0].trim().toLowerCase();
    const isImg = ALLOWED_MIME_TYPES.has(baseMime);
    const kind = isImg ? 'image' : 'audio';

    if (isImg && !isValidImageMagicBytes(req.file.buffer)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image file signature.',
      });
    }

    if (!isImg && !isValidAudioMagicBytes(req.file.buffer)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid audio file signature.',
      });
    }

    const result = await uploadChatMediaToCloudinary(req.file.buffer, kind, baseMime);

    res.json({
      success: true,
      kind,
      mediaUrl: result.secure_url,
      publicId: result.public_id,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
