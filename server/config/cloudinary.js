import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure .env is loaded regardless of execution context
dotenv.config({ path: path.join(__dirname, '../.env') });
dotenv.config({ path: path.join(__dirname, '../../.env') });
dotenv.config();

function configureCloudinary() {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET;

  if (cloud_name && api_key && api_secret) {
    cloudinary.config({
      cloud_name,
      api_key,
      api_secret,
      secure: true,
    });
    return true;
  }
  return false;
}

export function extractCloudinaryPublicId(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  if (!imageUrl.includes('res.cloudinary.com/')) return null;
  const match = imageUrl.match(
    /\/upload\/(?:v\d+\/)?(familytree\/(?:profiles|chat-images|chat-audio)\/[^.?#]+)/i
  );
  return match ? match[1] : null;
}

export async function uploadToCloudinary(buffer, filename) {
  const isConfigured = configureCloudinary();

  if (!isConfigured) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Image storage (Cloudinary) is not configured on the server.');
    }
    console.warn('⚠️ Cloudinary credentials missing in .env. Using local development placeholder URL.');
    return {
      secure_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
      public_id: `mock_${Date.now()}`,
    };
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'familytree/profiles',
        resource_type: 'image',
        transformation: [
          { width: 400, height: 400, crop: 'fill', gravity: 'face' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

export async function deleteFromCloudinaryByUrl(imageUrl) {
  const publicId = extractCloudinaryPublicId(imageUrl);
  if (!publicId) return false;
  if (!configureCloudinary()) return false;

  const resourceType = publicId.includes('familytree/chat-audio/') ? 'video' : 'image';
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    return true;
  } catch (err) {
    console.warn(`Cloudinary cleanup warning for ${publicId}:`, err.message);
    return false;
  }
}

export async function uploadChatMediaToCloudinary(buffer, kind = 'image', mimetype = 'application/octet-stream') {
  const isConfigured = configureCloudinary();

  if (!isConfigured) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Media storage (Cloudinary) is not configured on the server.');
    }
    if (buffer.length <= 2 * 1024 * 1024) {
      const safeMime = (mimetype || (kind === 'audio' ? 'audio/webm' : 'image/png')).split(';')[0];
      return {
        secure_url: `data:${safeMime};base64,${buffer.toString('base64')}`,
        public_id: `mock_chat_${Date.now()}`,
      };
    }
    return {
      secure_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
      public_id: `mock_chat_${Date.now()}`,
    };
  }

  const isAudio = kind === 'audio';
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      isAudio
        ? {
            folder: 'familytree/chat-audio',
            resource_type: 'video',
          }
        : {
            folder: 'familytree/chat-images',
            resource_type: 'image',
            transformation: [
              { width: 1400, crop: 'limit' },
              { quality: 'auto', fetch_format: 'auto' },
            ],
          },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

export default cloudinary;
