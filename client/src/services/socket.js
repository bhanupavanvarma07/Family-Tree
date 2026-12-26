import { io } from 'socket.io-client';
import { getAccessToken, refreshAccessToken } from './api.js';

const API_BASE_URL =
  import.meta.env?.VITE_API_URL || (import.meta.env?.PROD ? '/api' : 'http://localhost:5001/api');

const SOCKET_URL = API_BASE_URL.replace(/\/api\/?$/, '');

let socketInstance = null;
let refreshAttemptedOnError = false;

export function getChatSocket() {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect: false,
      withCredentials: true,
      transports: ['polling', 'websocket'],
      upgrade: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1200,
      reconnectionDelayMax: 10000,
      auth: (cb) => {
        cb({ token: getAccessToken() || '' });
      },
    });

    socketInstance.on('connect', () => {
      refreshAttemptedOnError = false;
    });

    socketInstance.on('connect_error', async (err) => {
      const msg = String(err?.message || '').toLowerCase();
      if ((msg.includes('expired') || msg.includes('token') || msg.includes('auth')) && !refreshAttemptedOnError) {
        refreshAttemptedOnError = true;
        const refreshed = await refreshAccessToken();
        if (refreshed?.accessToken && socketInstance) {
          socketInstance.connect();
        }
      }
    });
  }
  return socketInstance;
}

export function connectChatSocket() {
  const token = getAccessToken();
  if (!token) return null;
  const socket = getChatSocket();
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

export function disconnectChatSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
  }
}
