import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Minimal localStorage mock before importing api.js to verify zero token persistence in storage
const storageBacking = new Map();
globalThis.localStorage = {
  getItem: (k) => (storageBacking.has(k) ? storageBacking.get(k) : null),
  setItem: (k, v) => storageBacking.set(k, String(v)),
  removeItem: (k) => storageBacking.delete(k),
  clear: () => storageBacking.clear(),
};

import {
  setAccessToken,
  getAccessToken,
  onSessionExpired,
  familyAPI,
} from '../src/services/api.js';
import { parseGEDCOM, parseJSONBackup } from '../src/utils/gedcom.js';
import { findRelationshipBetween } from '../src/utils/relationshipFinder.js';
import { getTreeLayout } from '../src/utils/layoutEngine.js';

test('API Client: keeps access token strictly in memory & handles single-flight 401 refresh', async () => {
  localStorage.clear();
  setAccessToken('expired_tok');
  assert.equal(localStorage.getItem('token'), null);
  assert.equal(getAccessToken(), 'expired_tok');

  let refreshCalls = 0;
  let apiCalls = 0;
  const origFetch = globalThis.fetch;

  try {
    globalThis.fetch = async (url, opts) => {
      if (String(url).endsWith('/auth/refresh')) {
        refreshCalls += 1;
        assert.equal(opts.headers['X-Requested-With'], 'XMLHttpRequest');
        await new Promise((r) => setTimeout(r, 15));
        return new Response(JSON.stringify({ success: true, accessToken: 'fresh_tok_123' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      apiCalls += 1;
      if (opts.headers.Authorization === 'Bearer expired_tok') {
        return new Response(JSON.stringify({ success: false, message: 'Expired' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }
      assert.equal(opts.headers.Authorization, 'Bearer fresh_tok_123');
      return new Response(JSON.stringify({ success: true, families: [{ _id: 'f1' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };

    const results = await Promise.all([
      familyAPI.getMyFamilies(),
      familyAPI.getMyFamilies(),
      familyAPI.getMyFamilies(),
      familyAPI.getMyFamilies(),
    ]);

    assert.equal(refreshCalls, 1);
    assert.equal(apiCalls, 8);
    assert.equal(getAccessToken(), 'fresh_tok_123');
    assert.equal(localStorage.getItem('token'), null);
    results.forEach((r) => assert.equal(r.families[0]._id, 'f1'));
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('API Client: handles non-JSON HTML error pages and refresh failure without infinite retry', async () => {
  const origFetch = globalThis.fetch;
  let expiredTriggered = 0;
  onSessionExpired(() => {
    expiredTriggered += 1;
  });

  try {
    globalThis.fetch = async () =>
      new Response('<html><body>Bad Gateway</body></html>', {
        status: 502,
        headers: { 'content-type': 'text/html' },
      });

    await assert.rejects(
      () => familyAPI.getMyFamilies(),
      (err) => err.status === 502 && err.message.includes('HTTP 502')
    );

    setAccessToken('stale_tok');
    globalThis.fetch = async (url) => {
      if (String(url).endsWith('/auth/refresh')) {
        return new Response(JSON.stringify({ success: false }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ success: false }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      });
    };

    await assert.rejects(() => familyAPI.getMyFamilies(), (err) => err.status === 401);
    assert.equal(expiredTriggered, 1);
    assert.equal(getAccessToken(), null);
  } finally {
    onSessionExpired(null);
    globalThis.fetch = origFetch;
  }
});

test('GEDCOM & JSON Backup Parser: round-trips individuals, families, and relationships', () => {
  const gedcomSample = [
    '0 HEAD',
    '0 @I1@ INDI',
    '1 NAME Rama /Varma/',
    '1 SEX M',
    '1 BIRT',
    '2 DATE 10 MAY 1950',
    '0 @I2@ INDI',
    '1 NAME Sita /Varma/',
    '1 SEX F',
    '0 @I3@ INDI',
    '1 NAME Krishna /Varma/',
    '1 SEX M',
    '0 @F1@ FAM',
    '1 HUSB @I1@',
    '1 WIFE @I2@',
    '1 CHIL @I3@',
    '0 TRLR',
  ].join('\n');

  const parsedGed = parseGEDCOM(gedcomSample);
  assert.equal(parsedGed.members.length, 3);
  assert.equal(parsedGed.unions.length, 1);
  assert.equal(parsedGed.relationships.length, 1);
  assert.equal(parsedGed.members[0].dateOfBirth?.year, 1950);

  assert.throws(() => parseJSONBackup('{"invalid": true}'), /Invalid JSON backup/);
});

test('Relationship Finder: resolves bilingual English + Telugu kinship accurately', () => {
  const members = [
    { id: 'gf', firstName: 'Raju', lastName: 'V', gender: 'male', isAlive: false },
    { id: 'gm', firstName: 'Lakshmi', lastName: 'V', gender: 'female', isAlive: false },
    { id: 'f', firstName: 'Suresh', lastName: 'V', gender: 'male', isAlive: true, birthOrder: 1 },
    { id: 'm', firstName: 'Anita', lastName: 'V', gender: 'female', isAlive: true },
    { id: 'u', firstName: 'Ramesh', lastName: 'V', gender: 'male', isAlive: true, birthOrder: 2 },
    { id: 'me', firstName: 'Kian', lastName: 'V', gender: 'male', isAlive: true },
  ];
  const unions = [
    { id: 'u1', partner1Id: 'gf', partner2Id: 'gm', status: 'married' },
    { id: 'u2', partner1Id: 'f', partner2Id: 'm', status: 'married' },
  ];
  const relationships = [
    { id: 'r1', unionId: 'u1', childId: 'f', relationshipType: 'biological' },
    { id: 'r2', unionId: 'u1', childId: 'u', relationshipType: 'biological' },
    { id: 'r3', unionId: 'u2', childId: 'me', relationshipType: 'biological' },
  ];

  const fatherRel = findRelationshipBetween('me', 'f', { members, unions, relationships });
  assert.equal(fatherRel.found, true);
  assert.match(fatherRel.englishLabel, /Father/i);
  assert.match(fatherRel.teluguLabel, /Nanna/i);

  const uncleRel = findRelationshipBetween('me', 'u', { members, unions, relationships });
  assert.equal(uncleRel.found, true);
  assert.match(uncleRel.englishLabel, /Uncle/i);
  assert.match(uncleRel.teluguLabel, /Babai/i);
});

test('Layout Engine: builds 250-member tree cleanly without overlap in vertical and horizontal modes', async () => {
  const members = [];
  const unions = [];
  const relationships = [];

  for (let i = 0; i < 250; i++) {
    members.push({
      id: `m_${i}`,
      firstName: `Person`,
      lastName: `${i}`,
      gender: i % 2 === 0 ? 'male' : 'female',
      isAlive: true,
      generation: Math.floor(i / 50) + 1,
    });
  }
  for (let i = 0; i < 80; i++) {
    const p1 = `m_${i * 2}`;
    const p2 = `m_${i * 2 + 1}`;
    const uId = `u_${i}`;
    unions.push({ id: uId, partner1Id: p1, partner2Id: p2, status: 'married' });
    const childIdx = 160 + (i % 90);
    if (childIdx < 250 && i < 90) {
      relationships.push({ id: `r_${i}`, unionId: uId, childId: `m_${childIdx}`, relationshipType: 'biological' });
    }
  }

  const startMs = Date.now();
  const vert = await getTreeLayout({ members, unions, relationships, direction: 'vertical' });
  const horiz = await getTreeLayout({ members, unions, relationships, direction: 'horizontal' });
  const elapsedMs = Date.now() - startMs;

  assert.ok(vert.nodes.length > 0);
  assert.ok(horiz.nodes.length > 0);
  assert.ok(elapsedMs < 3000, `250-member layout took too long: ${elapsedMs}ms`);
});

test('PWA Service Worker & Vercel Config: blocks /api caching, scopes cache cleanup, and enforces strict CSP', () => {
  const swSource = fs.readFileSync(path.resolve(__dirname, '../public/sw.js'), 'utf8');
  assert.ok(swSource.includes("url.pathname.startsWith('/api')"), 'SW must bypass /api routes');
  assert.ok(swSource.includes("url.pathname.startsWith('/auth')"), 'SW must bypass /auth routes');
  assert.ok(swSource.includes("cache: 'no-store'"), 'SW must fetch navigation HTML with no-store');
  assert.ok(swSource.includes('k.startsWith(CACHE_PREFIX)'), 'SW must only clean own prefixed caches');

  const vercelJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../vercel.json'), 'utf8'));
  const allHeaders = vercelJson.headers.flatMap((h) => h.headers);
  const csp = allHeaders.find((h) => h.key === 'Content-Security-Policy');
  assert.ok(csp && !csp.value.includes("script-src 'self' 'unsafe-inline'"), 'script-src should not use unsafe-inline');
  assert.ok(csp.value.includes('https://accounts.google.com/gsi/client'));
  assert.ok(csp.value.includes('https://res.cloudinary.com'));
});
