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
    // A late loss can affect source rows after the cohort's observation window.
    const [[loss]] = await db.execute(
      'SELECT EXISTS (SELECT 1 FROM acq_operational_hour WHERE hour_start >= ? AND incomplete) AS detected',
      [cursor.weekStart],
    );
    if (!loss.detected) await sealWeek(db, cursor.weekStart);
    await db.execute('UPDATE acq_dashboard_cursor SET next_week = next_week + INTERVAL 7 DAY WHERE id = 1');
  }

  try {
    await db.execute('DELETE FROM acq_public_week WHERE week_start <= UTC_DATE() - INTERVAL 180 DAY');
  } catch (error) {
    if (error.code !== 'ER_NO_SUCH_TABLE') throw error;
  }
  await db.execute('DELETE FROM acq_permanent_week WHERE week_start <= UTC_DATE() - INTERVAL 180 DAY');
}

async function sealWeek(db, start) {
  await sealPublicWeek(db, start);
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
    [start, start],
  );
  if (!rows.length) return;
  const metrics = summarizePermanentWeek(rows);
  await db.execute('INSERT INTO acq_permanent_week (week_start, metrics) VALUES (?, ?)', [
    start, metrics && JSON.stringify(metrics),
  ]);
}

export async function readAcquisitionDashboard(db, days, operationalStart) {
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
       FROM acq_permanent_week WHERE week_start >= ? AND week_start < DATE_SUB(?, INTERVAL 6 DAY)
         AND (SELECT COUNT(*) FROM acq_operational_hour
          WHERE hour_start >= week_start AND hour_start < DATE_ADD(week_start, INTERVAL 28 DAY)
            AND BIT_COUNT(minutes) = 60 AND incomplete = FALSE) = 672
       ORDER BY week_start`,
    [coverage.start, operationalStart],
  );
  const [guest] = await db.execute(
    `SELECT DATE_FORMAT(cohort_day, '%Y-%m-%d') AS day, guests, converted
       FROM acq_guest_cohort WHERE cohort_day >= ? AND cohort_day <= ? AND cohort_day < ?
         AND guests - converted >= 10 AND converted >= 10
         AND (SELECT COUNT(*) FROM acq_operational_hour
           WHERE hour_start >= cohort_day AND hour_start < DATE_ADD(cohort_day, INTERVAL 8 DAY)
             AND BIT_COUNT(minutes) = 60 AND incomplete = FALSE) = 192
       ORDER BY cohort_day`,
    [coverage.start, coverage.guestThrough, operationalStart],
  );
  return { coverage, permanent, guest };
}

async function sealPublicWeek(db, start) {
  try {
    await db.execute(
      `INSERT INTO acq_public_week (week_start, views, journeys)
       WITH contributions AS (
         SELECT j.browser_hash, COUNT(*) AS views, 0 AS journeys
           FROM acq_public_event e JOIN acq_journey j ON j.id = e.journey_id
          WHERE j.started_at >= (SELECT observed_from FROM acq_operational_start WHERE id = 1)
            AND e.event_type = 'public_page_view' AND e.occurred_at >= ? AND e.occurred_at < DATE_ADD(?, INTERVAL 7 DAY)
          GROUP BY j.browser_hash
         UNION ALL
         SELECT browser_hash, 0, COUNT(*)
           FROM acq_journey WHERE started_at >= ? AND started_at < DATE_ADD(?, INTERVAL 7 DAY)
          GROUP BY browser_hash
       )
       SELECT ?, SUM(views), SUM(journeys) FROM contributions
       WHERE (SELECT observed_from FROM acq_operational_start WHERE id = 1) <= ?
         AND (SELECT COUNT(*) FROM acq_operational_hour
              WHERE hour_start >= ? AND hour_start < DATE_ADD(?, INTERVAL 7 DAY)
                AND BIT_COUNT(minutes) = 60 AND incomplete = FALSE) = 168
       HAVING SUM(views > 0) >= 10 AND SUM(journeys > 0) >= 10
          AND MAX(views) * 2 <= SUM(views) AND MAX(journeys) * 2 <= SUM(journeys)`,
      Array(8).fill(start),
    );
  } catch (error) {
    if (error.code !== 'ER_NO_SUCH_TABLE') throw error;
  }
}
