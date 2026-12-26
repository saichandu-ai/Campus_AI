const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export const AUTH_TOKEN_KEY = 'campusai_auth_token_v1';

export function getStoredToken() {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    else window.localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function authRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error('Cannot reach CampusAI backend (port 8000).');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = data?.detail || data?.message || `Request failed (${res.status})`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  return data;
}

export const registerStudent = (payload) =>
  authRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });

export const loginStudent = (payload) =>
  authRequest('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) });

export const fetchMe = () => authRequest('/api/auth/me');
export const fetchStudents = () => authRequest('/api/auth/users');

export const fetchRooms = () => authRequest('/api/collab/rooms');
export const createRoom = (payload) =>
  authRequest('/api/collab/rooms', { method: 'POST', body: JSON.stringify(payload) });
export const joinRoom = (roomId) =>
  authRequest(`/api/collab/rooms/${roomId}/join`, { method: 'POST' });
export const leaveRoom = (roomId) =>
  authRequest(`/api/collab/rooms/${roomId}/leave`, { method: 'POST' });
export const inviteToRoom = (roomId, userId) =>
  authRequest(`/api/collab/rooms/${roomId}/invite`, {
    method: 'POST',
    body: JSON.stringify({ user_id: userId }),
  });
export const fetchRequests = () => authRequest('/api/collab/requests');
export const respondToRequest = (reqId, action) =>
  authRequest(`/api/collab/requests/${reqId}/respond`, {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
export const removeRoomMember = (roomId, memberId) =>
  authRequest(`/api/collab/rooms/${roomId}/members/${memberId}`, { method: 'DELETE' });

export const fetchRoomMessages = (roomId) => authRequest(`/api/collab/rooms/${roomId}/messages`);
export const sendRoomMessage = (roomId, content) =>
  authRequest(`/api/collab/rooms/${roomId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });

export const fetchUnreadDm = () => authRequest('/api/collab/dm/unread');
export const fetchDmHistory = (peerId) => authRequest(`/api/collab/dm/${peerId}`);
export const sendDmMessage = (peerId, content) =>
  authRequest(`/api/collab/dm/${peerId}`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });

export const fetchSharedItems = (roomId) => authRequest(`/api/collab/rooms/${roomId}/shared`);
export const createSharedItem = (roomId, payload) =>
  authRequest(`/api/collab/rooms/${roomId}/shared`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
export const updateSharedItem = (itemId, payload) =>
  authRequest(`/api/collab/shared/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

export const fetchGroups = () => authRequest('/api/collab/groups');
export const createGroup = (payload) =>
  authRequest('/api/collab/groups', { method: 'POST', body: JSON.stringify(payload) });
export const joinGroup = (groupId) =>
  authRequest(`/api/collab/groups/${groupId}/join`, { method: 'POST' });
export const leaveGroup = (groupId) =>
  authRequest(`/api/collab/groups/${groupId}/leave`, { method: 'POST' });
export const fetchGroupPosts = (groupId) => authRequest(`/api/collab/groups/${groupId}/posts`);
export const createGroupPost = (groupId, payload) =>
  authRequest(`/api/collab/groups/${groupId}/posts`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
export const deleteGroupPost = (postId) =>
  authRequest(`/api/collab/posts/${postId}`, { method: 'DELETE' });
export const reportContent = (payload) =>
  authRequest('/api/collab/reports', { method: 'POST', body: JSON.stringify(payload) });

export const fetchResources = () => authRequest('/api/collab/resources');
export const publishResource = (payload) =>
  authRequest('/api/collab/resources', { method: 'POST', body: JSON.stringify(payload) });
export const reactResource = (resourceId, reaction) =>
  authRequest(`/api/collab/resources/${resourceId}/react`, {
    method: 'POST',
    body: JSON.stringify({ reaction }),
  });
export const deleteResource = (resourceId) =>
  authRequest(`/api/collab/resources/${resourceId}`, { method: 'DELETE' });

export const fetchCollabNotifications = () => authRequest('/api/collab/notifications');
export const markCollabNotifRead = (id) =>
  authRequest(`/api/collab/notifications/${id}/read`, { method: 'POST' });
export const markAllCollabNotifsRead = () =>
  authRequest('/api/collab/notifications/read-all', { method: 'POST' });

export function getWebSocketUrl(token) {
  if (API_BASE) {
    const wsBase = API_BASE.replace(/^http/, 'ws');
    return `${wsBase}/api/ws?token=${encodeURIComponent(token)}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/api/ws?token=${encodeURIComponent(token)}`;
}
