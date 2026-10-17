// Refreshes src/data/njt-mau.json from PostHog before a build: NJT Tracker's monthly active users
// (unique $pageview visitors over a rolling 30 days), one value per day from launch to yesterday.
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
const body = {
  query: {
    kind: 'TrendsQuery',
    series: [{ kind: 'EventsNode', event: '$pageview', math: 'monthly_active' }],
    dateRange: { date_from: FROM, date_to: to },
    interval: 'day',
    filterTestAccounts: true,
  },
};

try {
  const res = await fetch(`${host}/api/projects/${projectId}/query/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
  const json = await res.json();
  const series = json?.results?.[0];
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
  const current = JSON.parse(await readFile(FILE, 'utf8'));
  const next = {
    ...current,
    from: days[0].slice(0, 10),
    to: days[days.length - 1].slice(0, 10),
    fetched: new Date().toISOString().slice(0, 10),
    values: values.map((v) => Math.round(v)),
  };
  await writeFile(FILE, JSON.stringify(next, null, 2) + '\n');
  console.log(
    `fetch-mau: ${next.values.length} days from ${next.from} to ${next.to}, last value ${next.values.at(-1)}`,
  );
} catch (err) {
  // a failed refresh is not a failed build: the snapshot stays
  console.warn(
    `fetch-mau: refresh failed (${err instanceof Error ? err.message : String(err)}), keeping the snapshot`,
  );
}
