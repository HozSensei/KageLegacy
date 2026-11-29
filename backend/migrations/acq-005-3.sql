CREATE TABLE IF NOT EXISTS acq_dashboard_cursor (
  id TINYINT UNSIGNED PRIMARY KEY,
  next_week DATE NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS acq_permanent_week (
  week_start DATE PRIMARY KEY,
  metrics JSON NULL
) ENGINE=InnoDB;

INSERT IGNORE INTO acq_dashboard_cursor (id, next_week)
VALUES (1, UTC_DATE() + INTERVAL (7 - WEEKDAY(UTC_DATE())) DAY);
