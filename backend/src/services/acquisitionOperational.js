const accountCte = `
  WITH accounts AS (
    SELECT a.first_observed_at AS created, a.initial_journey, a.created_kind AS kind,
      c.occurred_at AS character_at, s.occurred_at AS started_at, f.occurred_at AS finished_at,
      f.outcome, g.occurred_at AS converted_at,
      d1.owner_id IS NOT NULL AS day1, d7.owner_id IS NOT NULL AS day7
    FROM acq_account a
    LEFT JOIN acq_business_event c ON c.owner_id = a.owner_id AND c.event_key = 'character_created'
    LEFT JOIN acq_business_event s ON s.owner_id = a.owner_id AND s.event_key = 'first_mission_started'
    LEFT JOIN acq_business_event f ON f.owner_id = a.owner_id AND f.event_key = 'first_mission_finished'
    LEFT JOIN acq_business_event g ON g.owner_id = a.owner_id AND g.event_key = 'guest_converted'
    LEFT JOIN acq_business_event d1 ON d1.owner_id = a.owner_id AND d1.event_key = CONCAT('active:', a.cohort_day + INTERVAL 1 DAY)
    LEFT JOIN acq_business_event d7 ON d7.owner_id = a.owner_id AND d7.event_key = CONCAT('active:', a.cohort_day + INTERVAL 7 DAY)
    WHERE a.first_observed_at >= ? AND a.created_kind IS NOT NULL
    UNION ALL
    SELECT first_observed_at, initial_journey, 'guest', character_at, started_at, finished_at, outcome, NULL, 0, 0
    FROM acq_expired_activation WHERE first_observed_at >= ?
  )
`;

const filters = '(? IS NULL OR j.language = ?) AND (? IS NULL OR j.source = ?) AND (? IS NULL OR j.landing = ?)';
const date = column => `DATE_FORMAT(${column}, '%Y-%m-%d')`;

export async function readAcquisitionOperational(db, { days, language = null, source = null, landing = null }) {
  const [[range]] = await db.execute(
    `SELECT ${date('GREATEST(UTC_DATE() - INTERVAL ? DAY, UTC_DATE() - INTERVAL 28 DAY, DATE(observed_from))')} AS start,
       ${date('UTC_DATE()')} AS today, DATE_FORMAT(observed_from, '%Y-%m-%d %H:%i:%s.%f') AS observedFrom
       FROM acq_operational_start WHERE id = 1`, [days],
  );
  const start = range.start;
  const dimensions = [language, language, source, source, landing, landing];
  const [coverage] = await db.execute(
    `SELECT ${date('hour_start')} AS day, SUM(BIT_COUNT(minutes)) AS minutes, MAX(incomplete) AS incomplete
      FROM acq_operational_hour WHERE hour_start >= ? GROUP BY 1 ORDER BY 1`, [start],
  );
  const [[loss]] = await db.execute(
    `SELECT COUNT(*) AS gaps FROM acq_operational_hour
      WHERE hour_start >= UTC_DATE() - INTERVAL 28 DAY AND incomplete = TRUE`,
  );
  const [views] = await db.execute(
    `SELECT ${date('e.occurred_at')} AS day, COUNT(*) AS views
      FROM acq_public_event e JOIN acq_journey j ON e.journey_id = j.id
      WHERE e.occurred_at >= GREATEST(?, ?) AND j.started_at >= ? AND e.event_type = 'public_page_view'
        AND ${filters} GROUP BY 1 ORDER BY 1`, [start, range.observedFrom, range.observedFrom, ...dimensions],
  );
  const [accounts] = await db.execute(
    `${accountCte},
      steps AS (
        SELECT a.*, character_at >= created AND character_at < created + INTERVAL 7 DAY AS character_ok,
          started_at >= character_at AND started_at < character_at + INTERVAL 7 DAY AS started_ok,
          finished_at >= started_at AND finished_at < started_at + INTERVAL 7 DAY AS finished_ok
        FROM accounts a
      )
      SELECT ${date('a.created')} AS day, a.kind, COUNT(*) AS accounts,
        COUNT(CASE WHEN character_ok THEN 1 END) AS characters,
        COUNT(CASE WHEN character_ok AND started_ok THEN 1 END) AS started,
        COUNT(CASE WHEN character_ok AND started_ok AND finished_ok AND outcome = 'victory' THEN 1 END) AS victories,
        COUNT(CASE WHEN character_ok AND started_ok AND finished_ok AND outcome = 'defeat' THEN 1 END) AS defeats,
        COUNT(CASE WHEN converted_at >= created AND converted_at < created + INTERVAL 7 DAY THEN 1 END) AS converted,
        SUM(day1) AS day1, SUM(day7) AS day7,
        COUNT(CASE WHEN j.id IS NULL THEN 1 END) AS unattributed
      FROM steps a LEFT JOIN acq_journey j ON a.initial_journey = j.id
      WHERE ${filters} GROUP BY 1, 2 ORDER BY 1, 2`,
    [range.observedFrom, range.observedFrom, ...dimensions],
  );
  const [entries] = await db.execute(
    `${accountCte},
      clicks AS (
        SELECT j.id,
          COUNT(CASE WHEN e.event_type = 'guest_cta_click' THEN 1 END) AS guest_clicks,
          COUNT(CASE WHEN e.event_type = 'register_cta_click' THEN 1 END) AS register_clicks,
          COUNT(CASE WHEN e.event_type = 'resume_cta_click' THEN 1 END) AS resume_clicks,
          MIN(CASE WHEN e.event_type = 'guest_cta_click' THEN e.occurred_at END) AS guest_first,
          MIN(CASE WHEN e.event_type = 'register_cta_click' THEN e.occurred_at END) AS register_first
        FROM acq_journey j LEFT JOIN acq_public_event e ON e.journey_id = j.id
        WHERE j.started_at >= GREATEST(?, ?) AND e.occurred_at < j.started_at + INTERVAL 24 HOUR
        GROUP BY j.id
      )
      SELECT ${date('j.started_at')} AS day, j.language, j.landing, j.source,
        j.referring_domain AS domain, j.utm_source AS utmSource, j.utm_medium AS utmMedium,
        j.utm_campaign AS campaign, COUNT(*) AS journeys,
        SUM(COALESCE(c.guest_clicks, 0)) AS guestClicks, SUM(COALESCE(c.register_clicks, 0)) AS registerClicks,
        SUM(COALESCE(c.resume_clicks, 0)) AS resumeClicks,
        COUNT(CASE WHEN c.guest_first IS NOT NULL THEN 1 END) AS guestClicked,
        COUNT(CASE WHEN c.register_first IS NOT NULL THEN 1 END) AS registerClicked,
        COUNT(CASE WHEN a.created < j.started_at + INTERVAL 24 HOUR THEN 1 END) AS attributed,
        COUNT(CASE WHEN a.kind = 'guest' AND a.created >= c.guest_first
          AND a.created < j.started_at + INTERVAL 24 HOUR THEN 1 END) AS guestAfter,
        COUNT(CASE WHEN a.kind = 'permanent' AND a.created >= c.register_first
          AND a.created < j.started_at + INTERVAL 24 HOUR THEN 1 END) AS registerAfter
      FROM acq_journey j LEFT JOIN clicks c ON c.id = j.id
      LEFT JOIN accounts a ON a.initial_journey = j.id
      WHERE j.started_at >= GREATEST(?, ?) AND ${filters}
      GROUP BY 1, 2, 3, 4, 5, 6, 7, 8 ORDER BY 1`,
    [range.observedFrom, range.observedFrom, start, range.observedFrom, start, range.observedFrom, ...dimensions],
  );
  const [history] = await db.execute(
    `SELECT ${date('week_start')} AS start, views, journeys FROM acq_public_week
      WHERE week_start >= UTC_DATE() - INTERVAL ? DAY
        AND week_start < DATE_SUB(?, INTERVAL 6 DAY) ORDER BY week_start`, [days, start],
  );
  const reliable = new Set(coverage.filter(row => Number(row.minutes) === 1440 && !row.incomplete).map(row => row.day));
  const matureEntries = new Set([...reliable].filter(day => completeWindow(day, 1, reliable)));
  return {
    ...range, views, accounts: accounts.filter(row => row.day >= start), coverage, history,
    entries: groupEntries(entries, ['day'], matureEntries),
    sources: groupEntries(entries, ['source'], matureEntries),
    domains: groupEntries(entries.filter(row => row.domain), ['domain'], matureEntries).filter(row => row.journeys >= 10),
    pages: groupEntries(entries, ['landing', 'language'], matureEntries),
    campaigns: groupEntries(entries.filter(row => row.campaign), ['utmSource', 'utmMedium', 'campaign'], matureEntries),
    incomplete: Boolean(loss.gaps),
  };
}

function completeWindow(day, followingDays, reliable) {
  const date = new Date(day);
  for (let offset = 0; offset <= followingDays; offset++) {
    if (!reliable.has(date.toISOString().slice(0, 10))) return false;
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return true;
}

function groupEntries(entries, dimensions, mature) {
  const groups = new Map();
  const metrics = ['journeys', 'attributed', 'guestClicks', 'registerClicks', 'resumeClicks',
    'guestClicked', 'registerClicked', 'guestAfter', 'registerAfter'];
  for (const entry of entries) {
    const group = Object.fromEntries(dimensions.map(key => [key, entry[key]]));
    const key = JSON.stringify(group);
    if (!groups.has(key)) {
      groups.set(key, { ...group, ...Object.fromEntries(metrics.map(metric => [metric, 0])),
        matureJourneys: 0, matureAttributed: 0, matureGuestClicked: 0, matureRegisterClicked: 0,
        matureGuestAfter: 0, matureRegisterAfter: 0 });
    }
    const totals = groups.get(key);
    for (const metric of metrics) totals[metric] += Number(entry[metric]);
    if (mature.has(entry.day)) {
      for (const metric of ['journeys', 'attributed', 'guestClicked', 'registerClicked', 'guestAfter', 'registerAfter']) {
        totals[`mature${  metric[0].toUpperCase()  }${metric.slice(1)}`] += Number(entry[metric]);
      }
    }
  }
  return [...groups.values()].sort((a, b) => b.journeys - a.journeys);
}
