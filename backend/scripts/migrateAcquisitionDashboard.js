import { readFile } from 'node:fs/promises';
import pool, { query } from '../src/config/database.js';

try {
  const sql = await readFile(new URL('../migrations/acq-005-3.sql', import.meta.url), 'utf8');
  for (const statement of sql.split(';').filter(part => part.trim())) {
    await query(statement);
  }
} finally {
  await pool.end();
}
