CREATE TABLE IF NOT EXISTS acq_browser (
  token_hash BINARY(32) PRIMARY KEY,
  owner_id INT UNSIGNED NULL,
  version SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  granted_at DATETIME(6) NOT NULL,
  INDEX (granted_at),
  FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS acq_journey (
  id BINARY(16) PRIMARY KEY,
  browser_hash BINARY(32) NOT NULL,
  started_at DATETIME(6) NOT NULL,
  last_seen_at DATETIME(6) NOT NULL,
  landing VARCHAR(64) NOT NULL,
  language CHAR(2) NOT NULL,
  source ENUM('campaign','organic','referral','direct_or_unknown') NOT NULL,
  referring_domain VARCHAR(64) NULL,
  utm_source VARCHAR(48) NULL,
  utm_medium VARCHAR(48) NULL,
  utm_campaign VARCHAR(48) NULL,
  claimed BOOLEAN NOT NULL DEFAULT FALSE,
  INDEX (browser_hash, started_at),
  FOREIGN KEY (browser_hash) REFERENCES acq_browser (token_hash) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS acq_public_event (
  browser_hash BINARY(32) NOT NULL,
  event_key CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  journey_id BINARY(16) NOT NULL,
  event_type ENUM('public_page_view','guest_cta_click','register_cta_click','resume_cta_click') NOT NULL,
  page VARCHAR(64) NOT NULL,
  occurred_at DATETIME(6) NOT NULL,
  PRIMARY KEY (browser_hash, event_key),
  FOREIGN KEY (journey_id) REFERENCES acq_journey (id) ON DELETE CASCADE,
  FOREIGN KEY (browser_hash) REFERENCES acq_browser (token_hash) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS acq_account (
  owner_id INT UNSIGNED PRIMARY KEY,
  first_observed_at DATETIME(6) NOT NULL,
  created_kind ENUM('guest','permanent') NULL,
  cohort_day DATE NULL,
  -- The initial journey is never reassigned. Its UUID expires with the source data.
  initial_journey BINARY(16) NULL,
  first_run_hash BINARY(32) NULL,
  first_run_mode ENUM('solo','coop') NULL,
  INDEX (cohort_day),
  INDEX (first_observed_at),
  FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (initial_journey) REFERENCES acq_journey (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS acq_business_event (
  owner_id INT UNSIGNED NOT NULL,
  event_key VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  event_type ENUM('session_resumed','guest_created','permanent_created','guest_converted',
    'character_created','first_mission_started','first_mission_finished','active_day') NOT NULL,
  occurred_at DATETIME(6) NOT NULL,
  outcome ENUM('victory','defeat') NULL,
  PRIMARY KEY (owner_id, event_key),
  INDEX (occurred_at),
  FOREIGN KEY (owner_id) REFERENCES acq_account (owner_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Restricted working totals only. No identifiers or publication path.
CREATE TABLE IF NOT EXISTS acq_guest_expiry_totals (
  cohort_day DATE PRIMARY KEY,
  expired_guests INT UNSIGNED NOT NULL
) ENGINE=InnoDB;

-- Frozen once, with no source, device or other segment for reconstruction.
CREATE TABLE IF NOT EXISTS acq_guest_cohort (
  cohort_day DATE PRIMARY KEY,
  guests INT UNSIGNED NOT NULL,
  converted INT UNSIGNED NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS acq_cohort_cursor (
  id TINYINT UNSIGNED PRIMARY KEY,
  sealed_through DATE NOT NULL
) ENGINE=InnoDB;

INSERT IGNORE INTO acq_cohort_cursor (id, sealed_through)
VALUES (1, UTC_DATE() - INTERVAL 8 DAY);
