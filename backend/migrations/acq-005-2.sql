CREATE TABLE IF NOT EXISTS analytics_consent (
  token_hash BINARY(32) PRIMARY KEY,
  -- Used only for authorization and deletion. Exported events use token_hash.
  owner_id INT UNSIGNED NULL UNIQUE,
  version SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  granted_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  last_public_at DATETIME(6) NULL,
  landing VARCHAR(64) NULL,
  language CHAR(2) NULL,
  source ENUM('campaign','organic','referral','direct_or_unknown') NULL,
  referring_domain VARCHAR(64) NULL,
  utm_source VARCHAR(48) NULL,
  utm_medium VARCHAR(48) NULL,
  utm_campaign VARCHAR(48) NULL,
  account_attributed BOOLEAN NOT NULL DEFAULT FALSE,
  first_run_hash BINARY(32) NULL,
  first_run_mode ENUM('solo','coop') NULL,
  INDEX analytics_consent_granted (granted_at),
  FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS analytics_event (
  token_hash BINARY(32) NOT NULL,
  event_key VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  event_type ENUM('public_page_view','guest_cta_click','register_cta_click',
    'resume_cta_click','session_resumed','guest_created','permanent_created','guest_converted',
    'character_created','first_mission_started','first_mission_finished','active_day') NOT NULL,
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  page VARCHAR(64) NULL,
  outcome ENUM('victory','defeat') NULL,
  PRIMARY KEY (token_hash, event_key),
  INDEX analytics_event_occurred (occurred_at),
  FOREIGN KEY (token_hash) REFERENCES analytics_consent (token_hash) ON DELETE CASCADE
) ENGINE=InnoDB;
