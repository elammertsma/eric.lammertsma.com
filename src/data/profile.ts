/**
 * Everything the homepage says, in one typed place: the identity, the numbers, the experience
 * ledger, the two ways to work together, NJT Tracker and the personal note. Numbers come from the
 * 2026 resume and the NJT Tracker data pack (see design/references/content-brief.md).
 */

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
  resume: {
    href: '/files/Eric-Lammertsma-Resume-2026.pdf',
    filename: 'Eric-Lammertsma-Resume-2026.pdf',
  },
  site: 'https://eric.lammertsma.com',
};

/** A dot-matrix numeral on the dusk panel. `text` only uses glyphs the dot font has. */
export interface Numeral {
  text: string;
  label: string;
  caption: string;
}

export const numerals: Numeral[] = [
  { text: '15+', label: 'years in product', caption: 'biomedical scientist first' },
  { text: '15M+', label: 'monthly users', caption: 'Parkmobile, from 10K in two years' },
  { text: '2', label: 'acquired startups', caption: 'CrimsonBase 2011 · Pixplicity 2020' },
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

/** The two ways to work together: two ruled rows under "The lights are on". */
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

/** NJT Tracker: the night's constellation is its real weekly visitors. */
export interface WeeklyPoint {
  date: string;
  visitors: number;
}

export const njt = {
  name: 'NJT Tracker',
  role: 'Founder & Creator',
  dates: 'May 2026 – Present',
  url: 'https://njttracker.com',
  host: 'njttracker.com',
  meta: '31x weekly visitors in 11 weeks',
  summary:
    'Solo-built: product, design, data science and engineering. A free real-time app for NJ Transit riders with live tracks, gates and an ML track predictor, in English and Spanish. Built to fix my own commute. The stars above are its real weekly visitors, 95 on Jun 29 to 2,964 on Sep 14.',
  bullets: [
    {
      lead: 'Growth & SEO.',
      text: 'Built the growth engine: ~560 bilingual station, route and terminal pages that brought in two-thirds of all traffic, serving 13,000 users within 3 months of launch with $0 spent on marketing.',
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
  /** Weekly visitors, Jun 29 to Sep 14 2026 (twelve weeks). */
  weekly: [
    { date: 'Jun 29', visitors: 95 },
    { date: 'Jul 6', visitors: 121 },
    { date: 'Jul 13', visitors: 240 },
    { date: 'Jul 20', visitors: 312 },
    { date: 'Jul 27', visitors: 375 },
    { date: 'Aug 3', visitors: 499 },
    { date: 'Aug 10', visitors: 623 },
    { date: 'Aug 17', visitors: 968 },
    { date: 'Aug 24', visitors: 1374 },
    { date: 'Aug 31', visitors: 1469 },
    { date: 'Sep 7', visitors: 2599 },
    { date: 'Sep 14', visitors: 2964 },
  ] satisfies WeeklyPoint[],
};

export const personal = {
  place: 'Kinderdijk, Zuid-Holland',
  starlings: 'https://starlingsart.com',
  before:
    'I grew up in the Netherlands, and the mills at Kinderdijk are home. Out of homesickness I built a simulation of the starlings that roost there, a murmuration of up to 260,000 birds flapping over the windmills, at ',
  after:
    '. The flock on this page is a small cousin of it. Off hours: cooperative board games, apps for myself and friends, and fishing.',
};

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
  { id: 'windows', number: '04', word: 'Windows', holds: 'work with me' },
  { id: 'night', number: '05', word: 'Night', holds: 'NJT Tracker' },
  { id: 'moonrise', number: '06', word: 'Moonrise', holds: 'about' },
];
