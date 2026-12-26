import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientRoot = path.resolve(__dirname, '..');

test('Chat & Web Push Config: sw.js handles push notifications without caching /api or /socket.io, vercel.json allows wss & mic', () => {
  const swText = fs.readFileSync(path.join(clientRoot, 'public/sw.js'), 'utf8');
  assert.ok(swText.includes("self.addEventListener('push'"), 'sw.js must listen for Web Push events');
  assert.ok(swText.includes('OPEN_CHAT_CONVERSATION'), 'sw.js must deep-link clicked chat notifications');
  assert.ok(swText.includes("url.pathname.startsWith('/socket.io')"), 'sw.js must never intercept socket.io');
  assert.ok(swText.includes("url.pathname.startsWith('/api')"), 'sw.js must never cache private API calls');

  const vercelText = fs.readFileSync(path.join(clientRoot, 'vercel.json'), 'utf8');
  const vercelJson = JSON.parse(vercelText);
  const catchAllHeaders = vercelJson.headers.find((h) => h.source === '/(.*)')?.headers || [];
  const csp = catchAllHeaders.find((h) => h.key === 'Content-Security-Policy')?.value || '';
  const perms = catchAllHeaders.find((h) => h.key === 'Permissions-Policy')?.value || '';

  assert.ok(csp.includes('wss://*.onrender.com'), 'CSP must allow WebSocket transport to Render');
  assert.ok(csp.includes('wss://*.up.railway.app'), 'CSP must allow WebSocket transport to Railway');
  assert.ok(csp.includes('https://res.cloudinary.com'), 'CSP must allow Cloudinary media playback/display');
  assert.ok(perms.includes('microphone=(self)'), 'Permissions-Policy must allow first-party microphone for voice notes');
  assert.ok(perms.includes('camera=(self)'), 'Permissions-Policy must allow first-party camera for video calls');
});

test('API & Socket Services: export chatAPI and pushAPI methods cleanly', async () => {
  const { chatAPI, pushAPI, uploadAPI } = await import('../src/services/api.js');
  assert.equal(typeof chatAPI.getConversations, 'function');
  assert.equal(typeof chatAPI.openOrCreateDM, 'function');
  assert.equal(typeof chatAPI.sendMessage, 'function');
  assert.equal(typeof chatAPI.reactToMessage, 'function');
  assert.equal(typeof chatAPI.toggleStarMessage, 'function');
  assert.equal(typeof chatAPI.forwardMessage, 'function');
  assert.equal(typeof chatAPI.toggleMuteConversation, 'function');
  assert.equal(typeof chatAPI.updateConversationSettings, 'function');
  assert.equal(typeof chatAPI.votePoll, 'function');
  assert.equal(typeof chatAPI.getMedia, 'function');
  assert.equal(typeof chatAPI.getIceServers, 'function');
  assert.equal(typeof chatAPI.deleteMessage, 'function');
  assert.equal(typeof pushAPI.getVapidPublicKey, 'function');
  assert.equal(typeof pushAPI.subscribe, 'function');
  assert.equal(typeof uploadAPI.uploadChatMedia, 'function');
});
