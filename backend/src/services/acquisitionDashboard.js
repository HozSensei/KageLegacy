const minimum = 10;

export function summarizePermanentWeek(rows) {
  if (!rows.length || rows.some(row => Number(row.accounts) < minimum)) return null;

  const totals = { accounts: 0, character: 0, started: 0, victory: 0, defeat: 0, day1: 0, day7: 0 };
  for (const row of rows) {
    const count = Number(row.accounts);
    totals.accounts += count;
    for (const key of ['character', 'started', 'day1', 'day7']) {
      if (row[key]) totals[key] += count;
    }
    if (row.outcome) totals[row.outcome] += count;
  }
  return totals;
}

export async function sealAcquisitionDashboard(db) {
  let cursor;
  try {
    [[cursor]] = await db.execute(
      'SELECT DATE_FORMAT(next_week, \'%Y-%m-%d\') AS weekStart FROM acq_dashboard_cursor WHERE id = 1 FOR UPDATE',
    );
  } catch (error) {
    if (error.code === 'ER_NO_SUCH_TABLE') return;
    throw error;
  }
  const [[window]] = await db.execute(
    `SELECT ? <= UTC_DATE() - INTERVAL 28 DAY AS mature,
            ? <= UTC_DATE() - INTERVAL 29 DAY AS incomplete`,
    [cursor.weekStart, cursor.weekStart],
  );
  if (window.incomplete) {
    // A delayed purge may already have removed eligible source rows. Skip the gap.
    await db.execute(
      `UPDATE acq_dashboard_cursor SET next_week =
         UTC_DATE() - INTERVAL (28 + WEEKDAY(UTC_DATE()) - IF(WEEKDAY(UTC_DATE()) = 0, 0, 7)) DAY
       WHERE id = 1`,
    );
  } else if (window.mature) {
    const [rows] = await db.execute(
      `SELECT (c.owner_id IS NOT NULL) AS \`character\`, (s.owner_id IS NOT NULL) AS started,
              f.outcome, (d1.owner_id IS NOT NULL) AS day1, (d7.owner_id IS NOT NULL) AS day7,
              COUNT(*) AS accounts
         FROM acq_account a
         LEFT JOIN acq_business_event c ON c.owner_id = a.owner_id AND c.event_key = 'character_created'
           AND c.occurred_at >= a.first_observed_at AND c.occurred_at < a.first_observed_at + INTERVAL 7 DAY
         LEFT JOIN acq_business_event s ON s.owner_id = c.owner_id AND s.event_key = 'first_mission_started'
           AND s.occurred_at >= c.occurred_at AND s.occurred_at < c.occurred_at + INTERVAL 7 DAY
         LEFT JOIN acq_business_event f ON f.owner_id = s.owner_id AND f.event_key = 'first_mission_finished'
           AND f.occurred_at >= s.occurred_at AND f.occurred_at < s.occurred_at + INTERVAL 7 DAY
         LEFT JOIN acq_business_event d1 ON d1.owner_id = a.owner_id
           AND d1.event_key = CONCAT('active:', a.cohort_day + INTERVAL 1 DAY)
         LEFT JOIN acq_business_event d7 ON d7.owner_id = a.owner_id
           AND d7.event_key = CONCAT('active:', a.cohort_day + INTERVAL 7 DAY)
        WHERE a.cohort_day >= ? AND a.cohort_day < DATE_ADD(?, INTERVAL 7 DAY)
          AND a.created_kind = 'permanent'
        GROUP BY 1, 2, 3, 4, 5`,
      [cursor.weekStart, cursor.weekStart],
    );
    if (rows.length) {
      const metrics = summarizePermanentWeek(rows);
      await db.execute('INSERT INTO acq_permanent_week (week_start, metrics) VALUES (?, ?)', [
        cursor.weekStart, metrics && JSON.stringify(metrics),
      ]);
    }
    await db.execute('UPDATE acq_dashboard_cursor SET next_week = next_week + INTERVAL 7 DAY WHERE id = 1');
  }

  await db.execute('DELETE FROM acq_permanent_week WHERE week_start <= UTC_DATE() - INTERVAL 180 DAY');
}

export async function readAcquisitionDashboard(db, days) {
  const [[coverage]] = await db.execute(
    `SELECT DATE_FORMAT(UTC_DATE() - INTERVAL ? DAY, '%Y-%m-%d') AS start,
            DATE_FORMAT(UTC_DATE(), '%Y-%m-%d') AS end,
            DATE_FORMAT(g.sealed_through, '%Y-%m-%d') AS guestThrough,
            DATE_FORMAT(p.next_week, '%Y-%m-%d') AS nextWeek
       FROM acq_cohort_cursor g JOIN acq_dashboard_cursor p ON p.id = g.id WHERE g.id = 1`,
    [days],
  );
  const [permanent] = await db.execute(
    `SELECT DATE_FORMAT(week_start, '%Y-%m-%d') AS start, metrics
       FROM acq_permanent_week WHERE week_start >= ? AND week_start <= UTC_DATE() - INTERVAL 28 DAY ORDER BY week_start`,
    [coverage.start],
  );
  const [guest] = await db.execute(
    `SELECT DATE_FORMAT(cohort_day, '%Y-%m-%d') AS day, guests, converted
       FROM acq_guest_cohort WHERE cohort_day >= ? AND cohort_day <= ? AND guests - converted >= 10 AND converted >= 10 ORDER BY cohort_day`,
    [coverage.start, coverage.guestThrough],
  );
  return { coverage, permanent, guest };
}
