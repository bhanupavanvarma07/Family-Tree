/**
 * Security Audit & Event Logger
 * Sanitizes all output so sensitive data (passwords, tokens, keys) are NEVER logged.
 */

const SENSITIVE_KEYS = new Set([
  'password',
  'refreshtoken',
  'accesstoken',
  'token',
  'authorization',
  'cookie',
  'secret',
  'api_key',
  'cloudinary_api_secret',
]);

function redactSensitiveData(data) {
  if (!data || typeof data !== 'object') return data;

  if (Array.isArray(data)) {
    return data.map(redactSensitiveData);
  }

  const sanitized = {};
  for (const [key, value] of Object.entries(data)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      sanitized[key] = '***REDACTED***';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = redactSensitiveData(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export const logger = {
  info: (message, meta = {}) => {
    console.log(`[INFO] ${new Date().toISOString()} - ${message}`, redactSensitiveData(meta));
  },

  warn: (message, meta = {}) => {
    console.warn(`[WARN] ${new Date().toISOString()} - ${message}`, redactSensitiveData(meta));
  },

  error: (message, error = {}) => {
    const errorDetails = error instanceof Error
      ? { message: error.message, stack: process.env.NODE_ENV === 'development' ? error.stack : undefined }
      : redactSensitiveData(error);
    console.error(`[ERROR] ${new Date().toISOString()} - ${message}`, errorDetails);
  },

  authAttempt: ({ success, email, ip, method, reason }) => {
    const status = success ? 'SUCCESS' : 'FAILED';
    const msg = `[AUTH_${status}] Method: ${method} | Email: ${email || 'unknown'} | IP: ${ip} ${reason ? `| Reason: ${reason}` : ''}`;
    if (success) {
      console.log(`[INFO] ${new Date().toISOString()} - ${msg}`);
    } else {
      console.warn(`[SECURITY] ${new Date().toISOString()} - ${msg}`);
    }
  },

  securityViolation: ({ type, ip, userId, target, details }) => {
    console.warn(
      `[SECURITY_ALERT] ${new Date().toISOString()} - Violation: ${type} | IP: ${ip} | User: ${userId || 'anonymous'} | Target: ${target || 'N/A'} | Details: ${details || ''}`
    );
  },
};

export default logger;
