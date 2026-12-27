const API_BASE_URL =
  import.meta.env?.VITE_API_URL || (import.meta.env?.PROD ? '/api' : 'http://localhost:5001/api');

// Keep short-lived access token strictly in memory (never localStorage/sessionStorage)
let accessToken = null;
let refreshInFlight = null;
let sessionExpiredHandler = null;

export class ApiError extends Error {
  constructor(message, status = 500, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function setAccessToken(token) {
  accessToken = token || null;
}

export function getAccessToken() {
  return accessToken;
}

export function onSessionExpired(handler) {
  sessionExpiredHandler = typeof handler === 'function' ? handler : null;
}

/**
 * Safely parse JSON or plain text/HTML error responses (e.g. cold starts / 502 / 504 proxies)
 */
async function parseSafeResponse(response) {
  const rawText = await response.text();
  if (!rawText) return {};

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(rawText);
    } catch {
      return { message: 'Received malformed JSON response from server.' };
    }
  }

  // Fallback attempt in case content-type header was omitted
  try {
    return JSON.parse(rawText);
  } catch {
    const isHtml = /^\s*</.test(rawText);
    return {
      message: isHtml
        ? response.status === 404
          ? 'Requested endpoint not found (404). Make sure the backend API is deployed and up to date.'
          : `Server returned HTTP ${response.status}. Please wait a moment and try again.`
        : rawText.slice(0, 200),
    };
  }
}

/**
 * Single-flight refresh token exchange.
 * Simultaneous 401 failures await the exact same POST /auth/refresh request,
 * preventing refresh-token rotation collisions.
 */
export async function refreshAccessToken() {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'include',
      });

      const data = await parseSafeResponse(res);
      if (!res.ok || !data?.accessToken) {
        setAccessToken(null);
        return null;
      }

      setAccessToken(data.accessToken);
      return data;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

function shouldSkipAutoRefresh(endpoint) {
  return (
    endpoint.includes('/auth/login') ||
    endpoint.includes('/auth/register') ||
    endpoint.includes('/auth/google') ||
    endpoint.includes('/auth/refresh') ||
    endpoint.includes('/auth/logout') ||
    endpoint.includes('/auth/forgot-password') ||
    endpoint.includes('/auth/reset-password')
  );
}

async function apiRequest(endpoint, options = {}, hasRetried = false) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    'X-Requested-With': 'XMLHttpRequest',
    ...(!isFormData && { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include', // Include HTTP-only refresh cookies
    });
  } catch {
    throw new ApiError('Unable to reach server. Please check your internet connection.', 0);
  }

  // Single-flight auto token-refresh on 401 (at most 1 retry)
  if (response.status === 401 && !hasRetried && !shouldSkipAutoRefresh(endpoint)) {
    const refreshResult = await refreshAccessToken();
    if (refreshResult?.accessToken) {
      return apiRequest(
        endpoint,
        {
          ...options,
          headers: {
            ...(options.headers || {}),
            Authorization: `Bearer ${refreshResult.accessToken}`,
          },
        },
        true
      );
    }

    // Refresh failed permanently — notify AuthContext to clear user state cleanly
    setAccessToken(null);
    if (sessionExpiredHandler) {
      sessionExpiredHandler();
    }
    throw new ApiError('Your session has expired. Please sign in again.', 401);
  }

  const data = await parseSafeResponse(response);
  if (!response.ok) {
    throw new ApiError(data?.message || `API request failed (${response.status})`, response.status, data);
  }
  return data;
}

// -------------------------------------------------------------
// AUTH APIS
// -------------------------------------------------------------
export const authAPI = {
  register: (body) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  googleAuth: (credential) =>
    apiRequest('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  refreshSession: () => refreshAccessToken(),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  getMe: () => apiRequest('/auth/me'),
  forgotPassword: (email) =>
    apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token, password) =>
    apiRequest(`/auth/reset-password/${encodeURIComponent(token)}`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
};

// -------------------------------------------------------------
// FAMILY APIS
// -------------------------------------------------------------
export const familyAPI = {
  createFamily: (body) => apiRequest('/families', { method: 'POST', body: JSON.stringify(body) }),
  joinFamily: (familyCode) =>
    apiRequest('/families/join', { method: 'POST', body: JSON.stringify({ familyCode }) }),
  getMyFamilies: () => apiRequest('/families'),
  getFamilyById: (id) => apiRequest(`/families/${encodeURIComponent(id)}`),
  updateFamily: (id, body) =>
    apiRequest(`/families/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteFamily: (id) => apiRequest(`/families/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getCompleteTree: (id, includeArchived = false) =>
    apiRequest(`/families/${encodeURIComponent(id)}/tree?includeArchived=${includeArchived}`),
  updateLayout: (id, body) =>
    apiRequest(`/families/${encodeURIComponent(id)}/layout`, { method: 'PUT', body: JSON.stringify(body) }),
  importTree: (id, body) =>
    apiRequest(`/families/${encodeURIComponent(id)}/import`, { method: 'POST', body: JSON.stringify(body) }),
  getMemberships: (id) => apiRequest(`/families/${encodeURIComponent(id)}/memberships`),
  updateMembershipRole: (id, membershipId, role) =>
    apiRequest(`/families/${encodeURIComponent(id)}/memberships/${encodeURIComponent(membershipId)}`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),
  removeMembership: (id, membershipId) =>
    apiRequest(`/families/${encodeURIComponent(id)}/memberships/${encodeURIComponent(membershipId)}`, {
      method: 'DELETE',
    }),
};

// -------------------------------------------------------------
// MEMBER APIS
// -------------------------------------------------------------
export const memberAPI = {
  addMember: (body) => apiRequest('/members', { method: 'POST', body: JSON.stringify(body) }),
  updateMember: (id, body) => apiRequest(`/members/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
  softDelete: (id) => apiRequest(`/members/${encodeURIComponent(id)}/archive`, { method: 'POST' }),
  restore: (id) => apiRequest(`/members/${encodeURIComponent(id)}/restore`, { method: 'POST' }),
  permanentDelete: (id) => apiRequest(`/members/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  claimProfile: (id) => apiRequest(`/members/${encodeURIComponent(id)}/claim`, { method: 'POST' }),
};

// -------------------------------------------------------------
// UNION & RELATIONSHIP APIS
// -------------------------------------------------------------
export const unionAPI = {
  createUnion: (body) => apiRequest('/unions', { method: 'POST', body: JSON.stringify(body) }),
  updateUnion: (id, body) => apiRequest(`/unions/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteUnion: (id, keepParentId = null) => {
    const qs = keepParentId ? `?keepParentId=${encodeURIComponent(keepParentId)}` : '';
    return apiRequest(`/unions/${encodeURIComponent(id)}${qs}`, { method: 'DELETE' });
  },
};

export const invitationAPI = {
  sendInvitation: (body) => apiRequest('/invitations', { method: 'POST', body: JSON.stringify(body) }),
  getFamilyInvitations: (familyId) =>
    apiRequest(`/invitations?familyId=${encodeURIComponent(familyId)}`),
  verifyInvitation: (token) => apiRequest(`/invitations/verify/${encodeURIComponent(token)}`),
  acceptInvitation: (token) =>
    apiRequest(`/invitations/accept/${encodeURIComponent(token)}`, { method: 'POST' }),
  revokeInvitation: (id) => apiRequest(`/invitations/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const relationshipAPI = {
  addRelationship: (body) => apiRequest('/relationships', { method: 'POST', body: JSON.stringify(body) }),
  deleteRelationship: (id) => apiRequest(`/relationships/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

// -------------------------------------------------------------
// ACTIVITY LOGS API
// -------------------------------------------------------------
export const activityAPI = {
  getActivityLogs: (familyId, page = 1, limit = 50) =>
    apiRequest(`/activities?familyId=${encodeURIComponent(familyId)}&page=${page}&limit=${limit}`),
};

// -------------------------------------------------------------
// VIEWER EDIT SUGGESTIONS API
// -------------------------------------------------------------
export const suggestionAPI = {
  getSuggestions: (familyId) => apiRequest(`/suggestions?familyId=${encodeURIComponent(familyId)}`),
  createSuggestion: (body) =>
    apiRequest('/suggestions', { method: 'POST', body: JSON.stringify(body) }),
  approveSuggestion: (id) =>
    apiRequest(`/suggestions/${encodeURIComponent(id)}/approve`, { method: 'POST' }),
  rejectSuggestion: (id) =>
    apiRequest(`/suggestions/${encodeURIComponent(id)}/reject`, { method: 'POST' }),
};

// -------------------------------------------------------------
// CLOUDINARY UPLOAD API
// -------------------------------------------------------------
export const uploadAPI = {
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return apiRequest('/upload', {
      method: 'POST',
      body: formData,
    });
  },
  uploadChatMedia: (fileOrBlob, filename = 'attachment.webp') => {
    const formData = new FormData();
    formData.append('media', fileOrBlob, filename);
    return apiRequest('/upload/chat-media', {
      method: 'POST',
      body: formData,
    });
  },
};

// -------------------------------------------------------------
// REAL-TIME FAMILY CHAT & DM API
// -------------------------------------------------------------
export const chatAPI = {
  getConversations: (familyId) =>
    apiRequest(
      familyId
        ? `/chat/conversations?familyId=${encodeURIComponent(familyId)}`
        : '/chat/conversations'
    ),
  openOrCreateDM: (targetUserId, familyId = null) =>
    apiRequest('/chat/dm', {
      method: 'POST',
      body: JSON.stringify({ targetUserId, familyId }),
    }),
  getMessages: (conversationId, { before = null, limit = 45 } = {}) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (before) params.set('before', before);
    return apiRequest(`/chat/conversations/${encodeURIComponent(conversationId)}/messages?${params.toString()}`);
  },
  sendMessage: (conversationId, payload) =>
    apiRequest(`/chat/conversations/${encodeURIComponent(conversationId)}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  markRead: (conversationId) =>
    apiRequest(`/chat/conversations/${encodeURIComponent(conversationId)}/read`, {
      method: 'POST',
    }),
  editMessage: (messageId, text) =>
    apiRequest(`/chat/messages/${encodeURIComponent(messageId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ text }),
    }),
  deleteMessage: (messageId, scope = 'me') =>
    apiRequest(`/chat/messages/${encodeURIComponent(messageId)}?scope=${encodeURIComponent(scope)}`, {
      method: 'DELETE',
    }),
  reactToMessage: (messageId, emoji) =>
    apiRequest(`/chat/messages/${encodeURIComponent(messageId)}/react`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    }),
  togglePinMessage: (conversationId, messageId = null) =>
    apiRequest(`/chat/conversations/${encodeURIComponent(conversationId)}/pin`, {
      method: 'POST',
      body: JSON.stringify({ messageId }),
    }),
  toggleStarMessage: (messageId) =>
    apiRequest(`/chat/messages/${encodeURIComponent(messageId)}/star`, {
      method: 'POST',
    }),
  forwardMessage: (messageId, targetConversationId) =>
    apiRequest(`/chat/messages/${encodeURIComponent(messageId)}/forward`, {
      method: 'POST',
      body: JSON.stringify({ targetConversationId }),
    }),
  toggleMuteConversation: (conversationId) =>
    apiRequest(`/chat/conversations/${encodeURIComponent(conversationId)}/mute`, {
      method: 'POST',
    }),
  updateConversationSettings: (conversationId, settings) =>
    apiRequest(`/chat/conversations/${encodeURIComponent(conversationId)}/settings`, {
      method: 'POST',
      body: JSON.stringify(settings),
    }),
  votePoll: (messageId, optionId) =>
    apiRequest(`/chat/messages/${encodeURIComponent(messageId)}/vote`, {
      method: 'POST',
      body: JSON.stringify({ optionId }),
    }),
  getMedia: (conversationId) =>
    apiRequest(`/chat/conversations/${encodeURIComponent(conversationId)}/media`),
  getIceServers: () => apiRequest('/chat/ice-servers'),
};

// -------------------------------------------------------------
// BACKGROUND WEB PUSH API (VAPID)
// -------------------------------------------------------------
export const pushAPI = {
  getVapidPublicKey: () => apiRequest('/push/vapid-public-key'),
  subscribe: (subscription) =>
    apiRequest('/push/subscribe', {
      method: 'POST',
      body: JSON.stringify(subscription),
    }),
  unsubscribe: (endpoint = null) =>
    apiRequest('/push/unsubscribe', {
      method: 'POST',
      body: JSON.stringify({ endpoint }),
    }),
  sendTest: () =>
    apiRequest('/push/test', {
      method: 'POST',
    }),
};

// -------------------------------------------------------------
// FEEDBACK & TESTIMONIALS API
// -------------------------------------------------------------
export const feedbackAPI = {
  submitFeedback: (body) =>
    apiRequest('/feedback', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getPublicTestimonials: () => apiRequest('/feedback/public'),
};
