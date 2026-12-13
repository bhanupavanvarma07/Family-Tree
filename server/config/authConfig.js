import crypto from 'crypto';

const DEV_ACCESS_FALLBACK = 'dev_only_ephemeral_access_secret_familytree';
const DEV_REFRESH_FALLBACK = 'dev_only_ephemeral_refresh_secret_familytree';

export function validateRuntimeConfig() {
  const isProd = process.env.NODE_ENV === 'production';
  const missing = [];

  if (!process.env.MONGO_URI) {
    missing.push('MONGO_URI');
  }

  if (isProd) {
    if (
      !process.env.JWT_SECRET ||
      process.env.JWT_SECRET.length < 16 ||
      process.env.JWT_SECRET.includes('super_secret_familytree')
    ) {
      missing.push('JWT_SECRET (strong >= 16 chars)');
    }
    if (
      !process.env.JWT_REFRESH_SECRET ||
      process.env.JWT_REFRESH_SECRET.length < 16 ||
      process.env.JWT_REFRESH_SECRET.includes('super_secret_familytree')
    ) {
      missing.push('JWT_REFRESH_SECRET (strong >= 16 chars)');
    }
  }

  if (missing.length > 0 && isProd) {
    throw new Error(`Missing or insecure required production environment variables: ${missing.join(', ')}`);
  }
}

export function getAccessSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production.');
  }
  return DEV_ACCESS_FALLBACK;
}

export function getRefreshSecret() {
  if (process.env.JWT_REFRESH_SECRET) return process.env.JWT_REFRESH_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_REFRESH_SECRET must be set in production.');
  }
  return DEV_REFRESH_FALLBACK;
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}
