// One bit per minute. Gaps survive restarts, including a process that never
// managed to contact MySQL. Losses invalidate every retained operational cohort.
export async function recordCoverage(db, { incomplete = false } = {}) {
  await db.execute(
    `INSERT INTO acq_operational_hour (hour_start, minutes, incomplete)
     VALUES (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%d %H:00:00'),
       IF(?, 0, CAST(1 AS UNSIGNED) << MINUTE(UTC_TIMESTAMP())), ?)
     ON DUPLICATE KEY UPDATE minutes = minutes | VALUES(minutes),
       incomplete = incomplete OR VALUES(incomplete)`, [incomplete, incomplete],
  );
}
