import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import app from '../src/app.js';
import pool, { query } from '../src/config/database.js';
import { analyticsPool, purgeAnalytics } from '../src/services/acquisitionAnalytics.js';
import { summarizePermanentWeek } from '../src/services/acquisitionDashboard.js';

if (process.env.NODE_ENV === 'production' || process.env.DB_NAME !== 'kage_acq_dashboard_e2e') {
  throw new Error('Use the dedicated kage_acq_dashboard_e2e database.');
}

const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const url = `http://127.0.0.1:${server.address().port}/api/admin/acquisition`;
const users = [];
const [{ nextWeek, fixtureWeek }] = await query(
  `SELECT DATE_FORMAT(next_week, '%Y-%m-%d') AS nextWeek,
          DATE_FORMAT(UTC_DATE() - INTERVAL 28 DAY, '%Y-%m-%d') AS fixtureWeek
   FROM acq_dashboard_cursor WHERE id = 1`,
);
async function fixtureUser({ guest = false, admin = false } = {}) {
  const token = randomUUID();
  const { insertId } = await query(
    'INSERT INTO users (username, is_guest, is_admin) VALUES (?, ?, ?)',
    [token, guest, admin],
  );
  users.push(insertId);
  await query('INSERT INTO user_sessions (user_id, token_hash, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL 1 HOUR)',
    [insertId, createHash('sha256').update(token).digest('hex')]);
  return { id: insertId, cookie: `kage_session=${token}` };
}

const request = (suffix, user) => fetch(url + suffix, { headers: user ? { cookie: user.cookie } : {} });

try {
  const admin = await fixtureUser({ admin: true });
  const guest = await fixtureUser({ guest: true });
  const player = await fixtureUser();
  assert.equal((await request('')).status, 401);
  assert.equal((await request('', guest)).status, 403);
  assert.equal((await request('', player)).status, 403);
  assert.equal((await request('?days=8', admin)).status, 400);
  assert.equal((await request('?days=7&days=30', admin)).status, 400);
  assert.equal((await request('?source=organic', admin)).status, 400);
  assert.equal(summarizePermanentWeek([{ accounts: 100 }, { accounts: 9 }]), null);

  await query('DELETE FROM acq_permanent_week WHERE week_start = ?', [fixtureWeek]);
  await query('UPDATE acq_dashboard_cursor SET next_week = ? WHERE id = 1', [fixtureWeek]);
  for (let i = 0; i < 10; i++) {
    const { id } = await fixtureUser();
    await query(`INSERT INTO acq_account (owner_id, first_observed_at, created_kind, cohort_day)
      VALUES (?, UTC_TIMESTAMP() - INTERVAL 27 DAY, 'permanent', UTC_DATE() - INTERVAL 27 DAY)`, [id]);
    for (const [key, type, age, outcome] of [
      ['character_created', 'character_created', 26, null],
      ['first_mission_started', 'first_mission_started', 25, null],
      ['first_mission_finished', 'first_mission_finished', 24, 'victory'],
    ]) {
      await query(`INSERT INTO acq_business_event (owner_id, event_key, event_type, occurred_at, outcome)
        VALUES (?, ?, ?, UTC_TIMESTAMP() - INTERVAL ? DAY, ?)`, [id, key, type, age, outcome]);
    }
    await query(`INSERT INTO acq_business_event (owner_id, event_key, event_type, occurred_at)
      VALUES (?, CONCAT('active:', UTC_DATE() - INTERVAL 26 DAY), 'active_day', UTC_TIMESTAMP() - INTERVAL 26 DAY)`, [id]);
  }
  const before = Date.now();
  await Promise.all([purgeAnalytics(), purgeAnalytics()]);
  const result = await request('?days=30', admin);
  assert.equal(result.status, 200);
  assert.match(result.headers.get('cache-control'), /private, no-store/);
  const body = await result.json();
  assert.equal(body.state, 'disabled');
  assert.equal(body.permanent.length, 1);
  assert.deepEqual(body.permanent[0].metrics,
    { accounts: 10, character: 10, started: 10, victory: 10, defeat: 0, day1: 10, day7: 0 });
  assert.equal((await (await request('?days=7', admin)).json()).permanent.length, 0);
  console.log(`Dashboard guard, UTC windows and concurrent sealing passed in ${Date.now() - before} ms after fixtures.`);
} finally {
  if (users.length) await query('DELETE FROM users WHERE id IN (' + users.map(() => '?').join(',') + ')', users);
  await query('DELETE FROM acq_permanent_week WHERE week_start = ?', [fixtureWeek]);
  await query('UPDATE acq_dashboard_cursor SET next_week = ? WHERE id = 1', [nextWeek]);
  server.close();
  await Promise.all([pool.end(), analyticsPool.end()]);
}
