/**
 * Everything the homepage says, in one typed place: the identity, the numbers, the experience
 * ledger, the two ways to work together, NJT Tracker and the personal note. Numbers come from the
 * 2026 resume and NJT Tracker's analytics; the live figures from PostHog (scripts/fetch-mau.mjs).
 */

import mau from '@/data/njt-mau.json';

/**
 * NJT Tracker's monthly active users, one value per day, as exported from PostHog (unique visitors
 * over a rolling 30 days). `from` and `to` are ISO dates; `values[i]` is the day `i` days after `from`.
 * `total` is everyone who has used it up to `to`: unique people who sent any event, test accounts
 * excluded, PostHog's "Total unique users" (scripts/fetch-mau.mjs). `resume` holds the figures the resume
 * quotes, refreshed with the rest: the average session and bounce rate of the last 30 days, and the
 * visits of the best full week.
 */
export interface MauSeries {
  metric: string;
  unit: string;
  source: string;
  from: string;
  to: string;
  fetched: string;
  values: number[];
  total: { metric: string; source: string; value: number };
  resume: {
    source: string;
    session: { seconds: number; bouncePct: number };
    visits: { value: number; week: string };
  };
}

const series: MauSeries = mau;

/** One day of the constellation: the ISO date, its short label ("Jul 1") and the users that day. */
export interface DailyPoint {
  date: string;
  label: string;
  value: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const daysIn = (year: number, month: number): number => {
  if (month === 2) return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
};

/**
 * The series as one point per day, counted from `from` with a month table, so the dates never pass
 * through a Date and its time zone.
 */
function dailyFrom({ from, values }: MauSeries): DailyPoint[] {
  const [y, m, d] = from.split('-').map((part) => parseInt(part, 10));
  let year = y ?? 2026;
  let month = m ?? 1;
  let day = d ?? 1;
  const out: DailyPoint[] = [];
  for (const value of values) {
    const mm = String(month).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    out.push({ date: `${year}-${mm}-${dd}`, label: `${MONTHS[month - 1] ?? ''} ${day}`, value });
    day += 1;
    if (day > daysIn(year, month)) {
      day = 1;
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }
  }
  return out;
}

/** NJT Tracker's monthly active users per day, and its launch day and latest day, which the page quotes. */
const njtDaily = dailyFrom(series);
const njtFirst: DailyPoint = njtDaily[0] ?? { date: series.from, label: '', value: 0 };
const njtLast: DailyPoint = njtDaily[njtDaily.length - 1] ?? njtFirst;

/** The fewest days between the constellation's last star and the 1st or 16th before it (see `njt.points`). */
const POINT_GAP = 6;

/** A count as the page writes it: 11,384. */
const count = (v: number): string => v.toLocaleString('en-US');
/** a duration as the resume writes it: 370 s is "6m 10s" */
const minSec = (s: number): string => `${Math.floor(s / 60)}m ${pad2(s % 60)}s`;
const pad2 = (v: number): string => String(v).padStart(2, '0');

/** One bar of the session chart: whose sessions, and their average length in seconds. */
export interface SessionBar {
  label: string;
  secs: number;
  /** the length as the resume writes it */
  text: string;
}
/**
 * NJT Tracker's average session beside transit sites'. Ours is the figure the resume's session tile
 * shows, from the same data, so the two always agree; theirs is the resume's benchmark, 1m 45s.
 */
const sessOurs = Math.round(series.resume.session.seconds);
const sessTheirs = 105;

/**
 * The Growth & SEO bullet's figures, worked out as the resume's own (scripts/build-resume.mjs) so the
 * two read the same: users since launch to the nearest thousand, and months since launch to the
 * nearest half, written 4.5.
 */
const resumeUsers = count(Math.round(series.total.value / 1000) * 1000);
const resumeMonths = String(
  Math.round((Date.parse(series.to) - Date.parse(series.from)) / 86_400_000 / (30.44 / 2)) / 2,
);

/** A span of days in months, to the nearest half: 3½. */
function halfMonths(days: number): string {
  const halves = Math.round(days / (30.44 / 2));
  const whole = Math.floor(halves / 2);
  return halves % 2 ? `${whole || ''}½` : String(whole);
}

/**
 * The latest resume PDF, which scripts/build-resume.mjs writes before every build with NJT
 * Tracker's current figures and the day's date in its name. Until a first build has made it (a
 * bare type-check, say), the link is /resume, the address that always leads to the latest.
 */
interface ResumeFile {
  href: string;
  filename: string;
  date: string;
}
const resumeFile: ResumeFile = Object.values(
  import.meta.glob<ResumeFile>('./resume.generated.json', { eager: true, import: 'default' }),
)[0] ?? { href: '/resume', filename: 'Eric-Lammertsma.pdf', date: '' };
/** Where the latest resume is, for /resume. */
export const resumeHref = resumeFile.href;

export interface Identity {
  name: string;
  role: string;
  place: string;
  summary: string;
  email: string;
  linkedin: string;
  resume: { href: string; filename: string };
  site: string;
}

export const identity: Identity = {
  name: 'Eric Lammertsma',
  role: 'Head of Product · Product-led growth · AI-native',
  place: 'New York area',
  summary:
    "I'm a product leader with 15+ years of experience, two acquired startups and run teams of up to 18. A scientist by training, I know that the key to a successful product is talking to users early and often and running product like a lab: sharp hypotheses, hard evidence, fast iteration.",
  email: 'e.lammertsma@gmail.com',
  linkedin: 'https://www.linkedin.com/in/ericlammertsma',
  resume: { href: resumeFile.href, filename: resumeFile.filename },
  site: 'https://eric.lammertsma.com',
};

/** A dot-matrix numeral on the dusk panel. `text` only uses glyphs the dot font has. */
export interface Numeral {
  text: string;
  label: string;
  caption: string;
}

export const numerals: Numeral[] = [
  { text: '15+', label: 'years in product', caption: 'two-time founder, then Head of Product' },
  { text: '15M+', label: 'monthly users', caption: 'Parkmobile, from 10K in two years' },
  // NJT Tracker's riders since launch, in thousands, and how long it took: from its data, which the daily deploy
  // refreshes, so the headline moves with the chart
  {
    text: `${Math.floor(series.total.value / 1000)}K+`,
    label: `riders in ${halfMonths(njtDaily.length - 1)} months`,
    caption: 'NJT Tracker, built solo, $0 on marketing',
  },
];

/** One bullet of the ledger: a bold orange lead-in and the rest of the sentence. */
export interface Bullet {
  lead: string;
  text: string;
}

export interface Entry {
  company: string;
  role: string;
  dates: string;
  place: string;
  /** One figure per role as a note in the margin: the value, its caption and, when it has one, its source. */
  figure: { value: string; caption: string; source?: string };
  summary: string;
  bullets: Bullet[];
}

export const entries: Entry[] = [
  {
    company: 'Independent',
    role: 'Head of Product & Product Coach',
    dates: 'Aug 2022 – Present',
    place: 'New York area',
    figure: { value: '7x', caption: 'cloud users in 6 weeks', source: 'SurfSense' },
    summary:
      'Coaching PMs and founders on discovery, PLG and AI product work, and stepping in as fractional Head of Product.',
    bullets: [
      {
        lead: 'SurfSense,',
        text: 'AI startup building an open-core NotebookLM competitor (fractional Head of Product): in the first 6 weeks, grew cloud users 7x and open-source downloads 10x, and lifted weekly retention from 1.1% to 13.7%.',
      },
      {
        lead: 'Docfield,',
        text: 'B2B SaaS for contract lifecycle management (Head of Product): used product discovery to grow the viable market 10x without new features, and adapted go-to-market for new markets to grow pilot customers 400%.',
      },
    ],
  },
  {
    company: 'Tilig',
    role: 'Head of Product',
    dates: 'Feb 2021 – Mar 2022',
    place: 'San Francisco (remote)',
    figure: { value: '99.5%', caption: 'stability, from 92%' },
    summary: 'Free password manager that makes security simple for everyone (B2C, web and mobile).',
    bullets: [
      {
        lead: 'Relaunched',
        text: 'the product around product-led growth: installs up 2,500%, rating 2 → 4.5+ stars, retention 2% → 7%.',
      },
      {
        lead: 'Raised',
        text: 'app stability from 92% to 99.5% and cut support tickets below 0.1% of DAU through data-driven UX fixes.',
      },
      {
        lead: 'Led',
        text: '3 remote teams, 12 people in total, across the US, Europe and Africa, with zero turnover.',
      },
    ],
  },
  {
    company: 'Pixplicity',
    role: 'Co-founder & CEO, then Head of Product',
    dates: 'Aug 2010 – Feb 2021',
    place: 'Utrecht & NYC',
    figure: { value: '50+', caption: 'products for BMW, Google, Nike' },
    summary:
      'Product design and development studio for mobile, wearables, hardware and AI, serving BMW, Google, Nestlé, Beyoncé, IBM and Nike. Led a team of 18 plus contractors, and launched and built the New York office. Acquired 2020.',
    bullets: [
      {
        lead: 'Rebuilt',
        text: "Parkmobile's app portfolio from survey and usability research and introduced product-led growth: rating from 2.2 to 4.4 stars, and monthly active users from 10K to 15M+ in two years.",
      },
      {
        lead: 'Conceived,',
        text: 'pitched and led an ML platform for BMW that predicts per-driver maintenance schedules from demographic, financial and service-history data, plus a connected-car app to bring customers back to dealer service.',
      },
      {
        lead: 'Led',
        text: '0→1 launches of custom Android tablets and of smartwatches for Movado BOLD, Hugo Boss and Tommy Hilfiger.',
      },
      {
        lead: 'Grew',
        text: 'revenue 40% in 2016 by moving early into IoT, wearables and AI/ML. Won a Clio Award for Product Design and the IBM Innovation Award.',
      },
    ],
  },
  {
    company: 'CrimsonBase',
    role: 'Co-founder & CEO',
    dates: 'Jun 2008 – Aug 2011',
    place: 'Utrecht',
    figure: { value: '200+', caption: 'labs in 80+ countries' },
    summary:
      'Genetics software (B2B2C SaaS), founded to fix the tools I needed as a researcher. Acquired 2011.',
    bullets: [
      {
        lead: 'Launched',
        text: 'user-friendly genetics software adopted by 200+ labs in 80+ countries, using iterative development and product-led growth before either was mainstream.',
      },
      { lead: 'Won', text: '3 awards in genetic research and computing competitions.' },
    ],
  },
];

/** The two ways to work together: two ruled rows under "Flying point or on your wing". */
export interface Way {
  title: string;
  kind: string;
  audience: string;
  text: string;
}

export const ways: Way[] = [
  {
    title: 'Product leadership',
    kind: 'full-time',
    audience: 'For companies and recruiters',
    text: "Head of Product who takes a team from ambiguity to launch. AI and ML integration, B2B and B2C SaaS strategy, user-centric design, and a lab's discipline: hypotheses, evidence, iteration.",
  },
  {
    title: 'Coaching and advisory',
    kind: '1:1 · fractional',
    audience: 'For founders, startups and PMs',
    text: '1:1 mentorship for PMs. Strategic advisory for startups on roadmap, product-market fit and scaling impact. Fractional Head of Product when a company needs one before it can hire one.',
  },
];

/** NJT Tracker: the night's constellation is its real monthly active users, one star per day. */
export const njt = {
  name: 'Personal Project: NJT Tracker',
  role: 'Founder & Creator',
  dates: 'May 2026 – Present',
  url: 'https://njttracker.com',
  host: 'njttracker.com',
  meta: `${count(njtFirst.value)} → ${count(njtLast.value)} monthly active users`,
  summary: `Solo-built: product, design, data science and engineering. A free real-time app for NJ Transit riders with live tracks, gates and an ML track predictor, in English and Spanish. Built to fix my own commute. The stars above are its real monthly active users, from launch on ${njtFirst.label} to ${count(njtLast.value)} on ${njtLast.label}. (These numbers update daily, automatically.)`,
  bullets: [
    {
      lead: 'Growth & SEO.',
      text: `Built the growth engine: ~560 bilingual station, route and terminal pages that brought in two-thirds of all traffic, serving ${resumeUsers} users within ${resumeMonths} months of launch with $0 spent on marketing.`,
    },
    {
      lead: 'AI/ML product.',
      text: "Conceived a self-retraining model that predicts the Penn Station track 15 minutes before the screens, shown only at 90%+ confidence. It beats the leading competitor's accuracy and stays free while theirs went paid.",
    },
    {
      lead: 'Engagement.',
      text: 'Found the habit loop: riders who use a core feature return 3x as often (35% vs. 11%), and weekly feature use grew from 80 to 2,603 actions.',
    },
    {
      lead: 'Execution.',
      text: 'Shipped ~590 releases in 3.5 months, about 6 a day, as a one-person team building with AI coding agents, on a system that costs under $0.01 a day to run.',
    },
  ] satisfies Bullet[],
  /** Monthly active users per day from launch (Jul 1 to Nov 15 2026 in the committed snapshot), from src/data/njt-mau.json. */
  daily: njtDaily,
  /**
   * the constellation's stars: the first and the sixteenth of each month, and the last day, which moves on with every
   * daily deploy; a first or sixteenth less than POINT_GAP days before it would crowd it, so it gives way
   */
  points: njtDaily.filter((p, i, all) =>
    i === all.length - 1
      ? true
      : (p.date.endsWith('-01') || p.date.endsWith('-16')) && all.length - 1 - i >= POINT_GAP,
  ),
  /** the chart's span and rise, as its subtitle writes them: "Jul 1 – Oct 16 2026", "0 → 11,384" */
  span: `${njtFirst.label} – ${njtLast.label} ${njtLast.date.slice(0, 4)}`,
  rise: `${count(njtFirst.value)} → ${count(njtLast.value)}`,
  /** the latest day: the evening star, out alone from dusk, and the head of the constellation at night */
  latest: { label: njtLast.label, value: count(njtLast.value) },
  /** the session chart beside the constellation on a wide screen: the average session, NJT Tracker's and transit sites' */
  sessions: {
    ours: { label: 'NJT Tracker', secs: sessOurs, text: minSec(sessOurs) },
    theirs: { label: 'Transit sites', secs: sessTheirs, text: minSec(sessTheirs) },
    /** how many times longer, as the resume writes it: "3.5×" */
    ratio: `${(sessOurs / sessTheirs).toFixed(1)}×`,
  } satisfies { ours: SessionBar; theirs: SessionBar; ratio: string },
};

export const personal = {
  /** the moonrise rule's right-hand note: the person once the evening's clock has run out on work */
  meta: 'Off the clock',
  starlings: 'https://starlingsart.com',
  before:
    "I'm a Dutch-American and lived in the Netherlands for 20 years, so windmills and starlings feel cozy and familiar. Out of nostalgia I built a simulation of the starlings I used to watch from my dorm window, a murmuration of up to 260,000 birds flapping over the famous Dutch Waddenzee beach and the windmills of Kinderdijk, at ",
  after:
    '. The flock on this page is a very simplified cousin of it. In my off hours: cooperative board games, fishing and creating smaller apps for myself and friends.',
};

/**
 * A field-guide plate's caption: the pose's name, then a note on it, read as "Glide · Sturnus vulgaris, …". A note
 * may carry one link, on the words `link.text`.
 */
export interface PlateCaption {
  name: string;
  note: string;
  link?: { text: string; href: string };
}

/**
 * The field-guide plates, one per moment, in the land's right margin on screens wide enough to leave one beside the
 * text: the starling of starlingsart.com in poses of its own wing rig, drawn by scripts/plates/build.mjs into
 * src/assets/plates/<key>.svg. The figures in the notes are measured on the posed model.
 */
export const plates = {
  glide: {
    name: 'Glide',
    note: 'Sturnus vulgaris, the common starling from my starlingsart.com model: fully extended with the short square tail closed.',
    link: { text: 'starlingsart.com', href: personal.starlings },
  },
  wingbeat: { name: 'One wing-stroke', note: 'Flying to the left.' },
  flare: {
    name: 'Flare',
    note: 'Braking for the roost: wrists pushed forward, the body pitched up, and the tail fanned out.',
  },
  pair: {
    name: 'Point and wing',
    note: "A pair in the fast glide pose, one off the other's wingtip, with hands swept 27° back.",
  },
  climb: {
    name: 'Climb',
    note: 'Pitched up and flapping hard: the tip hyperextends upward past the arm as the downstroke begins.',
  },
  turn: {
    name: 'Banked turn',
    note: 'Heading home, rolling 30°: the inner shoulder tucked back, the outer wing reaching forward.',
  },
} satisfies Record<string, PlateCaption>;

export type PlateArt = keyof typeof plates;

/**
 * The six moments of the evening, in order. The nav shows the number and, when active, the word;
 * its accessible name adds what the moment holds, for a reader looking for "experience".
 */
export interface Moment {
  id: string;
  number: string;
  word: string;
  holds: string;
}

export const moments: Moment[] = [
  { id: 'golden', number: '01', word: 'Golden hour', holds: 'Eric Lammertsma' },
  { id: 'dusk', number: '02', word: 'Dusk', holds: 'in numbers' },
  { id: 'roost', number: '03', word: 'Roost', holds: 'experience' },
  { id: 'lights', number: '04', word: 'Lights', holds: 'work with me' },
  { id: 'night', number: '05', word: 'Night', holds: 'NJT Tracker' },
  { id: 'moonrise', number: '06', word: 'Moonrise', holds: 'about' },
];
