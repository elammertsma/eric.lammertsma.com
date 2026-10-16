#!/usr/bin/env node
/**
 * Enforces the versioning rules from CLAUDE.md:
 *   1. `.VERSION` holds a plain `MAJOR.MINOR.PATCH` version.
 *   2. The newest entry in `CHANGELOG.md` is for that version.
 *   3. With `--base <git-ref>`, the version is greater than the one on that ref (used on PRs).
 *
 * Usage: node scripts/check-version.mjs [--base origin/dev]
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const CHANGELOG_ENTRY = /^## \[([^\]]+)\]/m;

const { values } = parseArgs({ options: { base: { type: 'string' } } });

/** @param {string} message */
function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

/** @param {string} version */
function parse(version) {
  const match = SEMVER.exec(version);
  return match ? match.slice(1).map(Number) : null;
}

/** @param {number[]} a @param {number[]} b */
function compare(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

const version = readFileSync('.VERSION', 'utf8').trim();
const current = parse(version);
if (!current) fail(`.VERSION must be MAJOR.MINOR.PATCH (e.g. 1.2.3), found "${version}".`);

const latestEntry = CHANGELOG_ENTRY.exec(readFileSync('CHANGELOG.md', 'utf8'))?.[1];
if (latestEntry !== version) {
  fail(
    `The newest CHANGELOG.md entry is "${latestEntry ?? 'missing'}" but .VERSION is "${version}". ` +
      `Add a "## [${version}] - YYYY-MM-DD" entry at the top of the changelog.`,
  );
}

if (values.base) {
  let baseVersion;
  try {
    baseVersion = execFileSync('git', ['show', `${values.base}:.VERSION`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    console.log(`No .VERSION on ${values.base}; skipping the version bump check.`);
  }
  const base = baseVersion === undefined ? null : parse(baseVersion);
  if (baseVersion !== undefined && !base) {
    fail(`.VERSION on ${values.base} is not valid semver ("${baseVersion}").`);
  }
  if (base && compare(current, base) <= 0) {
    fail(`.VERSION (${version}) must be greater than ${values.base} (${baseVersion}). Bump it.`);
  }
  if (base) console.log(`Version bump: ${baseVersion} → ${version}`);
}

console.log(`✔ Version ${version} is valid and has a changelog entry.`);
