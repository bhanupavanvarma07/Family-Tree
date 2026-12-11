const API_BASE_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5001/api');

let accessToken = null;

export function setAccessToken(token) {
  accessToken = token;
  if (token) {
    try {
      localStorage.setItem('token', token);
    } catch (e) {}
  } else {
    try {
      localStorage.removeItem('token');
    } catch (e) {}
  }
}

export function getAccessToken() {
  if (!accessToken) {
    try {
      accessToken = localStorage.getItem('token');
    } catch (e) {}
  }
  return accessToken;
}

async function apiRequest(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include', // Include HTTP-only refresh cookies
  });

  // Attempt auto token-refresh on 401
  if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) {
    try {
      const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        setAccessToken(refreshData.accessToken);
        headers['Authorization'] = `Bearer ${refreshData.accessToken}`;
        // Retry initial request
        const retryRes = await fetch(`${API_BASE_URL}${endpoint}`, {
          ...options,
          headers,
          credentials: 'include',
        });
        return retryRes.json();
      }
    } catch (e) {
      // Refresh failed, proceed to handle error
    }
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'API Request failed');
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
  getFamilyById: (id) => apiRequest(`/families/${id}`),
  deleteFamily: (id) => apiRequest(`/families/${id}`, { method: 'DELETE' }),
  getCompleteTree: (id, includeArchived = false) =>
    apiRequest(`/families/${id}/tree?includeArchived=${includeArchived}`),
  updateLayout: (id, body) =>
    apiRequest(`/families/${id}/layout`, { method: 'PUT', body: JSON.stringify(body) }),
  importTree: (id, body) =>
    apiRequest(`/families/${id}/import`, { method: 'POST', body: JSON.stringify(body) }),
  getMemberships: (id) => apiRequest(`/families/${id}/memberships`),
  updateMembershipRole: (id, membershipId, role) =>
    apiRequest(`/families/${id}/memberships/${membershipId}`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),
  removeMembership: (id, membershipId) =>
    apiRequest(`/families/${id}/memberships/${membershipId}`, { method: 'DELETE' }),
};

// -------------------------------------------------------------
// MEMBER APIS
// -------------------------------------------------------------
export const memberAPI = {
  addMember: (body) => apiRequest('/members', { method: 'POST', body: JSON.stringify(body) }),
  updateMember: (id, body) => apiRequest(`/members/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  softDelete: (id) => apiRequest(`/members/${id}/archive`, { method: 'POST' }),
  restore: (id) => apiRequest(`/members/${id}/restore`, { method: 'POST' }),
  permanentDelete: (id) => apiRequest(`/members/${id}`, { method: 'DELETE' }),
  claimProfile: (id) => apiRequest(`/members/${id}/claim`, { method: 'POST' }),
};

// -------------------------------------------------------------
// UNION & RELATIONSHIP APIS
// -------------------------------------------------------------
export const unionAPI = {
  createUnion: (body) => apiRequest('/unions', { method: 'POST', body: JSON.stringify(body) }),
  updateUnion: (id, body) => apiRequest(`/unions/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteUnion: (id, keepParentId = null) => {
    const qs = keepParentId ? `?keepParentId=${encodeURIComponent(keepParentId)}` : '';
    return apiRequest(`/unions/${id}${qs}`, { method: 'DELETE' });
  },
};

export const invitationAPI = {
  sendInvitation: (body) => apiRequest('/invitations', { method: 'POST', body: JSON.stringify(body) }),
  getFamilyInvitations: (familyId) => apiRequest(`/invitations?familyId=${familyId}`),
  verifyInvitation: (token) => apiRequest(`/invitations/verify/${token}`),
  acceptInvitation: (token) => apiRequest(`/invitations/accept/${token}`, { method: 'POST' }),
  revokeInvitation: (id) => apiRequest(`/invitations/${id}`, { method: 'DELETE' }),
};

export const relationshipAPI = {
  addRelationship: (body) => apiRequest('/relationships', { method: 'POST', body: JSON.stringify(body) }),
  deleteRelationship: (id) => apiRequest(`/relationships/${id}`, { method: 'DELETE' }),
};

// -------------------------------------------------------------
// ACTIVITY LOGS API
// -------------------------------------------------------------
export const activityAPI = {
  getActivityLogs: (familyId) => apiRequest(`/activities?familyId=${familyId}`),
};

// -------------------------------------------------------------
// VIEWER EDIT SUGGESTIONS API
// -------------------------------------------------------------
export const suggestionAPI = {
  getSuggestions: (familyId) => apiRequest(`/suggestions?familyId=${familyId}`),
  createSuggestion: (body) =>
    apiRequest('/suggestions', { method: 'POST', body: JSON.stringify(body) }),
  approveSuggestion: (id) =>
    apiRequest(`/suggestions/${id}/approve`, { method: 'POST' }),
  rejectSuggestion: (id) =>
    apiRequest(`/suggestions/${id}/reject`, { method: 'POST' }),
};

// -------------------------------------------------------------
// CLOUDINARY UPLOAD API
// -------------------------------------------------------------
export const uploadAPI = {
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);

    let token = getAccessToken();
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let response = await fetch(`${API_BASE_URL}/upload`, {
      method: 'POST',
      headers,
      body: formData,
      credentials: 'include',
    });

    // Auto token refresh on 401
    if (response.status === 401) {
      try {
        const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });
        if (refreshRes.ok) {
          const refreshData = await refreshRes.json();
          setAccessToken(refreshData.accessToken);
          headers['Authorization'] = `Bearer ${refreshData.accessToken}`;

          response = await fetch(`${API_BASE_URL}/upload`, {
            method: 'POST',
            headers,
            body: formData,
            credentials: 'include',
          });
        }
      } catch (e) {
        // Refresh failed, proceed to handle error
      }
    }

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Image upload failed');
    }
    return data;
  },
};
