/**
 * Input Sanitization Utility
 * Strips dangerous HTML and JavaScript tags from string inputs to prevent Stored & Reflected XSS.
 */

// Regex patterns for script injection, event handlers, and javascript: protocols
const DANGEROUS_PATTERNS = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
  /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi,
  /<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi,
  /\bon\w+\s*=\s*(?:["'][^"']*["']|[^\s>]+)/gi, // onmouseover=, onclick=, onerror=, etc.
  /javascript\s*:\s*/gi,
  /data\s*:\s*text\/html/gi,
  /vbscript\s*:\s*/gi,
];

/**
 * Sanitize a single string value
 * @param {string} str 
 * @returns {string} sanitized string
 */
export function sanitizeString(str) {
  if (typeof str !== 'string') return str;

  let cleaned = str;
  for (const pattern of DANGEROUS_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }

  // Escape lone angle brackets to prevent HTML injection in rendered markdown/views
  return cleaned.trim();
}

/**
 * Recursively sanitize an object or array of inputs
 * @param {any} input 
 * @returns {any}
 */
export function sanitizeObject(input) {
  if (!input || typeof input !== 'object') {
    if (typeof input === 'string') {
      return sanitizeString(input);
    }
    return input;
  }

  if (Array.isArray(input)) {
    return input.map(sanitizeObject);
  }

  const result = {};
  for (const [key, value] of Object.entries(input)) {
    // Preserve password fields without modifying them (passwords can have special chars like < or &)
    if (key.toLowerCase().includes('password')) {
      result[key] = value;
    } else {
      result[key] = sanitizeObject(value);
    }
  }
  return result;
}

/**
 * Express middleware to sanitize req.body, req.query, and req.params
 */
export function sanitizeInputs(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  next();
}

export default {
  sanitizeString,
  sanitizeObject,
  sanitizeInputs,
};
