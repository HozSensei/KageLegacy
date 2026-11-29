import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { OAuth2Client } from 'google-auth-library';
import app from '../src/app.js';
import pool, { query } from '../src/config/database.js';
import {
  analyticsHealth, analyticsIdle, analyticsPool, purgeAnalytics, recordMilestone,
} from '../src/services/acquisitionAnalytics.js';

if (process.env.NODE_ENV === 'production' || !/^kage_acq_[a-z0-9_]+_e2e$|^kage_acq_e2e$/.test(process.env.DB_NAME ?? '')) {
  throw new Error('Use a dedicated kage_acq_*_e2e database.');
}
process.env.ACQUISITION_ANALYTICS_ENABLED = 'true';
process.env.ACQUISITION_ANALYTICS_CAMPAIGNS = 'newsletter:email:launch';
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
const prefix = '/api/acquisition-analytics';
const savedUsers = [];

function request(path, body, cookies = '', extraHeaders = {}) {
  return fetch(origin + path, {
    ...(body && { method: 'POST', body: JSON.stringify(body) }),
    headers: {
      'content-type': 'application/json',
      cookie: cookies,
      ...extraHeaders,
    },
  });
}

function getCookie(res, name) {
  const cookie = res.headers.getSetCookie().find(value => value.startsWith(name));
  assert.ok(cookie, `Expected cookie ${name}`);
  return cookie.split(';')[0];
}

async function events() {
  await analyticsIdle();
  return query('SELECT event_type, outcome FROM analytics_event ORDER BY occurred_at');
}

try {
  await query('DELETE FROM analytics_consent');
  const view = {
    id: randomUUID(), type: 'public_page_view', page: '/en/',
    domain: 'google.com', utm_source: 'newsletter', utm_medium: 'email', utm_campaign: 'launch',
  };
  assert.equal((await request(prefix + '/event', view)).status, 204);
  assert.equal((await events()).length, 0);
  assert.equal((await request(prefix + '/consent', { granted: false })).status, 204);
  assert.equal((await request(prefix + '/consent', { granted: true }, '', {
    'sec-fetch-site': 'cross-site',
  })).status, 403);
  assert.equal((await request(prefix + '/consent', { granted: true }, '', {
    'user-agent': 'ExampleBot',
  })).status, 403);

  const grantResponse = await request(prefix + '/consent', { granted: true });
  assert.equal(grantResponse.status, 204);
  const grant = getCookie(grantResponse, 'kage_audience_v1');
  assert.match(grantResponse.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/i);
  assert.equal((await request(prefix + '/event', { ...view, email: 'private@example.test' }, grant)).status, 400);
  const duplicates = await Promise.all(Array.from({ length: 4 }, () => request(prefix + '/event', view, grant)));
  assert.ok(duplicates.every(res => res.status === 204));
  assert.equal((await events()).length, 1);
  const [entry] = await query('SELECT landing, language, source, utm_campaign FROM analytics_consent');
  assert.deepEqual({ ...entry }, { landing: '/en/', language: 'en', source: 'campaign', utm_campaign: 'launch' });

  const invalid = await request('/api/auth/register', { email: 'invalid' }, grant);
  assert.equal(invalid.status, 400);
  assert.equal((await events()).length, 1);
  const guest = await request('/api/auth/guest', { language: 'en' }, grant);
  assert.equal(guest.status, 201, await guest.clone().text());
  const guestId = (await guest.json()).user.id;
  await analyticsIdle();
  const [accountAttribution] = await query('SELECT account_attributed FROM analytics_consent WHERE owner_id = ?', [guestId]);
  assert.equal(accountAttribution.account_attributed, 1);
  savedUsers.push(guestId);
  const session = getCookie(guest, 'kage_session');
  const cookies = `${grant}; ${session}`;
  assert.equal((await request('/api/auth/guest', { language: 'en' }, cookies)).status, 200);
  const email = `acq-${randomUUID()}@example.test`;
  const password = 'Isolated-fixture-42-pass';
  const conversion = await request('/api/auth/convert', { email, password }, cookies);
  assert.equal(conversion.status, 200, await conversion.clone().text());
  assert.equal((await conversion.json()).user.id, guestId);
  const login = await request('/api/auth/login', { username: email, password }, cookies);
  assert.equal(login.status, 200, await login.clone().text());

  const character = await request('/api/player/create', { name: 'Test Shinobi' }, cookies);
  assert.equal(character.status, 201, await character.clone().text());
  recordMilestone(guestId, 'character_created');
  const [mission] = await query("SELECT id FROM mission_definitions WHERE `rank` = 'D' LIMIT 1");
  assert.ok(mission);
  const started = await request(`/api/missions/${mission.id}/start`, {}, cookies);
  assert.equal(started.status, 201, await started.clone().text());
  const firstRunId = (await started.json()).run.id;
  const enter = await request(`/api/missions/runs/${firstRunId}/enter`, {}, cookies);
  assert.equal(enter.status, 200, await enter.clone().text());
  const { combat } = await enter.json();
  assert.ok(combat?.id);

  recordMilestone(guestId, 'first_mission_started', { runId: 'second', mode: 'solo' });
  recordMilestone(guestId, 'first_mission_finished', { runId: 'second', outcome: 'victory' });
  const forfeited = await request(`/api/combat/${combat.id}/forfeit`, {}, cookies);
  assert.equal(forfeited.status, 200, await forfeited.clone().text());
  recordMilestone(guestId, 'first_mission_finished', { runId: firstRunId, outcome: 'defeat' });
  const tracked = await events();
  assert.deepEqual(tracked.map(row => row.event_type), [
    'public_page_view', 'guest_created', 'session_resumed', 'guest_converted',
    'character_created', 'first_mission_started', 'active_day', 'first_mission_finished',
  ]);
  assert.equal(tracked.at(-1).outcome, 'defeat');

  assert.equal((await request(prefix + '/consent', { granted: false }, session)).status, 204);
  recordMilestone(guestId, 'character_created');
  assert.equal((await events()).length, 0);
  assert.equal((await (await request(prefix + '/status', null, grant)).json()).granted, false);

  const expired = getCookie(await request(prefix + '/consent', { granted: true }), 'kage_audience_v1');
  await request(prefix + '/event', { ...view, id: randomUUID() }, expired);
  await query('UPDATE analytics_consent SET granted_at = UTC_TIMESTAMP() - INTERVAL 31 DAY');
  await purgeAnalytics();
  assert.equal((await events()).length, 0);

  const anonymous = getCookie(await request(prefix + '/consent', { granted: true }), 'kage_audience_v1');
  await request(prefix + '/event', { ...view, id: randomUUID() }, anonymous);
  const registration = await request('/api/auth/register', {
    email: `acq-${randomUUID()}@example.test`, password, language: 'en',
  }, anonymous);
  assert.equal(registration.status, 201, await registration.clone().text());
  const permanentId = (await registration.json()).user.id;
  savedUsers.push(permanentId);
  assert.ok((await events()).some(row => row.event_type === 'permanent_created'));
  await query('DELETE FROM users WHERE id = ?', [permanentId]);
  assert.equal((await events()).length, 0);

  process.env.GOOGLE_CLIENT_ID = 'analytics-isolated.apps.googleusercontent.com';
  const verifyIdToken = OAuth2Client.prototype.verifyIdToken;
  let identity;
  OAuth2Client.prototype.verifyIdToken = async () => ({
    getPayload: () => ({ ...identity, email_verified: true }),
  });
  try {
    const googleBody = { idToken: 'fixture-token-without-network-access'.repeat(2), language: 'en' };
    const googleConsent = getCookie(await request(prefix + '/consent', { granted: true }), 'kage_audience_v1');
    identity = { sub: randomUUID(), email: `acq-${randomUUID()}@example.test` };
    const newGoogle = await request('/api/auth/google', googleBody, googleConsent);
    assert.equal(newGoogle.status, 200, await newGoogle.clone().text());
    const permanent = (await newGoogle.json()).user.id;
    savedUsers.push(permanent);
    assert.equal((await request('/api/auth/google', googleBody, googleConsent)).status, 200);
    assert.deepEqual((await events()).map(row => row.event_type), ['permanent_created', 'session_resumed']);
    await query('DELETE FROM users WHERE id = ?', [permanent]);

    const guestGrant = getCookie(await request(prefix + '/consent', { granted: true }), 'kage_audience_v1');
    const googleGuest = await request('/api/auth/guest', { language: 'en' }, guestGrant);
    const googleGuestSession = getCookie(googleGuest, 'kage_session');
    const googleGuestId = (await googleGuest.json()).user.id;
    savedUsers.push(googleGuestId);
    identity = { sub: randomUUID(), email: `acq-${randomUUID()}@example.test` };
    const converted = await request('/api/auth/google', googleBody, `${guestGrant}; ${googleGuestSession}`);
    assert.equal(converted.status, 200, await converted.clone().text());
    assert.equal((await converted.json()).user.id, googleGuestId);
    assert.deepEqual((await events()).map(row => row.event_type), ['guest_created', 'guest_converted']);
    await query('DELETE FROM users WHERE id = ?', [googleGuestId]);

    const linkConsent = getCookie(await request(prefix + '/consent', { granted: true }), 'kage_audience_v1');
    const linkedEmail = `acq-${randomUUID()}@example.test`;
    const registerFirst = await request('/api/auth/register', { email: linkedEmail, password }, linkConsent);
    assert.equal(registerFirst.status, 201);
    const linkedUserId = (await registerFirst.json()).user.id;
    savedUsers.push(linkedUserId);
    identity = { sub: randomUUID(), email: linkedEmail };
    const linked = await request('/api/auth/google', googleBody, linkConsent);
    assert.equal(linked.status, 200, await linked.clone().text());
    assert.equal((await linked.json()).user.id, linkedUserId);
    assert.deepEqual((await events()).map(row => row.event_type), ['permanent_created', 'session_resumed']);
    await query('DELETE FROM users WHERE id = ?', [linkedUserId]);
  } finally {
    OAuth2Client.prototype.verifyIdToken = verifyIdToken;
    delete process.env.GOOGLE_CLIENT_ID;
  }

  const failureGrant = getCookie(await request(prefix + '/consent', { granted: true }), 'kage_audience_v1');
  await query('RENAME TABLE analytics_event TO analytics_event_test_unavailable');
  try {
    const success = await request('/api/auth/guest', { language: 'en' }, failureGrant);
    assert.equal(success.status, 201, await success.clone().text());
    savedUsers.push((await success.json()).user.id);
    await analyticsIdle();
    assert.equal(analyticsHealth().failed, 1);
  } finally {
    await query('RENAME TABLE analytics_event_test_unavailable TO analytics_event');
  }
  process.env.ACQUISITION_ANALYTICS_ENABLED = 'false';
  assert.equal((await (await request(prefix + '/status')).json()).enabled, false);
  assert.equal((await request(prefix + '/consent', { granted: true })).status, 403);
  console.log('Acquisition analytics: consent, attribution, retries, auth, mission milestones, withdrawal, retention and isolation passed.');
} finally {
  await analyticsIdle();
  await query('DELETE FROM analytics_consent');
  for (const id of savedUsers) await query('DELETE FROM users WHERE id = ?', [id]);
  await new Promise(resolve => server.close(resolve));
  await Promise.all([pool.end(), analyticsPool.end()]);
}
