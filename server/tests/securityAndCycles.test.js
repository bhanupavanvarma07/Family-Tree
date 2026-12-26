import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { hasAncestryCycleInGraph } from '../validators/cycleValidator.js';
import {
  validateRuntimeConfig,
  getAccessSecret,
  getRefreshSecret,
  hashToken,
} from '../config/authConfig.js';
import { isValidImageMagicBytes, isValidAudioMagicBytes } from '../routes/uploadRoutes.js';
import { isDestructiveSeedBlocked } from '../utils/seedData.js';
import { sanitizeObject } from '../utils/sanitizer.js';
import { app } from '../server.js';

test('Cycle Validator: blocks self-parenting and multi-generation union loops while allowing remarriage branches', () => {
  const unions = [
    { _id: 'u1', partner1Id: 'g1_m', partner2Id: 'g1_f' },
    { _id: 'u2', partner1Id: 'g2_m', partner2Id: 'g2_f' },
  ];
  const relationships = [
    { childId: 'g2_m', unionId: 'u1' },
    { childId: 'g3_child', unionId: 'u2' },
    { childId: 'single_child', singleParentId: 'g2_f' },
  ];

  // 1. Self parenting blocked
  const selfRes = hasAncestryCycleInGraph({
    relationships,
    unions,
    proposedParentId: 'g3_child',
    proposedChildId: 'g3_child',
  });
  assert.equal(selfRes.isValid, false);

  // 2. Descendant cannot become parent of grandparent through union
  const loopRes = hasAncestryCycleInGraph({
    relationships,
    unions,
    proposedParentId: 'g3_child',
    proposedChildId: 'g1_m',
  });
  assert.equal(loopRes.isValid, false);

  // 3. Single-parent descendant cannot become parent of ancestor
  const singleLoopRes = hasAncestryCycleInGraph({
    relationships,
    unions,
    proposedParentId: 'single_child',
    proposedChildId: 'g2_f',
  });
  assert.equal(singleLoopRes.isValid, false);

  // 4. Valid descendant edge allowed (g3_child -> new_g4_child)
  const validRes = hasAncestryCycleInGraph({
    relationships,
    unions,
    proposedParentId: 'g3_child',
    proposedChildId: 'new_g4_child',
  });
  assert.equal(validRes.isValid, true);
});

test('AuthConfig & SeedGuard: enforces strict secrets and blocks destructive seed in production/Atlas', () => {
  const prevEnv = process.env.NODE_ENV;
  const prevJwt = process.env.JWT_SECRET;
  const prevRef = process.env.JWT_REFRESH_SECRET;
  const prevMongo = process.env.MONGO_URI;

  try {
    process.env.NODE_ENV = 'production';
    process.env.MONGO_URI = 'mongodb://localhost:27017/test_only';
    process.env.JWT_SECRET = 'super_secret_familytree_weak';
    process.env.JWT_REFRESH_SECRET = 'short';

    assert.throws(() => validateRuntimeConfig(), /Missing or insecure required production environment variables/);

    process.env.JWT_SECRET = 'a_very_strong_random_production_secret_12345';
    process.env.JWT_REFRESH_SECRET = 'another_very_strong_random_secret_67890';
    assert.doesNotThrow(() => validateRuntimeConfig());
    assert.equal(getAccessSecret(), 'a_very_strong_random_production_secret_12345');
    assert.equal(getRefreshSecret(), 'another_very_strong_random_secret_67890');

    const h1 = hashToken('raw_jwt_value');
    const h2 = hashToken('raw_jwt_value');
    assert.equal(h1, h2);
    assert.notEqual(h1, 'raw_jwt_value');
    assert.equal(h1.length, 64);

    assert.equal(isDestructiveSeedBlocked({ NODE_ENV: 'production', ALLOW_DESTRUCTIVE_SEED: 'true' }), true);
    assert.equal(
      isDestructiveSeedBlocked({
        NODE_ENV: 'development',
        MONGO_URI: 'mongodb+srv://user:pass@cluster0.example.mongodb.net/',
        ALLOW_DESTRUCTIVE_SEED: 'true',
      }),
      true
    );
    assert.equal(
      isDestructiveSeedBlocked({
        NODE_ENV: 'development',
        MONGO_URI: 'mongodb://127.0.0.1:27017/familytree_local',
      }),
      true
    );
    assert.equal(
      isDestructiveSeedBlocked({
        NODE_ENV: 'development',
        MONGO_URI: 'mongodb://127.0.0.1:27017/familytree_local',
        ALLOW_DESTRUCTIVE_SEED: 'true',
      }),
      false
    );
  } finally {
    process.env.NODE_ENV = prevEnv;
    if (prevJwt === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = prevJwt;
    if (prevRef === undefined) delete process.env.JWT_REFRESH_SECRET;
    else process.env.JWT_REFRESH_SECRET = prevRef;
    if (prevMongo === undefined) delete process.env.MONGO_URI;
    else process.env.MONGO_URI = prevMongo;
  }
});

test('Upload Magic Bytes: accepts genuine JPEG/PNG/GIF/WEBP headers and rejects spoofed SVG/HTML payloads', () => {
  const jpegBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const gifBuf = Buffer.from('GIF89a000000', 'ascii');
  const webpBuf = Buffer.from('RIFF0000WEBP', 'ascii');
  const fakeSvgBuf = Buffer.from('<svg onload=alert(1)></svg>', 'utf8');

  assert.equal(isValidImageMagicBytes(jpegBuf), true);
  assert.equal(isValidImageMagicBytes(pngBuf), true);
  assert.equal(isValidImageMagicBytes(gifBuf), true);
  assert.equal(isValidImageMagicBytes(webpBuf), true);
  assert.equal(isValidImageMagicBytes(fakeSvgBuf), false);

  const webmBuf = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);
  const oggBuf = Buffer.from('OggS000000000000', 'ascii');
  const wavBuf = Buffer.from('RIFF0000WAVEfmt ', 'ascii');
  const m4aBuf = Buffer.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20]);
  assert.equal(isValidAudioMagicBytes(webmBuf), true);
  assert.equal(isValidAudioMagicBytes(oggBuf), true);
  assert.equal(isValidAudioMagicBytes(wavBuf), true);
  assert.equal(isValidAudioMagicBytes(m4aBuf), true);
  assert.equal(isValidAudioMagicBytes(fakeSvgBuf), false);
});

test('Sanitizer: strips XSS vectors while preserving password characters', () => {
  const input = {
    bio: '<script>alert("xss")</script>Hello <img src=x onerror=alert(1)>World',
    website: 'javascript:alert(1)',
    password: 'My<Strong>Pass123!',
  };
  const out = sanitizeObject(input);
  assert.equal(out.bio.includes('<script>'), false);
  assert.equal(out.bio.includes('onerror='), false);
  assert.equal(out.website.includes('javascript:'), false);
  assert.equal(out.password, 'My<Strong>Pass123!');
});

test('Express HTTP Security: CSP header, health 503 when DB disconnected in prod, unauth 401, cookie-bypass blocked, malformed JSON 400, CORS 403', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const prevEnv = process.env.NODE_ENV;

  try {
    // 1. Health endpoint + Helmet CSP header + no-store Cache-Control in test mode
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.ok((healthRes.headers.get('cache-control') || '').includes('no-store'), 'API responses must enforce Cache-Control: no-store');
    const cspHeader = healthRes.headers.get('content-security-policy');
    assert.ok(cspHeader && cspHeader.includes("default-src 'self'"), 'Expected Helmet Content-Security-Policy header');
    assert.ok(cspHeader.includes('https://accounts.google.com/gsi/client'), 'CSP should permit Google Identity script');
    assert.ok(cspHeader.includes('wss://*.onrender.com'), 'CSP should permit secure WebSocket connections to Render API');
    assert.ok(cspHeader.includes('media-src'), 'CSP should define media-src for chat voice notes');
    const healthJson = await healthRes.json();
    assert.equal(healthJson.service, 'F@milyTree API');
    assert.equal(healthJson.database, 'disconnected');

    // 2. Health returns 503 degraded in production when MongoDB is disconnected
    process.env.NODE_ENV = 'production';
    const prodHealthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(prodHealthRes.status, 503);
    const prodHealthJson = await prodHealthRes.json();
    assert.equal(prodHealthJson.status, 'degraded');
    assert.equal(prodHealthJson.database, 'disconnected');
    process.env.NODE_ENV = prevEnv;

    // 3. Unauthenticated protected endpoints reject with 401
    for (const path of [
      '/api/auth/me',
      '/api/families',
      '/api/suggestions?familyId=65f1a2b3c4d5e6f7a8b9c0d1',
      '/api/chat/conversations',
      '/api/chat/ice-servers',
      '/api/push/vapid-public-key',
    ]) {
      const r = await fetch(`${baseUrl}${path}`);
      assert.equal(r.status, 401, `Expected 401 for unauthenticated ${path}`);
    }

    // 4. Refresh cookie alone MUST NOT bypass requireAuth on resource endpoints
    const cookieBypassRes = await fetch(`${baseUrl}/api/families`, {
      headers: { Cookie: 'refreshToken=forged_or_cookie_only_token' },
    });
    assert.equal(cookieBypassRes.status, 401);

    // 5. Malformed JSON payload triggers 400 error handler
    const badJsonRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"email": "broken-json',
    });
    assert.equal(badJsonRes.status, 400);
    const badJsonBody = await badJsonRes.json();
    assert.equal(badJsonBody.success, false);

    // 6. Unauthorized CORS origin rejected with 403
    const corsRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil-attacker.example.com' },
    });
    assert.equal(corsRes.status, 403);

    // 7. Unknown /api/* endpoints return JSON 404 (never raw HTML pages)
    const notFoundApiRes = await fetch(`${baseUrl}/api/does-not-exist-check`);
    assert.equal(notFoundApiRes.status, 404);
    assert.ok((notFoundApiRes.headers.get('content-type') || '').includes('application/json'));
    const notFoundJson = await notFoundApiRes.json();
    assert.equal(notFoundJson.success, false);

    // 8. Daily milestones cron endpoint rejects missing/wrong secret
    const prevCron = process.env.CRON_SECRET;
    try {
      delete process.env.CRON_SECRET;
      const cronNoCfg = await fetch(`${baseUrl}/api/push/cron/daily-milestones`, { method: 'POST' });
      assert.equal(cronNoCfg.status, 503);

      process.env.CRON_SECRET = 'test_cron_secret_32_characters_ok';
      const cronBad = await fetch(`${baseUrl}/api/push/cron/daily-milestones`, {
        method: 'POST',
        headers: { 'x-cron-secret': 'wrong_secret' },
      });
      assert.equal(cronBad.status, 401);
    } finally {
      if (prevCron === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = prevCron;
    }
  } finally {
    process.env.NODE_ENV = prevEnv;
    await new Promise((resolve) => server.close(resolve));
  }
});
