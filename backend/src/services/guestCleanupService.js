import { query } from '../config/database.js';
import { deleteExpiredGuest } from './accountDeletionService.js';

const DEFAULT_BATCH_SIZE = 50;

function mapGuestRow(row) {
  return {
    id: row.id,
    username: row.username,

    is_guest: Boolean(row.is_guest),
    guest_expires_at: row.guest_expires_at,
  };
}

export async function findExpiredGuestUsers(limit = DEFAULT_BATCH_SIZE) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || DEFAULT_BATCH_SIZE, 500));
  const rows = await query(
    `SELECT id, username, is_guest, guest_expires_at
     FROM users
     WHERE is_guest = TRUE AND guest_expires_at < UTC_TIMESTAMP()
     ORDER BY guest_expires_at ASC
     LIMIT ${safeLimit}`,
  );
  return rows.map(mapGuestRow);
}

/**
 * Supprime les comptes invités dont l'essai (guest_expires_at) est dépassé,
 * puis purge les sessions expirées (cookies kage_session orphelins).
 */
export async function purgeExpiredGuestAccounts({ batchSize = DEFAULT_BATCH_SIZE } = {}) {
  const deleted = [];
  const failed = [];

  let batch = await findExpiredGuestUsers(batchSize);
  while (batch.length) {
    const errorsBeforeBatch = failed.length;
    for (const user of batch) {
      try {
        if (await deleteExpiredGuest(user.id)) deleted.push(user.id);
      } catch (error) {
        failed.push({
          userId: user.id,
          username: user.username,
          error: error.message,
        });
      }
    }

    if (batch.length < batchSize || failed.length > errorsBeforeBatch) break;
    batch = await findExpiredGuestUsers(batchSize);
  }

  const sessionResult = await query('DELETE FROM user_sessions WHERE expires_at < UTC_TIMESTAMP()');

  return {
    purgedGuests: deleted.length,
    failedGuests: failed.length,
    failures: failed,
    expiredSessionsRemoved: sessionResult.affectedRows ?? 0,
  };
}
