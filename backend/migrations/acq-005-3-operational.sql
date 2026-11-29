CREATE TABLE IF NOT EXISTS acq_operational_hour (
  hour_start DATETIME PRIMARY KEY,
  minutes BIGINT UNSIGNED NOT NULL DEFAULT 0,
  incomplete BOOLEAN NOT NULL DEFAULT FALSE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS acq_expired_activation (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  first_observed_at DATETIME(6) NOT NULL,
  initial_journey BINARY(16) NULL,
  browser_hash BINARY(32) NOT NULL,
  character_at DATETIME(6) NULL,
  started_at DATETIME(6) NULL,
  finished_at DATETIME(6) NULL,
  outcome ENUM('victory','defeat') NULL,
  INDEX (first_observed_at),
  FOREIGN KEY (initial_journey) REFERENCES acq_journey (id) ON DELETE CASCADE,
  FOREIGN KEY (browser_hash) REFERENCES acq_browser (token_hash) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS acq_operational_start (
  id TINYINT UNSIGNED PRIMARY KEY,
  observed_from DATETIME(6) NOT NULL
) ENGINE=InnoDB;

INSERT IGNORE INTO acq_operational_start VALUES (1, UTC_TIMESTAMP(6));

CREATE TABLE IF NOT EXISTS acq_creation_consent (
  owner_id INT UNSIGNED PRIMARY KEY,
  browser_hash BINARY(32) NOT NULL,
  FOREIGN KEY (owner_id) REFERENCES acq_account (owner_id) ON DELETE CASCADE,
  FOREIGN KEY (browser_hash) REFERENCES acq_browser (token_hash) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS acq_public_week (
  week_start DATE PRIMARY KEY,
  views INT UNSIGNED NOT NULL,
  journeys INT UNSIGNED NOT NULL
) ENGINE=InnoDB;
