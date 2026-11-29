import { recordCoverage } from './acquisitionCoverage.js';
import { analyticsPurgeEnabled, lockGuestCohorts, preserveExpiredGuest, recordAnalyticsRequestError } from './acquisitionAnalytics.js';
import { query } from '../config/database.js';
import { inTransaction } from '../db/transaction.js';
import { findUserByUsername, verifyPassword } from './authService.js';

async function userHasOAuth(userId) {
  const rows = await query(
    'SELECT id FROM oauth_accounts WHERE user_id = ? LIMIT 1',
    [userId],
  );
  return Boolean(rows[0]);
}

async function verifyDeletePassword(user, password) {
  if (user.is_guest) return;
  const row = await findUserByUsername(user.username);
  if (!row?.password_hash) {
    if (await userHasOAuth(user.id)) return;
    const err = new Error('Mot de passe requis pour supprimer le compte.');
    err.statusCode = 400;
    throw err;
  }
  if (!password) {
    const err = new Error('Mot de passe requis pour supprimer le compte.');
    err.statusCode = 400;
    throw err;
  }
  if (!verifyPassword(password, row.password_hash)) {
    const err = new Error('Mot de passe incorrect.');
    err.statusCode = 401;
    throw err;
  }
}

/** Supprime le compte et ses données associées via les clés étrangères. */
export async function deleteUserAccount(user, { password } = {}) {
  await verifyDeletePassword(user, password);

  await withOptionalAnalytics(async (db, analytics) => {
    if (analytics) await analytics(() => lockGuestCohorts(db));
    await deleteAccountRows(db, user.id);
    return true;
  });

  return { ok: true };
}

// Serialize guest expiration with cohort sealing and account conversion.
export async function deleteExpiredGuest(userId) {
  return withOptionalAnalytics(async (db, analytics) => {
    const cursor = analytics && await analytics(() => lockGuestCohorts(db));
    const [[guest]] = await db.execute(
      `SELECT id FROM users WHERE id = ? AND is_guest = TRUE
       AND guest_expires_at < UTC_TIMESTAMP() FOR UPDATE`, [userId],
    );
    if (!guest) return false;
    if (cursor) await analytics(() => preserveExpiredGuest(db, userId, cursor));
    await deleteAccountRows(db, userId);
    return true;
  });
}

async function deleteAccountRows(db, id) {
  await db.execute('DELETE FROM user_sessions WHERE user_id = ?', [id]);
  await db.execute('DELETE FROM users WHERE id = ?', [id]);
}

class AnalyticsDeletionError extends Error {}

async function withOptionalAnalytics(work) {
  const analytics = async operation => {
    try {
      return await operation();
    } catch (cause) {
      throw new AnalyticsDeletionError('Analytics unavailable during account deletion', { cause });
    }
  };
  try {
    return await inTransaction(db => work(db, analytics));
  } catch (error) {
    if (!(error instanceof AnalyticsDeletionError)) throw error;
    const deleted = await inTransaction(db => work(db, null));
    if (deleted && analyticsPurgeEnabled()) {
      recordAnalyticsRequestError();
      try {
        await recordCoverage({ execute: query }, { incomplete: true });
      } catch {
        // A missing coverage table also makes the dashboard unavailable.
        console.warn('[analytics] could not persist account deletion loss');
      }
    }
    return deleted;
  }
}
