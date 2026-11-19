// Builds the resume PDF for today, and keeps the archive of past ones.
//
// The resume is resume/template.pdf: the designed PDF with NJT Tracker's changing figures cut out
// (see scripts/resume/make-template.py). This script sets those figures from src/data/njt-mau.json
// (which scripts/fetch-mau.mjs refreshes from PostHog) and writes
// public/files/Eric-Lammertsma-<date>.pdf, dated the day it is made in New York. The charts and
// everything else on the resume stay as designed.
//
// The archive is the live site itself: public/files/resumes.json lists what is kept. A build
// reads the live list, keeps the first resume of each week (Monday to Sunday; the nightly refresh
// runs early on Monday, so that is Sunday night's) and today's, and drops the rest. Files it
// keeps are downloaded from the live site, as a deploy replaces everything.
//
// RESUME_ARCHIVE=required (the production deploy) fails the build when the live archive can't be
// read, so a deploy never loses it. Otherwise that is a warning: a preview or a local build just
// has today's resume.

import { deflateSync } from 'node:zlib';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import fontkit from '@pdf-lib/fontkit';
import { decodePDFRawStream, PDFDocument, PDFName } from 'pdf-lib';

const root = new URL('../', import.meta.url);
const path = (p) => fileURLToPath(new URL(p, root));
const FILES = path('public/files/');
const SITE = (process.env.RESUME_ARCHIVE_URL ?? 'https://eric.lammertsma.com').replace(/\/$/, '');
const REQUIRED = process.env.RESUME_ARCHIVE === 'required';
const NAME = /^Eric-Lammertsma-(\d{4}-\d{2}-\d{2})\.pdf$/;

// ---- the figures --------------------------------------------------------------------------------

/** Transit sites' average session, the benchmark the session tile compares with (1m 45s). */
const BENCHMARK_SECS = 105;
/** Visits in the week of the launch, as the resume has always counted them, and that week's Monday. */
const FIRST_WEEK = { visits: 95, monday: '2026-06-29' };

const days = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
const pad2 = (v) => String(v).padStart(2, '0');

/** The resume's changing text, from the data file. */
function figures(data) {
  const { session, visits } = data.resume;
  const secs = Math.round(session.seconds);
  const weeks = days(FIRST_WEEK.monday, visits.week) / 7;
  const times = visits.value / FIRST_WEEK.visits;
  // months since launch to the nearest half, as the resume writes them: 3.5
  const months = Math.round(days(data.from, data.to) / (30.44 / 2)) / 2;
  // users since launch to the nearest thousand
  const users = (Math.round(data.total.value / 1000) * 1000).toLocaleString('en-US');
  return {
    sessionLabel: `NJTT ${Math.floor(secs / 60)}m ${pad2(secs % 60)}s`,
    sessionNumeral: `${(secs / BENCHMARK_SECS).toFixed(1)}×`,
    sessionSub: `${Math.round(session.bouncePct)}% bounce vs. 50–70% typical`,
    visitsNumeral: `${Math.round(times)}×`,
    // the last day the figure below it counts: the Sunday that ends the week
    visitsUntil: new Date(Date.parse(visits.week) + 6 * 86_400_000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }),
    visitsLabel: `weekly visitors in ${weeks} weeks`,
    visitsSub: `${Math.round((times ** (1 / weeks) - 1) * 100)}% growth per week on average`,
    usersLine: `all traffic, serving ${users} users within ${months} months of launch with $0 spent on marketing.`,
  };
}

// ---- the banner's dot numerals --------------------------------------------------------------------

/**
 * The dot font of the resume's banner numerals: 11 rows, `#` lit, each glyph as wide as its rows
 * (the last column is the gap to the next glyph). 1, 2, 3, 5, 8, the period, % and × are the
 * designed resume's own glyphs; 0, 4, 6, 7 and 9 are drawn to match, as the figures change.
 */
const DOT_GLYPH = {
  0: [
    '..#####...',
    '.#######..',
    '###...###.',
    '###...###.',
    '###...###.',
    '###...###.',
    '###...###.',
    '###...###.',
    '###...###.',
    '.#######..',
    '..#####...',
  ],
  1: [
    '...##.',
    '..###.',
    '#####.',
    '#####.',
    '#..##.',
    '...##.',
    '...##.',
    '...##.',
    '...##.',
    '...##.',
    '...##.',
  ],
  2: [
    '..#####...',
    '.#######..',
    '###...###.',
    '..#...###.',
    '......##..',
    '.....###..',
    '....###...',
    '...###....',
    '.###......',
    '#########.',
    '#########.',
  ],
  3: [
    '..#####...',
    '.#######..',
    '###...###.',
    '......##..',
    '....####..',
    '...#####..',
    '......###.',
    '###...###.',
    '###...###.',
    '.#######..',
    '..#####...',
  ],
  4: [
    '.....###..',
    '....####..',
    '...#####..',
    '..##.###..',
    '.##..###..',
    '###..###..',
    '#########.',
    '#########.',
    '.....###..',
    '.....###..',
    '.....###..',
  ],
  5: [
    '.#######..',
    '.#######..',
    '.##.......',
    '###..#....',
    '########..',
    '####.####.',
    '......###.',
    '.##...###.',
    '###...###.',
    '.#######..',
    '..#####...',
  ],
  6: [
    '..#####...',
    '.#######..',
    '###...###.',
    '###.......',
    '########..',
    '#########.',
    '###...###.',
    '###...###.',
    '###...###.',
    '.#######..',
    '..#####...',
  ],
  7: [
    '#########.',
    '#########.',
    '......###.',
    '.....###..',
    '.....###..',
    '....###...',
    '....###...',
    '...###....',
    '...###....',
    '..###.....',
    '..###.....',
  ],
  8: [
    '.######...',
    '.#######..',
    '###...###.',
    '###...##..',
    '.#######..',
    '.#######..',
    '###...###.',
    '###...###.',
    '###...###.',
    '.#######..',
    '..#####...',
  ],
  9: [
    '..#####...',
    '.#######..',
    '###...###.',
    '###...###.',
    '###...###.',
    '#########.',
    '.########.',
    '......###.',
    '###...###.',
    '.#######..',
    '..#####...',
  ],
  '.': ['....', '....', '....', '....', '....', '....', '....', '....', '###.', '###.', '###.'],
  '%': [
    '.###......###.',
    '#####....###..',
    '##.##...###...',
    '#####..###....',
    '.###..###.....',
    '.....###......',
    '....###..###..',
    '...###..#####.',
    '..###...##.##.',
    '.###....#####.',
    '###......###..',
  ],
  '×': [
    '...........',
    '...........',
    '...........',
    '###....###.',
    '.###..###..',
    '..######...',
    '...####....',
    '..######...',
    '.###..###..',
    '###....###.',
    '...........',
  ],
};

// The page is laid out in CSS pixels, 816 by 1056 with y down, as Chrome printed it.
/** The numerals' size: the dot pitch is a tenth of it, a dot .088 of it across. */
const NUMERAL_SIZE = 44;
const PITCH = NUMERAL_SIZE / 10;
const DOT_R = NUMERAL_SIZE * 0.044;
/** The right edge of the page's text. */
const RIGHT_EDGE = 763;

/** The centres of a numeral's lit dots, from the start of its line at (x, baseline). */
function dots(text, x, baseline) {
  const out = [];
  let col = 0;
  for (const ch of text) {
    const rows = DOT_GLYPH[ch];
    if (!rows) throw new Error(`the dot font has no "${ch}"`);
    rows.forEach((row, r) => {
      [...row].forEach((cell, c) => {
        if (cell === '#') {
          out.push({ x: x + (col + c + 0.44) * PITCH, y: baseline - (10.5 - r) * PITCH });
        }
      });
    });
    col += rows[0].length;
  }
  return { dots: out, width: col * PITCH };
}

const n = (v) => String(Math.round(v * 1000) / 1000);
/** A filled circle as four curves. */
function circle({ x, y }, r) {
  const k = r * 0.5523;
  return [
    `${n(x + r)} ${n(y)} m`,
    `${n(x + r)} ${n(y + k)} ${n(x + k)} ${n(y + r)} ${n(x)} ${n(y + r)} c`,
    `${n(x - k)} ${n(y + r)} ${n(x - r)} ${n(y + k)} ${n(x - r)} ${n(y)} c`,
    `${n(x - r)} ${n(y - k)} ${n(x - k)} ${n(y - r)} ${n(x)} ${n(y - r)} c`,
    `${n(x + k)} ${n(y - r)} ${n(x + r)} ${n(y - k)} ${n(x + r)} ${n(y)} c`,
    'h f',
  ].join('\n');
}

// ---- the glow under the numerals -------------------------------------------------------------------

// The banner's glow is an image over the banner: 1632 by 471 pixels for 816 by 235 CSS pixels from
// y 367. Fitted to the designed glow: each dot widened by half, blurred 4 px, at 104 of 255.
const GLOW = { w: 1632, h: 471, top: 367, sx: 2, sy: 471 / 235, grow: 1.5, sigma: 4, alpha: 104 };
const GLOW_RGB = [255, 137, 4];

/** The glow's alpha for a set of dots, as image rows. */
function glowAlpha(allDots) {
  const { w, h } = GLOW;
  const lit = new Float32Array(w * h);
  const r = DOT_R * GLOW.sx * GLOW.grow;
  for (const d of allDots) {
    const cx = d.x * GLOW.sx;
    const cy = (d.y - GLOW.top) * GLOW.sy;
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) lit[y * w + x] = 1;
      }
    }
  }
  const reach = Math.ceil(GLOW.sigma * 3);
  const kernel = [];
  let sum = 0;
  for (let i = -reach; i <= reach; i++) {
    kernel.push(Math.exp(-(i * i) / (2 * GLOW.sigma ** 2)));
    sum += kernel[kernel.length - 1];
  }
  const blur = (src, step, len, lines) => {
    const dst = new Float32Array(src.length);
    for (let line = 0; line < lines; line++) {
      const base = step === 1 ? line * w : line;
      for (let i = 0; i < len; i++) {
        let v = 0;
        for (let k = -reach; k <= reach; k++) {
          const j = i + k;
          if (j >= 0 && j < len) v += src[base + j * step] * kernel[k + reach];
        }
        dst[base + i * step] = v / sum;
      }
    }
    return dst;
  };
  const soft = blur(blur(lit, 1, w, h), w, h, w);
  return Uint8Array.from(soft, (v) => Math.round(v * GLOW.alpha));
}

/** Adds the glow image to the document and returns its reference. */
function glowImage(pdf, allDots) {
  const { w, h } = GLOW;
  const image = (bytes, colour, extra = {}) =>
    pdf.context.register(
      pdf.context.stream(deflateSync(bytes, { level: 9 }), {
        Type: 'XObject',
        Subtype: 'Image',
        Width: w,
        Height: h,
        ColorSpace: colour,
        BitsPerComponent: 8,
        Filter: 'FlateDecode',
        ...extra,
      }),
    );
  const mask = image(glowAlpha(allDots), 'DeviceGray');
  const rgb = new Uint8Array(w * h * 3);
  for (let i = 0; i < rgb.length; i += 3) rgb.set(GLOW_RGB, i);
  return image(rgb, 'DeviceRGB', { SMask: mask });
}

// ---- the text ---------------------------------------------------------------------------------------

/** As Chrome set the designed resume's text: kerned, without ligatures. */
const FEATURES = { liga: false };

const hex = (colour) =>
  [1, 3, 5].map((i) => n(Number.parseInt(colour.slice(i, i + 2), 16) / 255)).join(' ');

/**
 * One line of text as Chrome writes it: every glyph placed on its own, with the font's kerning.
 * Returns the operators and the line's width.
 */
function line(font, key, text, size, x, y, colour, { invisible = false } = {}) {
  const face = font.embedder.font;
  const run = face.layout(text, FEATURES);
  const codes = font.encodeText(text).toString().slice(1, -1).match(/.{4}/g) ?? [];
  if (codes.length !== run.glyphs.length) throw new Error(`can't place the glyphs of "${text}"`);
  const scale = size / face.unitsPerEm;
  const ops = ['q', `${hex(colour)} rg`, 'BT', `/${key} ${size} Tf`];
  if (invisible) ops.push('3 Tr');
  ops.push(`1 0 0 -1 ${n(x)} ${n(y)} Tm`);
  let width = 0;
  codes.forEach((code, i) => {
    const advance = run.positions[i].xAdvance * scale;
    ops.push(
      i === 0 ? `<${code}> Tj` : `${n(run.positions[i - 1].xAdvance * scale)} 0 Td <${code}> Tj`,
    );
    width += advance;
  });
  ops.push('ET', 'Q');
  return { ops: ops.join('\n'), width };
}

/** The resume for the given figures, as PDF bytes. */
async function render(text) {
  const pdf = await PDFDocument.load(await readFile(path('resume/template.pdf')), {
    updateMetadata: false,
  });
  pdf.registerFontkit(fontkit);
  const page = pdf.getPage(0);
  // read before adding fonts: adding one makes pdf-lib rewrap the page's contents
  const designed = page.node.get(PDFName.of('Contents'));
  let stream = Buffer.from(decodePDFRawStream(page.node.Contents()).decode()).toString('latin1');
  const font = async (file) => {
    const bytes = await readFile(path(`resume/fonts/${file}.ttf`));
    const embedded = await pdf.embedFont(bytes, { subset: true, features: FEATURES });
    return [embedded, page.node.newFontDictionary('Njt', embedded.ref).asString().slice(1)];
  };
  const [mono, monoKey] = await font('IBMPlexMono-Regular');
  const [sans, sansKey] = await font('IBMPlexSans-Regular');
  const [semi, semiKey] = await font('IBMPlexSans-SemiBold');

  // where each piece sits, in the designed resume's own positions, sizes and colours
  const TILE_1 = 53;
  const TILE_3 = 545.79688;
  /** Where the visitors chart's right-hand date ends ("Sep 14" began at 712.1875, six 6.6 px glyphs). */
  const CHART_RIGHT = 712.1875 + 6 * 6.6;
  const numeral = (value, x) => {
    const drawn = dots(value, x - 0.25, 536);
    if (x + drawn.width > RIGHT_EDGE) throw new Error(`"${value}" is too wide for its tile`);
    return {
      dots: drawn.dots,
      ops: [
        'q',
        `${hex('#ffa640')} rg`,
        ...drawn.dots.map((d) => circle(d, DOT_R)),
        'Q',
        // the same figure as text, unseen, for search, copying and screen readers
        line(mono, monoKey, value, NUMERAL_SIZE, x, 536, '#ffa640', { invisible: true }).ops,
      ].join('\n'),
    };
  };
  const fitted = (made, x, what) => {
    if (x + made.width > RIGHT_EDGE) throw new Error(`"${what}" runs past the page's right edge`);
    return made.ops;
  };
  const sessionNumeral = numeral(text.sessionNumeral, TILE_1);
  const visitsNumeral = numeral(text.visitsNumeral, TILE_3);
  const sessionLabel = line(mono, monoKey, text.sessionLabel, 11, TILE_1, 471, '#cdd3dd');
  // "transit avg 1m 45s" starts at 141
  if (TILE_1 + sessionLabel.width > 135) throw new Error(`"${text.sessionLabel}" is too long`);

  const glowKey = page.node
    .newXObject('NjtGlow', glowImage(pdf, [...sessionNumeral.dots, ...visitsNumeral.dots]))
    .asString()
    .slice(1);
  const slots = {
    // over the banner, exactly where the designed glow image is drawn
    glow: `q\n2550 0 0 -734.375 0 1881.25 cm\n/${glowKey} Do\nQ`,
    'session.label': sessionLabel.ops,
    'session.numeral': sessionNumeral.ops,
    'session.sub': line(mono, monoKey, text.sessionSub, 11, TILE_1, 574, '#d4d9e1').ops,
    'visits.numeral': visitsNumeral.ops,
    'visits.label': fitted(
      line(semi, semiKey, text.visitsLabel, 11.5, TILE_3, 556, '#f1f5f9'),
      TILE_3,
      text.visitsLabel,
    ),
    // the chart's right-hand date ends where the designed one did, flush with the chart
    'visits.until': line(
      mono,
      monoKey,
      text.visitsUntil,
      11,
      CHART_RIGHT - mono.widthOfTextAtSize(text.visitsUntil, 11),
      471,
      '#cdd3dd',
    ).ops,
    'visits.sub': fitted(
      line(mono, monoKey, text.visitsSub, 11, TILE_3, 574, '#d4d9e1'),
      TILE_3,
      text.visitsSub,
    ),
    'users.line': fitted(
      line(sans, sansKey, text.usersLine, 13, 70, 656, '#17181c'),
      70,
      text.usersLine,
    ),
  };

  for (const [name, ops] of Object.entries(slots)) {
    const slot = `%%SLOT:${name}%%`;
    if (stream.split(slot).length !== 2) throw new Error(`the template has no single ${slot}`);
    stream = stream.replace(slot, () => ops);
  }
  if (stream.includes('%%SLOT:'))
    throw new Error('the template has a slot this script does not fill');
  page.node.set(
    PDFName.of('Contents'),
    pdf.context.register(pdf.context.flateStream(Buffer.from(stream, 'latin1'))),
  );
  pdf.context.delete(designed);
  pdf.setCreationDate(new Date());
  pdf.setModificationDate(new Date());
  return pdf.save();
}

// ---- the archive ------------------------------------------------------------------------------------

/** Today in New York, as YYYY-MM-DD. */
function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
}

/** The Monday of a date's week. */
function monday(date) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** Of these dates, the ones to keep: the first of each week, and the latest. */
function kept(dates) {
  const sorted = [...new Set(dates)].sort();
  const firsts = new Map();
  for (const date of sorted) if (!firsts.has(monday(date))) firsts.set(monday(date), date);
  return sorted.filter((date, i) => i === sorted.length - 1 || firsts.get(monday(date)) === date);
}

/** Reads from the live site; null for a file that isn't there. */
async function live(file) {
  const res = await fetch(`${SITE}/files/${file}`, { signal: AbortSignal.timeout(30_000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/** The dates of the resumes the live site keeps, each with its file's bytes. */
async function archive() {
  const list = await live('resumes.json');
  if (!list) return new Map();
  const dates = JSON.parse(list.toString('utf8')).resumes.map((r) => r.date);
  if (!dates.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))
    throw new Error('unexpected resumes.json');
  return new Map(dates.map((date) => [date, () => live(`Eric-Lammertsma-${date}.pdf`)]));
}

// ---- main -------------------------------------------------------------------------------------------

const data = JSON.parse(await readFile(path('src/data/njt-mau.json'), 'utf8'));
const text = figures(data);
const date = today();
const pdfBytes = await render(text);

let past = new Map();
try {
  past = await archive();
} catch (err) {
  const why = err instanceof Error ? err.message : String(err);
  if (REQUIRED)
    throw new Error(`build-resume: can't read the live archive (${why})`, { cause: err });
  console.warn(`build-resume: can't read the live archive (${why}), building today's resume only`);
}

const keep = kept([...past.keys(), date]);
await mkdir(FILES, { recursive: true });
for (const file of await readdir(FILES)) {
  if (NAME.test(file) || file === 'resumes.json') await rm(`${FILES}${file}`);
}
const resumes = [];
for (const d of keep) {
  const file = `Eric-Lammertsma-${d}.pdf`;
  let bytes = pdfBytes;
  if (d !== date) {
    try {
      bytes = await past.get(d)();
    } catch (err) {
      const why = err instanceof Error ? err.message : String(err);
      if (REQUIRED) throw new Error(`build-resume: can't keep ${file} (${why})`, { cause: err });
      console.warn(`build-resume: can't keep ${file} (${why})`);
      continue;
    }
    // listed but gone from the live site: nothing to carry over, and waiting won't bring it back
    if (!bytes || bytes.subarray(0, 5).toString('latin1') !== '%PDF-') {
      console.warn(`build-resume: ${file} is listed but not on the live site, dropping it`);
      continue;
    }
  }
  await writeFile(`${FILES}${file}`, bytes);
  resumes.push({ date: d, file });
}

const latest = {
  date,
  filename: `Eric-Lammertsma-${date}.pdf`,
  href: `/files/Eric-Lammertsma-${date}.pdf`,
};
await writeFile(
  `${FILES}resumes.json`,
  JSON.stringify({ latest: latest.filename, resumes }, null, 2) + '\n',
);
await writeFile(path('src/data/resume.generated.json'), JSON.stringify(latest, null, 2) + '\n');
console.log(
  `build-resume: ${latest.filename} (${text.sessionNumeral} sessions, ${text.visitsNumeral} ${text.visitsLabel} to ${text.visitsUntil}, ${text.usersLine.match(/serving (.*?) of launch/)?.[1]}); keeping ${resumes.map((r) => r.date).join(', ')}`,
);
