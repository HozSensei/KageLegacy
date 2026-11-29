import { readFile } from 'node:fs/promises';
import pool, { query } from '../src/config/database.js';

try {
  for (const file of ['acq-005-3.sql', 'acq-005-3-operational.sql']) {
    const sql = await readFile(new URL(`../migrations/${file}`, import.meta.url), 'utf8');
    for (const statement of sql.split(';').filter(part => part.trim())) {
      await query(statement);
    }
  }
  for (const [table, index, column] of [
    ['acq_journey', 'acq_journey_started', 'started_at'],
    ['acq_journey', 'acq_journey_last_seen', 'last_seen_at'],
    ['acq_public_event', 'acq_public_event_occurred', 'occurred_at'],
  ]) {
    const [existing] = await query(
      'SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?',
      [table, index],
    );
    if (!existing) {
      try {
        await query(`CREATE INDEX ${index} ON ${table} (${column})`);
      } catch (error) {
        if (error.code !== 'ER_DUP_KEYNAME') throw error;
      }
    }
  }
} finally {
  await pool.end();
}
