import { createHash, randomBytes } from 'node:crypto';
import mysql from 'mysql2/promise';
import { databaseOptions } from '../config/database.js';

export const analyticsPool = mysql.createPool({
  ...databaseOptions,
  connectionLimit: 2,
  queueLimit: 8,
  connectTimeout: 1500,
});

async function query(sql, params = []) {
  const [rows] = await analyticsPool.execute(sql, params);
  return rows;
}

export const consentCookie = 'kage_audience_v1';
const tokenPattern = /^[a-f0-9]{64}$/;
const digest = value => createHash('sha256').update(value).digest();
const live = 'granted_at > UTC_TIMESTAMP(6) - INTERVAL 30 DAY';

export function analyticsEnabled() {
  return process.env.ACQUISITION_ANALYTICS_ENABLED === 'true';
}

export function analyticsPurgeEnabled() {
  return analyticsEnabled() || process.env.ACQUISITION_ANALYTICS_PURGE === 'true';
}

export function readConsentToken(req) {
  const cookies = req.headers.cookie?.split(';') ?? [];
  const cookie = cookies.map(value => value.trim()).find(value => value.startsWith(`${consentCookie}=`));
  const token = cookie?.slice(consentCookie.length + 1);
  return tokenPattern.test(token ?? '') ? token : null;
}

export function excludedRequest(req) {
  return /bot|crawler|spider|preview|headless|playwright/i.test(req.headers['user-agent'] ?? '') ||
    /prefetch|prerender/i.test(`${req.headers.purpose ?? ''} ${req.headers['sec-purpose'] ?? ''}`);
}

export function excludedAccount(user) {
  const excluded = (process.env.ACQUISITION_ANALYTICS_EXCLUDED_IDS ?? '').split(',').map(id => id.trim());
  return Boolean(user?.is_admin) || excluded.includes(String(user?.id));
}

export async function grantConsent(user) {
  const token = randomBytes(32).toString('hex');
  await transaction(async db => {
    if (user) {
      await db.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [user.id]);
      await db.execute('DELETE FROM analytics_consent WHERE owner_id = ?', [user.id]);
    }
    await db.execute(
      'INSERT INTO analytics_consent (token_hash, owner_id, granted_at) VALUES (?, ?, UTC_TIMESTAMP(6))',
      [digest(token), user?.id ?? null],
    );
  });
  return token;
}

export async function revokeConsent(token, userId) {
  if (!token && (!userId || !analyticsPurgeEnabled())) return;
  await query(
    `DELETE FROM analytics_consent
     WHERE token_hash = ? OR owner_id = ?`,
    [token ? digest(token) : null, userId ?? null],
  );
}

export async function hasAccountConsent(userId) {
  if (!userId) return false;
  const [row] = await query('SELECT 1 FROM analytics_consent WHERE owner_id = ?', [userId]);
  return Boolean(row);
}

export async function consentStatus(token, user) {
  if (!token) return false;
  const [row] = await query(
    `SELECT 1 FROM analytics_consent
     WHERE token_hash = ? AND (owner_id IS NULL OR owner_id = ?) AND ${live}`,
    [digest(token), user?.id ?? null],
  );
  return Boolean(row);
}

async function transaction(callback) {
  const db = await analyticsPool.getConnection();
  try {
    await db.beginTransaction();
    const result = await callback(db);
    await db.commit();
    return result;
  } catch (error) {
    await db.rollback();
    throw error;
  } finally {
    db.release();
  }
}

const entryWindow = `granted_at > UTC_TIMESTAMP(6) - INTERVAL 24 HOUR
  AND (last_public_at IS NULL OR last_public_at > UTC_TIMESTAMP(6) - INTERVAL 30 MINUTE)`;

async function insertEvent(db, key, id, type, page = null, outcome = null) {
  await db.execute(
    `INSERT INTO analytics_event (token_hash, event_key, event_type, occurred_at, page, outcome)
     VALUES (?, ?, ?, UTC_TIMESTAMP(6), ?, ?) ON DUPLICATE KEY UPDATE event_key = event_key`,
    [key, id, type, page, outcome],
  );
}

export async function recordPublic(token, user, event, attribution) {
  if (!token) return;
  const key = digest(token);
  await transaction(async db => {
    const [rows] = await db.execute(
      `SELECT landing, (${entryWindow}) AS attributable FROM analytics_consent WHERE token_hash = ?
       AND (owner_id IS NULL OR owner_id = ?) AND ${live} FOR UPDATE`,
      [key, user?.id ?? null],
    );
    if (!rows.length) return;
    if (rows[0].attributable && !rows[0].landing && event.type === 'public_page_view') {
      await db.execute(
        `UPDATE analytics_consent SET landing = ?, language = ?, source = ?, referring_domain = ?,
         utm_source = ?, utm_medium = ?, utm_campaign = ? WHERE token_hash = ?`,
        [event.page, event.page.split('/')[1], ...attribution, key],
      );
    }
    await insertEvent(db, key, event.id.toLowerCase(), event.type, event.page);
    if (rows[0].attributable) {
      await db.execute('UPDATE analytics_consent SET last_public_at = UTC_TIMESTAMP(6) WHERE token_hash = ?', [key]);
    }
  });
}

// Keep optional writes off the response path and bound the backlog during a database failure.
let pending = 0;
let tail = Promise.resolve();
let failed = 0;
let dropped = 0;

export function analyticsHealth() {
  return { failed, dropped };
}

function enqueue(callback) {
  if (!analyticsEnabled()) return;
  if (pending >= 128) {
    dropped++;
    return;
  }
  pending++;
  tail = tail.then(callback).catch(() => { failed++; }).finally(() => { pending--; });
}

export function analyticsIdle() {
  return tail;
}

export function recordAuthentication(req, user, event) {
  const token = readConsentToken(req);
  if (!token || !event || excludedRequest(req)) return;
  const key = digest(token);
  enqueue(async () => {
    if (excludedAccount(user)) {
      await query('DELETE FROM analytics_consent WHERE token_hash = ? AND owner_id IS NULL', [key]);
      return;
    }
    await transaction(async db => {
      const [rows] = await db.execute(
        `SELECT owner_id, (landing IS NOT NULL AND ${entryWindow}) AS attributable FROM analytics_consent
         WHERE token_hash = ? AND ${live} FOR UPDATE`, [key],
      );
      const grant = rows[0];
      if (!grant || (grant.owner_id != null && Number(grant.owner_id) !== Number(user.id))) return;
      if (grant.owner_id == null) {
        const [owned] = await db.execute('SELECT token_hash FROM analytics_consent WHERE owner_id = ?', [user.id]);
        if (owned.length) return;
        await db.execute(
          'UPDATE analytics_consent SET owner_id = ?, account_attributed = ? WHERE token_hash = ?',
          [user.id, Boolean(grant.attributable), key],
        );
      }
      await insertEvent(db, key, event, event);
    });
  });
}

export function recordMilestone(userId, type, { runId, mode, outcome } = {}) {
  enqueue(() => transaction(async db => {
    if (excludedAccount({ id: userId })) return;
    const [rows] = await db.execute(
      `SELECT a.token_hash, a.first_run_hash, a.first_run_mode FROM analytics_consent a
       JOIN users u ON u.id = a.owner_id
       WHERE a.owner_id = ? AND u.is_admin = FALSE AND a.${live} FOR UPDATE`, [userId],
    );
    const grant = rows[0];
    if (!grant) return;
    const key = grant.token_hash;
    if (runId) {
      const runHash = digest(runId);
      if (type === 'first_mission_started' && !grant.first_run_hash) {
        await db.execute(
          'UPDATE analytics_consent SET first_run_hash = ?, first_run_mode = ? WHERE token_hash = ?',
          [runHash, mode, key],
        );
        await insertEvent(db, key, type, type);
      } else if (type === 'first_mission_finished' && grant.first_run_hash?.equals(runHash)) {
        await insertEvent(db, key, type, type, null, outcome);
      }
      await db.execute(
        `INSERT INTO analytics_event (token_hash, event_key, event_type, occurred_at)
         VALUES (?, CONCAT('active:', UTC_DATE()), 'active_day', UTC_TIMESTAMP(6))
         ON DUPLICATE KEY UPDATE event_key = event_key`, [key],
      );
      return;
    }
    await insertEvent(db, key, type, type);
  }));
}

export async function purgeAnalytics() {
  // The grant is the oldest row in its cohort. Cascading deletion bounds every event.
  await query('DELETE FROM analytics_consent WHERE granted_at <= UTC_TIMESTAMP(6) - INTERVAL 719 HOUR');
}

export function startAnalyticsPurge() {
  if (!analyticsPurgeEnabled()) return;
  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      await purgeAnalytics();
    } catch {
      console.error('[analytics] Retention cleanup failed');
    } finally {
      running = false;
    }
  }
  void tick();
  setInterval(tick, 60 * 60 * 1000).unref();
}
