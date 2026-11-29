import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash, randomBytes } from 'node:crypto';
import mysql from 'mysql2/promise';
import { sealAcquisitionDashboard } from './acquisitionDashboard.js';
import { databaseOptions } from '../config/database.js';

export const analyticsPool = mysql.createPool({
  ...databaseOptions, connectionLimit: 2, queueLimit: 8, connectTimeout: 1500,
});
const context = new AsyncLocalStorage();
const tokenPattern = /^[a-f0-9]{64}$/;
const digest = value => createHash('sha256').update(value).digest();
const live = 'granted_at > UTC_TIMESTAMP(6) - INTERVAL 30 DAY';
const activeJourney = `started_at > UTC_TIMESTAMP(6) - INTERVAL 24 HOUR
  AND last_seen_at > UTC_TIMESTAMP(6) - INTERVAL 30 MINUTE`;
export const consentCookie = 'kage_audience_v1';

async function query(sql, params = []) {
  const [rows] = await analyticsPool.execute(sql, params);
  return rows;
}

export function analyticsEnabled() {
  return process.env.ACQUISITION_ANALYTICS_ENABLED === 'true';
}

export function analyticsPurgeEnabled() {
  return analyticsEnabled() || process.env.ACQUISITION_ANALYTICS_PURGE === 'true';
}

function cookie(req, name) {
  const prefix = `${name}=`;
  return req.headers.cookie?.split(';').map(value => value.trim())
    .find(value => value.startsWith(prefix))?.slice(prefix.length);
}

export function readConsentToken(req) {
  const token = cookie(req, consentCookie);
  return tokenPattern.test(token ?? '') ? token : null;
}

export function locallyDeclined(req) {
  return cookie(req, 'kage_audience_declined') === '1' ||
    req.headers['x-kage-audience-declined'] === '1';
}

export function excludedRequest(req) {
  return /bot|crawler|spider|preview|headless|playwright/i.test(req.headers['user-agent'] ?? '') ||
    /prefetch|prerender/i.test(`${req.headers.purpose ?? ''} ${req.headers['sec-purpose'] ?? ''}`);
}

export function excludedAccount(user) {
  const excluded = (process.env.ACQUISITION_ANALYTICS_EXCLUDED_IDS ?? '').split(',').map(id => id.trim());
  return Boolean(user?.is_admin) || excluded.includes(String(user?.id));
}

export function analyticsRequestContext(req, _res, next) {
  if (!analyticsEnabled() || !req.user || locallyDeclined(req) || excludedRequest(req)) return next();
  const token = readConsentToken(req);
  if (!token) return next();
  return context.run({ browser: digest(token), actor: Number(req.user.id) }, next);
}

export async function grantConsent(user) {
  const token = randomBytes(32).toString('hex');
  await query(
    'INSERT INTO acq_browser (token_hash, owner_id, granted_at) VALUES (?, ?, UTC_TIMESTAMP(6))',
    [digest(token), user?.id ?? null],
  );
  return token;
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

export async function revokeConsent(token, userId, expectedOwner = null) {
  if (!token && (!userId || !analyticsPurgeEnabled())) return !expectedOwner;
  return transaction(async db => {
    await lockGuestCohorts(db);
    const key = token ? digest(token) : null;
    const [[browser]] = await db.execute('SELECT owner_id FROM acq_browser WHERE token_hash = ?', [key]);
    if (expectedOwner && Number(userId) !== expectedOwner && Number(browser?.owner_id) !== expectedOwner) {
      return false;
    }
    const owner = expectedOwner ?? userId ?? browser?.owner_id ?? null;
    if (owner) {
      await db.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [owner]);
      await db.execute('DELETE FROM acq_account WHERE owner_id = ?', [owner]);
    }
    await db.execute(
      'DELETE FROM acq_browser WHERE owner_id = ? OR (token_hash = ? AND owner_id IS NULL)',
      [owner, key],
    );
    return true;
  });
}

export async function hasAccountConsent(userId) {
  if (!userId) return false;
  const [row] = await query(
    `SELECT 1 FROM acq_browser WHERE owner_id = ?
     UNION ALL SELECT 1 FROM acq_account WHERE owner_id = ? LIMIT 1`, [userId, userId],
  );
  return Boolean(row);
}

export async function consentStatus(token, user) {
  if (!token) return false;
  const [row] = await query(
    `SELECT 1 FROM acq_browser WHERE token_hash = ? AND (owner_id IS NULL OR owner_id = ?) AND ${live}`,
    [digest(token), user?.id ?? null],
  );
  return Boolean(row);
}

async function browserForUpdate(db, key) {
  const [[row]] = await db.execute(
    `SELECT owner_id, granted_at FROM acq_browser WHERE token_hash = ? AND ${live} FOR UPDATE`, [key],
  );
  return row;
}

async function latestJourney(db, key) {
  const [[row]] = await db.execute(
    `SELECT id, claimed, (${activeJourney}) AS active FROM acq_journey
     WHERE browser_hash = ? ORDER BY started_at DESC LIMIT 1`, [key],
  );
  return row;
}

export async function recordPublic(token, user, event, attribution) {
  if (!token) return;
  const key = digest(token);
  await transaction(async db => {
    const grant = await browserForUpdate(db, key);
    if (!grant || (grant.owner_id && Number(grant.owner_id) !== Number(user?.id))) return;
    const [[duplicate]] = await db.execute(
      'SELECT 1 FROM acq_public_event WHERE browser_hash = ? AND event_key = ?',
      [key, event.id.toLowerCase()],
    );
    if (duplicate) return;
    const previous = await latestJourney(db, key);
    let journey = previous?.active ? previous.id : null;
    if (!journey) {
      journey = randomBytes(16);
      await db.execute(
        `INSERT INTO acq_journey (id, browser_hash, started_at, last_seen_at, landing, language,
          source, referring_domain, utm_source, utm_medium, utm_campaign)
         VALUES (?, ?, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6), ?, ?, ?, ?, ?, ?, ?)`,
        [journey, key, event.page, event.page.split('/')[1], ...attribution],
      );
    }
    await db.execute(
      `INSERT INTO acq_public_event (browser_hash, event_key, journey_id, event_type, page, occurred_at)
       VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(6))`,
      [key, event.id.toLowerCase(), journey, event.type, event.page],
    );
    await db.execute('UPDATE acq_journey SET last_seen_at = UTC_TIMESTAMP(6) WHERE id = ?', [journey]);
  });
}

const startedAt = new Date().toISOString();
const capacity = 128;
const counters = { accepted: 0, completed: 0, failed: 0, dropped: 0, requestErrors: 0, purgeErrors: 0 };
let pending = 0;
let tail = Promise.resolve();
let previousHealth = '';

export function analyticsHealth() {
  return { processStartedAt: startedAt, capacity, pending, ...counters };
}

export function recordAnalyticsRequestError() {
  counters.requestErrors++;
}

function enqueue(callback) {
  if (!analyticsEnabled()) return;
  if (pending >= capacity) {
    counters.dropped++;
    return;
  }
  pending++;
  counters.accepted++;
  tail = tail.then(callback).then(() => { counters.completed++; })
    .catch(() => { counters.failed++; }).finally(() => { pending--; });
}

export function analyticsIdle() {
  return tail;
}

function reportHealth() {
  const { failed, dropped, requestErrors, purgeErrors } = counters;
  const snapshot = JSON.stringify({ failed, dropped, requestErrors, purgeErrors });
  if (snapshot !== previousHealth && failed + dropped + requestErrors + purgeErrors > 0) {
    console.warn('[analytics] health', analyticsHealth());
  }
  previousHealth = snapshot;
}

async function eligibleUser(db, userId) {
  const [[user]] = await db.execute(
    `SELECT id, is_admin, (created_at > UTC_TIMESTAMP() - INTERVAL 30 DAY) AS within_window
     FROM users WHERE id = ? FOR UPDATE`, [userId],
  );
  return user && !excludedAccount(user) ? user : null;
}

async function insertBusiness(db, userId, key, type, outcome = null) {
  await db.execute(
    `INSERT INTO acq_business_event (owner_id, event_key, event_type, occurred_at, outcome)
     VALUES (?, ?, ?, UTC_TIMESTAMP(6), ?) ON DUPLICATE KEY UPDATE event_key = event_key`,
    [userId, key, type, outcome],
  );
}

export function recordAuthentication(req, user, event) {
  if (!analyticsEnabled() || !user || !event || locallyDeclined(req) || excludedRequest(req)) return;
  const token = readConsentToken(req);
  if (!token) return;
  const key = digest(token);
  enqueue(() => transaction(async db => {
    const owner = await eligibleUser(db, user.id);
    if (!owner) {
      await db.execute('DELETE FROM acq_browser WHERE token_hash = ? AND owner_id IS NULL', [key]);
      return;
    }
    const grant = await browserForUpdate(db, key);
    if (!grant || (grant.owner_id && Number(grant.owner_id) !== Number(user.id))) return;
    await db.execute('UPDATE acq_browser SET owner_id = ? WHERE token_hash = ?', [user.id, key]);
    if (!owner.within_window) return;
    const [[account]] = await db.execute('SELECT owner_id FROM acq_account WHERE owner_id = ?', [user.id]);
    if (!account) {
      const kind = event === 'guest_created' ? 'guest' : event === 'permanent_created' ? 'permanent' : null;
      const journey = kind ? await latestJourney(db, key) : null;
      const initial = journey?.active && !journey.claimed ? journey.id : null;
      await db.execute(
        `INSERT INTO acq_account (owner_id, first_observed_at, created_kind, cohort_day, initial_journey)
         VALUES (?, UTC_TIMESTAMP(6), ?, IF(? IS NULL, NULL, UTC_DATE()), ?)`,
        [user.id, kind, kind, initial],
      );
      if (initial) await db.execute('UPDATE acq_journey SET claimed = TRUE WHERE id = ?', [initial]);
    } else if (event === 'guest_created' || event === 'permanent_created') {
      return;
    }
    await insertBusiness(db, user.id, event, event);
  }));
}

export function recordMilestone(userId, type, { runId, mode, outcome, observedAt } = {}) {
  const request = context.getStore();
  if (!request || Number(userId) !== request.actor) return;
  enqueue(() => transaction(async db => {
    const owner = await eligibleUser(db, userId);
    if (!owner?.within_window) return;
    const browser = await browserForUpdate(db, request.browser);
    if (Number(browser?.owner_id) !== request.actor) return;
    if (observedAt && new Date(observedAt) < new Date(browser.granted_at)) return;
    await db.execute(
      `INSERT INTO acq_account (owner_id, first_observed_at) VALUES (?, UTC_TIMESTAMP(6))
       ON DUPLICATE KEY UPDATE owner_id = owner_id`, [userId],
    );
    if (!runId) {
      await insertBusiness(db, userId, type, type);
      return;
    }
    const [[account]] = await db.execute('SELECT first_run_hash FROM acq_account WHERE owner_id = ?', [userId]);
    const runHash = digest(runId);
    if (type === 'first_mission_started' && !account.first_run_hash) {
      await db.execute(
        'UPDATE acq_account SET first_run_hash = ?, first_run_mode = ? WHERE owner_id = ?', [runHash, mode, userId],
      );
      await insertBusiness(db, userId, type, type);
    } else if (type === 'first_mission_finished' && account.first_run_hash?.equals(runHash)) {
      await insertBusiness(db, userId, type, type, outcome);
    }
    if (observedAt) return;
    await db.execute(
      `INSERT INTO acq_business_event (owner_id, event_key, event_type, occurred_at)
       VALUES (?, CONCAT('active:', UTC_DATE()), 'active_day', UTC_TIMESTAMP(6))
       ON DUPLICATE KEY UPDATE event_key = event_key`, [userId],
    );
  }));
}

export async function lockGuestCohorts(db, { allowMissing = !analyticsPurgeEnabled() } = {}) {
  try {
    const [[cursor]] = await db.execute('SELECT sealed_through FROM acq_cohort_cursor WHERE id = 1 FOR UPDATE');
    return cursor;
  } catch (error) {
    if (error.code !== 'ER_NO_SUCH_TABLE' || !allowMissing) throw error;
    return null;
  }
}

export async function preserveExpiredGuest(db, userId, cursor) {
  await db.execute(
    `INSERT INTO acq_guest_expiry_totals (cohort_day, expired_guests)
     SELECT cohort_day, 1 FROM acq_account
     WHERE owner_id = ? AND created_kind = 'guest' AND cohort_day > ?
     ON DUPLICATE KEY UPDATE expired_guests = expired_guests + 1`,
    [userId, cursor.sealed_through],
  );
  // Preserve the browser's choice while removing its links to the expiring guest.
  await db.execute(
    'DELETE j FROM acq_journey j JOIN acq_browser b ON b.token_hash = j.browser_hash WHERE b.owner_id = ?',
    [userId],
  );
  await db.execute('UPDATE acq_browser SET owner_id = NULL WHERE owner_id = ?', [userId]);
}

export async function purgeAnalytics() {
  try {
    await transaction(async db => {
      await lockGuestCohorts(db);
      await sealAcquisitionDashboard(db);
    });
  } catch {
    // A dashboard failure must not prevent the expiry of identifiable data.
    counters.purgeErrors++;
    reportHealth();
  }
  await transaction(async db => {
    const cursor = await lockGuestCohorts(db);
    await db.execute(
      `INSERT INTO acq_guest_cohort (cohort_day, guests, converted)
       SELECT cohort_day, SUM(guests), SUM(converted) FROM (
         SELECT a.cohort_day, COUNT(*) AS guests, COUNT(e.owner_id) AS converted
         FROM acq_account a LEFT JOIN acq_business_event e ON e.owner_id = a.owner_id
           AND e.event_key = 'guest_converted' AND e.occurred_at < a.first_observed_at + INTERVAL 7 DAY
         WHERE a.created_kind = 'guest' AND a.cohort_day > ?
           AND a.cohort_day <= UTC_DATE() - INTERVAL 8 DAY
         GROUP BY a.cohort_day
         UNION ALL
         SELECT cohort_day, expired_guests, 0 FROM acq_guest_expiry_totals
         WHERE cohort_day > ? AND cohort_day <= UTC_DATE() - INTERVAL 8 DAY
       ) AS counts
       GROUP BY cohort_day
       HAVING SUM(converted) >= 10 AND SUM(guests) - SUM(converted) >= 10`,
      [cursor.sealed_through, cursor.sealed_through],
    );
    await db.execute(
      'UPDATE acq_cohort_cursor SET sealed_through = GREATEST(sealed_through, UTC_DATE() - INTERVAL 8 DAY) WHERE id = 1',
    );
    await db.execute('DELETE FROM acq_guest_expiry_totals WHERE cohort_day <= UTC_DATE() - INTERVAL 8 DAY');
    await db.execute('DELETE FROM acq_guest_cohort WHERE cohort_day <= UTC_DATE() - INTERVAL 180 DAY');
    await db.execute('DELETE FROM acq_account WHERE first_observed_at <= UTC_TIMESTAMP(6) - INTERVAL 719 HOUR');
    await db.execute('DELETE FROM acq_browser WHERE granted_at <= UTC_TIMESTAMP(6) - INTERVAL 719 HOUR');
  });
}

export async function finishAnalytics() {
  let timer;
  try {
    await Promise.race([tail, new Promise(resolve => { timer = setTimeout(resolve, 1500); })]);
    if (pending) console.warn('[analytics] shutdown with unfinished work', analyticsHealth());
    reportHealth();
  } finally {
    clearTimeout(timer);
  }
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
      counters.purgeErrors++;
    } finally {
      running = false;
    }
  }
  void tick();
  setInterval(tick, 60 * 60 * 1000).unref();
  setInterval(reportHealth, 60 * 1000).unref();
}
