import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import { OAuth2Client } from 'google-auth-library';
import app from '../src/app.js';
import pool, { getConnection, query } from '../src/config/database.js';
import {
  analyticsHealth, analyticsIdle, analyticsPool, analyticsRequestContext, grantConsent, purgeAnalytics, recordMilestone, recordPublic,
} from '../src/services/acquisitionAnalytics.js';

import { readAcquisitionOperational } from '../src/services/acquisitionOperational.js';
import { deleteExpiredGuest, deleteUserAccount } from '../src/services/accountDeletionService.js';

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
  return query(`SELECT event_type, NULL AS outcome, occurred_at FROM acq_public_event
    UNION ALL SELECT event_type, outcome, occurred_at FROM acq_business_event ORDER BY occurred_at`);
}

try {
  await query('DELETE FROM acq_account');
  await query('DELETE FROM acq_browser');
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
  const [entry] = await query('SELECT landing, language, source, utm_campaign FROM acq_journey');
  assert.deepEqual({ ...entry }, { landing: '/en/', language: 'en', source: 'campaign', utm_campaign: 'launch' });

  const invalid = await request('/api/auth/register', { email: 'invalid' }, grant);
  assert.equal(invalid.status, 400);
  assert.equal((await events()).length, 1);
  const guest = await request('/api/auth/guest', { language: 'en' }, grant);
  assert.equal(guest.status, 201, await guest.clone().text());
  const guestId = (await guest.json()).user.id;
  await analyticsIdle();
  const [accountAttribution] = await query('SELECT HEX(initial_journey) AS initial_journey FROM acq_account WHERE owner_id = ?', [guestId]);
  assert.ok(accountAttribution.initial_journey);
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
  analyticsRequestContext({ user: { id: guestId }, headers: { cookie: cookies } }, null, () =>
    recordMilestone(guestId, 'character_created'));
  const [mission] = await query("SELECT id FROM mission_definitions WHERE `rank` = 'D' LIMIT 1");
  assert.ok(mission);
  const started = await request(`/api/missions/${mission.id}/start`, {}, cookies);
  assert.equal(started.status, 201, await started.clone().text());
  const firstRunId = (await started.json()).run.id;
  const enter = await request(`/api/missions/runs/${firstRunId}/enter`, {}, cookies);
  assert.equal(enter.status, 200, await enter.clone().text());
  const { combat } = await enter.json();
  assert.ok(combat?.id);

  analyticsRequestContext({ user: { id: guestId }, headers: { cookie: cookies } }, null, () => {
    recordMilestone(guestId, 'first_mission_started', { runId: 'second', mode: 'solo' });
    recordMilestone(guestId, 'first_mission_finished', { runId: 'second', outcome: 'victory' });
  });
  const forfeited = await request(`/api/combat/${combat.id}/forfeit`, {}, cookies);
  assert.equal(forfeited.status, 200, await forfeited.clone().text());
  analyticsRequestContext({ user: { id: guestId }, headers: { cookie: cookies } }, null, () =>
    recordMilestone(guestId, 'first_mission_finished', { runId: firstRunId, outcome: 'defeat' }));
  const tracked = await events();
  assert.deepEqual(tracked.map(row => row.event_type), [
    'public_page_view', 'guest_created', 'session_resumed', 'guest_converted',
    'character_created', 'first_mission_started', 'active_day', 'first_mission_finished',
  ]);
  assert.equal(tracked.at(-1).outcome, 'defeat');

  await query('UPDATE acq_journey SET started_at = UTC_TIMESTAMP() - INTERVAL 3 DAY, last_seen_at = UTC_TIMESTAMP()');
  const returnView = { id: randomUUID(), type: 'public_page_view', page: '/fr/' };
  assert.equal((await request(prefix + '/event', returnView, cookies)).status, 204);
  assert.equal((await request(prefix + '/event', returnView, cookies)).status, 204);
  assert.equal((await query('SELECT COUNT(*) AS count FROM acq_journey'))[0].count, 2);
  await query('UPDATE acq_journey SET last_seen_at = UTC_TIMESTAMP() - INTERVAL 31 MINUTE');
  await request(prefix + '/event', { ...returnView, id: randomUUID() }, cookies);
  assert.equal((await query('SELECT COUNT(*) AS count FROM acq_journey'))[0].count, 3);

  const secondGrant = getCookie(await request(prefix + '/consent', { granted: true }, session), 'kage_audience_v1');
  const secondCookies = `${session}; ${secondGrant}`;
  await request(prefix + '/event', { ...returnView, id: randomUUID() }, secondCookies);
  assert.equal((await request('/api/auth/login', { username: email, password }, secondCookies)).status, 200);
  await analyticsIdle();
  const [revisited] = await query('SELECT HEX(initial_journey) AS initial_journey FROM acq_account WHERE owner_id = ?', [guestId]);
  assert.equal(revisited.initial_journey, accountAttribution.initial_journey);
  assert.equal((await query('SELECT COUNT(*) AS count FROM acq_browser WHERE owner_id = ?', [guestId]))[0].count, 2);
  assert.equal((await events()).filter(row => row.event_type === 'guest_created').length, 1);
  assert.equal((await events()).filter(row => row.event_type === 'session_resumed').length, 1);

  // A pending withdrawal can coexist with an unreachable privacy endpoint.
  await query('RENAME TABLE acq_cohort_cursor TO acq_cohort_cursor_unavailable');
  try {
    assert.equal((await request(prefix + '/consent', { granted: false }, secondCookies)).status, 503);
    const countBefore = (await events()).length;
    await request(prefix + '/event', { ...returnView, id: randomUUID() }, secondCookies, {
      'x-kage-audience-declined': '1',
    });
    const pendingMission = await request(`/api/missions/${mission.id}/start`, {},
      `${secondCookies}; kage_audience_declined=1`);
    assert.equal(pendingMission.status, 201, await pendingMission.clone().text());
    const pendingRun = (await pendingMission.json()).run.id;
    await request(`/api/missions/runs/${pendingRun}/abandon`, {}, secondCookies);
    assert.equal((await events()).length, countBefore);
  } finally {
    await query('RENAME TABLE acq_cohort_cursor_unavailable TO acq_cohort_cursor');
  }
  assert.equal((await request(prefix + '/consent', { granted: false }, session)).status, 204);
  assert.equal((await request(prefix + '/consent', { granted: false }, session)).status, 204);
  assert.equal((await events()).length, 0);
  assert.equal((await (await request(prefix + '/status', null, grant)).json()).granted, false);

  const expired = getCookie(await request(prefix + '/consent', { granted: true }), 'kage_audience_v1');
  await request(prefix + '/event', { ...view, id: randomUUID() }, expired);
  await query('UPDATE acq_browser SET granted_at = UTC_TIMESTAMP() - INTERVAL 31 DAY');
  await purgeAnalytics();
  assert.equal((await events()).length, 1, 'Recent views survive consent expiry');
  assert.equal((await request(prefix + '/event', { ...view, id: randomUUID() }, expired)).status, 204);
  assert.equal((await events()).length, 1, 'Expired consent cannot record a new view');
  assert.equal((await request(prefix + '/consent', { granted: false }, expired)).status, 204);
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
  await query('RENAME TABLE acq_business_event TO acq_business_event_test_unavailable');
  try {
    const success = await request('/api/auth/guest', { language: 'en' }, failureGrant);
    assert.equal(success.status, 201, await success.clone().text());
    savedUsers.push((await success.json()).user.id);
    await analyticsIdle();
    assert.equal(analyticsHealth().failed, 1);
  } finally {
    await query('RENAME TABLE acq_business_event_test_unavailable TO acq_business_event');
  }
  const [clock] = await query(
    'SELECT DATE_FORMAT(UTC_DATE() - INTERVAL 8 DAY, "%Y-%m-%d") AS cohort',
  );
  await query('DELETE FROM acq_guest_cohort WHERE cohort_day = ?', [clock.cohort]);
  await query('DELETE FROM acq_guest_expiry_totals WHERE cohort_day = ?', [clock.cohort]);
  await query('UPDATE acq_cohort_cursor SET sealed_through = UTC_DATE() - INTERVAL 9 DAY WHERE id = 1');
  const fixtureIds = [];
  for (let index = 0; index < 101; index++) {
    const isGuest = index >= 10;
    const user = await query(
      `INSERT INTO users (username, is_guest, guest_expires_at, created_at)
       VALUES (?, ?, IF(?, UTC_TIMESTAMP() - INTERVAL 1 DAY, NULL), ?)`,
      [`acq-${randomUUID()}`, isGuest, isGuest, clock.cohort],
    );
    savedUsers.push(user.insertId);
    fixtureIds.push(user.insertId);
    await query(
      `INSERT INTO acq_account (owner_id, first_observed_at, created_kind, cohort_day)
       VALUES (?, ?, 'guest', ?)`, [user.insertId, clock.cohort, clock.cohort],
    );
    if (!isGuest) {
      await query(
        `INSERT INTO acq_business_event (owner_id, event_key, event_type, occurred_at)
         VALUES (?, 'guest_converted', 'guest_converted', DATE_ADD(?, INTERVAL 1 DAY))`,
        [user.insertId, clock.cohort],
      );
    }
  }
  const expiredGuest = { id: fixtureIds[10] };
  const survivingConsent = await grantConsent(expiredGuest);
  await recordPublic(survivingConsent, expiredGuest, { ...returnView, id: randomUUID() },
    ['direct_or_unknown', null, null, null, null]);
  await query(
    `UPDATE acq_account SET initial_journey =
      (SELECT id FROM acq_journey WHERE browser_hash = UNHEX(SHA2(?, 256))) WHERE owner_id = ?`,
    [survivingConsent, expiredGuest.id],
  );
  const [{ date: operationalStart }] = await query(
    "SELECT DATE_FORMAT(observed_from, '%Y-%m-%d %H:%i:%s.%f') AS date FROM acq_operational_start WHERE id = 1",
  );
  await query('UPDATE acq_operational_start SET observed_from = UTC_DATE() - INTERVAL 15 DAY WHERE id = 1');
  for (const id of fixtureIds.slice(10, 100)) {
    const token = id === expiredGuest.id ? survivingConsent : await grantConsent({ id });
    await query('INSERT INTO acq_creation_consent (owner_id, browser_hash) VALUES (?, UNHEX(SHA2(?, 256)))', [id, token]);
  }
  // An explicit erasure before sealing must leave no individual contribution.
  await deleteUserAccount({ id: fixtureIds[100], is_guest: true });
  for (const id of fixtureIds.slice(10, 100)) {
    assert.equal(await deleteExpiredGuest(id), true);
    assert.equal(await deleteExpiredGuest(id), false);
  }
  assert.equal((await (await request(prefix + '/status', null, `kage_audience_v1=${survivingConsent}`)).json()).granted, true);
  assert.equal((await query(
    'SELECT COUNT(*) AS count FROM acq_journey WHERE browser_hash = UNHEX(SHA2(?, 256))',
    [survivingConsent],
  ))[0].count, 1);
  const [assembled] = await query('SELECT COUNT(*) AS expired FROM acq_expired_activation WHERE DATE(first_observed_at) = ?', [clock.cohort]);
  assert.equal(assembled.expired, 90);
  const operational = await readAcquisitionOperational(analyticsPool, { days: 30 });
  const cohort = operational.accounts.find(row => row.kind === 'guest' && row.day === clock.cohort);
  assert.equal(cohort.accounts, 100);
  assert.equal(cohort.converted, 10);
  await query('UPDATE acq_operational_start SET observed_from = ? WHERE id = 1', [operationalStart]);
  const smallDateSql = 'UTC_DATE() - INTERVAL 9 DAY';
  await query('UPDATE acq_cohort_cursor SET sealed_through = UTC_DATE() - INTERVAL 10 DAY');
  await query(`INSERT INTO acq_guest_expiry_totals SELECT ${smallDateSql}, 3`);
  await query("INSERT INTO acq_guest_cohort VALUES (UTC_DATE() - INTERVAL 181 DAY, 100, 10)");
  await Promise.all([purgeAnalytics(), purgeAnalytics()]);
  assert.equal((await query(`SELECT * FROM acq_guest_cohort WHERE cohort_day = ${smallDateSql}`)).length, 0);
  assert.equal((await query('SELECT * FROM acq_guest_cohort WHERE cohort_day <= UTC_DATE() - INTERVAL 180 DAY')).length, 0);
  assert.deepEqual((await query('SELECT guests, converted FROM acq_guest_cohort WHERE cohort_day = ?', [clock.cohort]))[0],
    { guests: 100, converted: 10 });
  assert.equal((await query('SELECT * FROM acq_guest_expiry_totals WHERE cohort_day = ?', [clock.cohort])).length, 0);
  // The conversion window is complete, but an expiry can still lose its contribution before sealing.
  await query('DELETE FROM acq_guest_cohort WHERE cohort_day = ?', [clock.cohort]);
  await query('UPDATE acq_cohort_cursor SET sealed_through = UTC_DATE() - INTERVAL 9 DAY');
  await query(`INSERT INTO acq_operational_hour (hour_start, incomplete) VALUES (UTC_DATE(), TRUE)`);
  try {
    await purgeAnalytics();
    assert.equal((await query('SELECT 1 FROM acq_guest_cohort WHERE cohort_day = ?', [clock.cohort])).length, 0);
    const [cursor] = await query('SELECT 1 FROM acq_cohort_cursor WHERE sealed_through = ?', [clock.cohort]);
    assert.ok(cursor);
  } finally {
    await query('DELETE FROM acq_operational_hour WHERE hour_start = UTC_DATE() AND incomplete');
  }
  await query('UPDATE acq_cohort_cursor SET sealed_through = UTC_DATE() - INTERVAL 9 DAY');
  await purgeAnalytics();
  for (const id of fixtureIds.slice(0, 10)) await query('DELETE FROM users WHERE id = ?', [id]);
  await purgeAnalytics();
  assert.equal((await query('SELECT converted / guests AS rate FROM acq_guest_cohort WHERE cohort_day = ?', [clock.cohort]))[0].rate, '0.1000');
  await query('DELETE FROM acq_guest_cohort WHERE cohort_day = ?', [clock.cohort]);

  // Capacity is bounded even while the first optional write is waiting on MySQL.
  const activeGrant = getCookie(await request(prefix + '/consent', { granted: true }, session), 'kage_audience_v1');
  const conn = await getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [guestId]);
    const before = analyticsHealth();
    analyticsRequestContext({ user: { id: guestId }, headers: { cookie: activeGrant } }, null, () => {
      for (let i = 0; i < before.capacity + 3; i++) recordMilestone(guestId, 'character_created');
    });
    assert.equal(analyticsHealth().pending, before.capacity);
    assert.equal(analyticsHealth().dropped, before.dropped + 3);
    await conn.rollback();
  } finally {
    conn.release();
  }
  await analyticsIdle();
  const connection = analyticsPool.getConnection;
  const failedBefore = analyticsHealth().failed;
  analyticsPool.getConnection = async () => { throw Object.assign(new Error('isolated fixture'), { code: 'ECONNREFUSED' }); };
  try {
    assert.equal((await request('/api/auth/login', { username: email, password }, `${session}; ${activeGrant}`)).status, 200);
    await analyticsIdle();
  } finally {
    analyticsPool.getConnection = connection;
  }
  assert.equal(analyticsHealth().failed, failedBefore + 1);
  const restarted = JSON.parse(execFileSync(process.execPath, [
    '--input-type=module', '-e',
    `import { analyticsHealth, analyticsIdle, analyticsPool, analyticsRequestContext, recordMilestone } from './src/services/acquisitionAnalytics.js';
     const { FIXTURE_OWNER, FIXTURE_COOKIE } = process.env;
     console.log(JSON.stringify(analyticsHealth()));
     analyticsRequestContext({ user: { id: Number(FIXTURE_OWNER) }, headers: { cookie: FIXTURE_COOKIE } }, null,
       () => recordMilestone(Number(FIXTURE_OWNER), 'character_created'));
     await analyticsIdle();
     await analyticsPool.end();`,
  ], {
    encoding: 'utf8', cwd: new URL('../', import.meta.url),
    env: { ...process.env, FIXTURE_OWNER: String(guestId), FIXTURE_COOKIE: activeGrant },
  }));
  assert.equal(restarted.pending, 0);
  assert.equal(restarted.dropped, 0);
  assert.notEqual(restarted.processStartedAt, analyticsHealth().processStartedAt);
  assert.equal((await query("SELECT COUNT(*) AS count FROM acq_business_event WHERE owner_id = ? AND event_key = 'character_created'", [guestId]))[0].count, 1);

  process.env.ACQUISITION_ANALYTICS_ENABLED = 'false';
  assert.equal((await (await request(prefix + '/status')).json()).enabled, false);
  assert.equal((await request(prefix + '/consent', { granted: true })).status, 403);
  console.log('Acquisition analytics: consent, multiple browsers and journeys, Google, mission milestones, 100/10 guest cohort, withdrawal, retention, queue and restart passed.');
} finally {
  await analyticsIdle();
  await query('DELETE FROM acq_account');
  await query('DELETE FROM acq_browser');
  for (const id of savedUsers) await query('DELETE FROM users WHERE id = ?', [id]);
  await new Promise(resolve => server.close(resolve));
  await Promise.all([pool.end(), analyticsPool.end()]);
}
