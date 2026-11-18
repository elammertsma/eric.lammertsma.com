// Refreshes src/data/njt-mau.json from PostHog before a build: NJT Tracker's monthly active users
// (unique $pageview visitors over a rolling 30 days), one value per day from launch to yesterday,
// and its users since launch (unique people who viewed a page: $pageview, or seo_page_viewed from
// its SEO station and route pages, which reaches people $pageview misses; bots excluded).
// It also refreshes the figures the resume quotes (scripts/build-resume.mjs), on their own: the
// average session and bounce rate of the last 30 days, and the visits of the best full week.
// The deploy runs every day (.github/workflows/refresh.yml), so the live site follows PostHog.
//
// Needs POSTHOG_API_KEY, a personal API key with read access to the project's insights/queries.
// Without it the committed snapshot is used unchanged, so a build never fails for lack of the key.
// Optional: POSTHOG_PROJECT_ID (default 485182) and POSTHOG_HOST (default https://us.posthog.com).
import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../src/data/njt-mau.json', import.meta.url);
const key = process.env.POSTHOG_API_KEY;
const projectId = process.env.POSTHOG_PROJECT_ID ?? '485182';
const host = (process.env.POSTHOG_HOST ?? 'https://us.posthog.com').replace(/\/$/, '');
const FROM = '2026-07-01'; // the launch

/** Yesterday as YYYY-MM-DD in the project's timezone (America/New_York). */
function yesterday() {
  const now = new Date();
  const ny = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' }));
  ny.setDate(ny.getDate() - 1);
  const y = ny.getFullYear();
  const m = String(ny.getMonth() + 1).padStart(2, '0');
  const d = String(ny.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

if (!key) {
  console.log(
    'fetch-mau: POSTHOG_API_KEY not set, keeping the committed snapshot in src/data/njt-mau.json',
  );
  process.exit(0);
}

const to = yesterday();
const dateRange = { date_from: FROM, date_to: to };
const mauQuery = {
  kind: 'TrendsQuery',
  series: [{ kind: 'EventsNode', event: '$pageview', math: 'monthly_active' }],
  dateRange,
  interval: 'day',
  filterTestAccounts: true,
};
// one number: unique people over the whole range, as PostHog's bold-number view totals it
const totalQuery = {
  kind: 'TrendsQuery',
  series: [
    {
      kind: 'GroupNode',
      operator: 'OR',
      math: 'dau',
      nodes: [
        { kind: 'EventsNode', event: '$pageview', math: 'dau' },
        { kind: 'EventsNode', event: 'seo_page_viewed', math: 'dau' },
      ],
    },
  ],
  properties: [{ key: '$virt_traffic_type', operator: 'exact', type: 'event', value: ['Regular'] }],
  dateRange,
  interval: 'month',
  filterTestAccounts: true,
  trendsFilter: { display: 'BoldNumber' },
};

/** Runs one query against the project and returns its first result. */
async function run(query) {
  const res = await fetch(`${host}/api/projects/${projectId}/query/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
  const json = await res.json();
  return json?.results?.[0];
}

try {
  const [series, totalResult] = await Promise.all([run(mauQuery), run(totalQuery)]);
  const values = series?.data;
  const days = series?.days;
  if (
    !Array.isArray(values) ||
    !Array.isArray(days) ||
    values.length < 30 ||
    values.length !== days.length
  ) {
    throw new Error('unexpected response shape');
  }
  if (!values.every((v) => Number.isFinite(v))) throw new Error('non-numeric values');
  const total = totalResult?.aggregated_value;
  // everyone active in the last 30 days is among everyone since launch
  if (!Number.isFinite(total) || total < values.at(-1)) throw new Error('unexpected total');
  const current = JSON.parse(await readFile(FILE, 'utf8'));
  const next = {
    ...current,
    from: days[0].slice(0, 10),
    to: days[days.length - 1].slice(0, 10),
    fetched: new Date().toISOString().slice(0, 10),
    values: values.map((v) => Math.round(v)),
    total: { ...current.total, value: Math.round(total) },
  };
  await writeFile(FILE, JSON.stringify(next, null, 2) + '\n');
  console.log(
    `fetch-mau: ${next.values.length} days from ${next.from} to ${next.to}, last value ${next.values.at(-1)}, ${next.total.value} users since launch`,
  );
} catch (err) {
  // a failed refresh is not a failed build: the snapshot stays
  console.warn(
    `fetch-mau: refresh failed (${err instanceof Error ? err.message : String(err)}), keeping the snapshot`,
  );
}

// ---- the resume's figures ------------------------------------------------------------------------
// The definitions the designed resume's own figures came from: web analytics' average session
// (6m 10s) and bounce rate (26%) for its "3.5×" tile, and visits per week, Monday to Sunday (95 in
// the week of the launch, 2,964 eleven weeks on), for its "31×" tile. The best full week is
// quoted, so a quiet holiday week doesn't shrink the resume.

/** `n` days before a YYYY-MM-DD date. */
function daysBefore(date, n) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

/** Runs one query against the project and returns all its results. */
async function results(query) {
  const res = await fetch(`${host}/api/projects/${projectId}/query/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) {
    // PostHog says what it didn't accept; without it a 400 can't be told from another
    const detail = (await res.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    throw new Error(`${query.kind}: HTTP ${res.status} ${res.statusText} ${detail}`.trim());
  }
  return (await res.json())?.results;
}

/** The resume's first counted week, and its visits in the last week the designed resume charted. */
const FIRST_WEEK = '2026-06-29';
const DESIGNED_PEAK = 2964;

try {
  const [overview, weeks] = await Promise.all([
    results({
      kind: 'WebOverviewQuery',
      dateRange: { date_from: daysBefore(to, 29), date_to: to },
      properties: [],
      filterTestAccounts: true,
    }),
    results({
      kind: 'HogQLQuery',
      query: `SELECT toString(toDate(toStartOfWeek(timestamp, 1))) AS week, uniq(properties.$session_id) AS visits
              FROM events
              WHERE event IN ('$pageview', '$screen')
                AND timestamp >= '${FIRST_WEEK}' AND timestamp < toStartOfWeek(now(), 1)
                AND {filters}
              GROUP BY week ORDER BY week LIMIT 1000`,
      filters: { filterTestAccounts: true },
    }),
  ]);
  const metric = (name) => overview?.find?.((r) => r.key === name)?.value;
  const seconds = metric('session duration');
  const bouncePct = metric('bounce rate');
  if (!(seconds > 30 && seconds < 3600)) throw new Error('unexpected session duration');
  if (!(bouncePct > 0 && bouncePct < 100)) throw new Error('unexpected bounce rate');
  if (!Array.isArray(weeks) || weeks.length < 11) throw new Error('unexpected weekly visits');
  const best = weeks.reduce((a, b) => (b[1] > a[1] ? b : a));
  const [week, visits] = best;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || !(visits >= DESIGNED_PEAK)) {
    throw new Error('unexpected best week');
  }
  const current = JSON.parse(await readFile(FILE, 'utf8'));
  const next = {
    ...current,
    resume: {
      ...current.resume,
      session: { seconds: Math.round(seconds), bouncePct: Math.round(bouncePct) },
      visits: { value: Math.round(visits), week },
    },
  };
  await writeFile(FILE, JSON.stringify(next, null, 2) + '\n');
  console.log(
    `fetch-mau: resume figures: ${next.resume.session.seconds}s sessions, ${next.resume.session.bouncePct}% bounce, ${next.resume.visits.value} visits in the week of ${week}`,
  );
} catch (err) {
  console.warn(
    `fetch-mau: resume figures not refreshed (${err instanceof Error ? err.message : String(err)}), keeping the snapshot's`,
  );
}
