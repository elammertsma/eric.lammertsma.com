# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html). The current version is in
[`.VERSION`](./.VERSION). See [`CLAUDE.md`](./CLAUDE.md#versioning) for when to bump which part.

## [0.6.4] - 2026-12-11

### Changed

- Deploys and checks take well under a minute, down from about two: dependencies and the Firebase command line are cached between runs, a deploy only builds (the checks already ran on the pull request), each run is a single job, and release pull requests skip the preview deploy. The daily refresh runs the deploy itself instead of starting a second workflow.

### Removed

- Private design references (a phone number meant only for the resume, NJT Tracker's internal analytics notes, and copies of the original resume), so the repository can be made public.

## [0.6.3] - 2026-12-11

### Changed

- The portrait at the foot of the page is a new photo, shown whole.
- NJT Tracker's users are now PostHog's "Total unique users": everyone who has used it, all time, test accounts excluded (71,140 last night). It was people who viewed a page since Jul 1 with bots excluded (65,605). The Growth & SEO line on the homepage and the resume now says 71,000, and the dusk panel 71K+.

## [0.6.2] - 2026-11-19

### Changed

- The users in the Growth & SEO line, on the homepage and the resume, are rounded to the nearest thousand rather than down: 46,000 for PostHog's 45,681.

## [0.6.1] - 2026-11-18

### Changed

- The night's Growth & SEO bullet now follows the resume, so it updates nightly with it: 44,000 users within 4.5 months of launch, where it said 13,000 within 3.

## [0.6.0] - 2026-11-18

### Added

- The resume is rebuilt every night with NJT Tracker's current figures from PostHog: the banner's session and weekly-visitor tiles, the date the growth chart runs to, and the users in the Growth & SEO bullet. The charts' bars and everything else stay as designed.
- Each resume carries the day it was made in its name, like `Eric-Lammertsma-2026-11-18.pdf`. The site links to the latest and keeps one per week, Sunday night's, at `/files/`.
- `/resume` always leads to the latest resume, and the resume's old address forwards to it.

### Changed

- The night's session chart now follows PostHog with the rest, so it always shows the same average session as the resume: 5m 57s, 3.4× transit sites', where it was fixed at 6m 10s and 3.5×.
- The portrait is a new photo at dusk, shown wider and in its own colours.
- "Off the clock" now says the starlings fly over the famous Dutch Waddenzee beach as well as the windmills of Kinderdijk.
- The night's introduction to NJT Tracker now says its numbers update daily, automatically.

## [0.5.1] - 2026-11-16

### Changed

- NJT Tracker's figures are up to date: the dusk panel now headlines its riders since launch, 44K+
  in 4½ months, and the night's chart runs to 18,732 monthly active users on Nov 15.
- The live site refreshes NJT Tracker's figures from PostHog every day, once its API key is added
  to the repository.

## [0.5.0] - 2026-11-04

### Added

- Beside the constellation of NJT Tracker's monthly active users, the resume's session chart, drawn
  the same way: two bars on its baseline, a star on each corner and a faint line through them, the
  taller with a star or two on its sides. NJT Tracker's average session is 6m 10s, transit sites'
  1m 45s, 3.5× longer. Its stars come out with the constellation's and its lines draw with the
  constellation's line. On wide screens only.
- The night sky makes way for its text. At the night's stop the charts are in full view; scrolling
  on, the land rises over them as fast as the text moves until the sky is as short as the
  experience's, so the project's story is no longer read through a strip of land under a tall sky.

### Changed

- The constellation keeps a steep climb on wide screens: its plot is at most 3:2, left-aligned,
  instead of stretching flat across the whole width.
- Leaving the night, the charts fade out instead of vanishing, and the evening star fades back in
  where the chart's latest star was.
- On short screens the golden hour's, the dusk's and the moonrise's skies come down so the text
  under them keeps at least 380 px, and on a phone all three dusk figures fit at once.

### Fixed

- The "01 · Golden hour" link goes to the top of the page instead of the dusk.

## [0.4.0] - 2026-10-21

### Added

- NJT Tracker's latest day is the first star of the evening: it comes out through the experience
  section where the night's constellation will put its newest point, and a pointer or a tap shows
  its figure (11,384 monthly riders on Oct 16). At the night it holds while the chart's own star,
  now the first to light, comes in beneath it at the same spot, then fades, so the hand-over has
  no gap.

### Changed

- The dusk panel headlines NJT Tracker: 11K+ monthly riders in 3½ months, built solo with $0 on
  marketing, in place of the two acquired startups, which the opening summary already names. The
  years in product read "two-time founder, then Head of Product" instead of "biomedical scientist
  first".
- NJT Tracker's figures on the panel, in the night's notes and in the chart's subtitle come from
  its monthly-active-users data, so a refreshed snapshot moves them together with the chart. The
  dot font has every digit for it.
- The murmuration flies in depth and with half the birds, instead of looking flat like a sheet
  of cloth. Its loops swing toward you and away, and the flock grows as it comes closer and
  shrinks as it recedes. Its near side is larger and wider, and its far birds are slightly hazed.
  Birds in front and behind cross over one another, and the body packs into dark cores that thin
  to ragged edges. It flies at a calmer pace, without the sudden swerves that used to jolt parts of
  it every few seconds, its birds beat their wings slowly enough to see, and it is lighter to run.

## [0.3.0] - 2026-10-18

### Added

- Field-guide plates in the land's empty right margin on wide screens, from 1700 px: one per
  moment, the starling of starlingsart.com posed by its own wing rig and drawn like an engraving,
  captioned like a naturalist's guide (the first links to starlingsart.com). A glide beside the
  name, one wingbeat as a chronophotograph on the dusk panel, a flare as the flock brakes for the
  roost, a pair flying point and wing beside "Flying point or on your wing", a climb under the
  users' curve and a banked turn home under the moon. Each rides along under the horizon while its
  section scrolls past. Smaller screens never show or download them.

## [0.2.1] - 2026-10-18

### Changed

- The section on working together is titled "Flying point or on your wing": leading a product
  team from the front, or coaching alongside, where "The lights are on" spoke of the mills' lights
  rather than the work.

## [0.2.0] - 2026-10-16

### Added

- The real homepage, "Dusk": one evening at Kinderdijk. Scrolling sets the sun; the sky above a
  horizon that follows the scroll goes from golden hour to night while the matte land below
  carries the resume in the printed resume's grammar (orange mono eyebrows on hairlines, dates in
  mono on the right). A real starling murmuration swirls over the mills under lit clouds, flees
  the pointer like a falcon, and at dusk roosts in the reeds, on the mills' sails and on the
  hairlines of the experience ledger, where the birds flutter when the pointer comes near; the
  name holds under the sky while it resizes; three dot-matrix numerals on the one lit panel; lit
  windows in the mills for the two ways to work together; NJT Tracker's real monthly active users
  as a constellation that draws itself in star by star under twinkling stars, each star telling
  its number and date on hover or tap; a moon that rises to end the evening, and a rocket that
  rises from behind the reeds and lands on it, with a small astronaut who wanders its surface and waves. Every moment
  has a clock.
- A 404 page in the same evening, after dark.
- Self-hosted IBM Plex Sans, Sans Condensed and Mono (latin subsets), the design tokens in
  Tailwind's theme, a typed content file for everything the page says, the resume PDF and a share
  image.
- The design exploration that produced it, in `design/`: a scored baseline of unleashing.tech,
  the taste interview, a reference brief, fourteen candidate directions, Direction Briefs and
  prototypes for the two shortlisted directions, the critic rounds and the design record.
  Screenshots and Lighthouse reports are regenerated locally and stay out of git.

### Changed

- The placeholder "under construction" homepage is gone; the version now shows in the footer.

## [0.1.0] - 2026-10-16

### Added

- Astro 7 project with React 19 islands, Tailwind CSS 4 and strictest TypeScript.
- Placeholder "under construction" homepage and a 404 page, with the site version shown on the
  homepage.
- Firebase Hosting configuration with clean URLs, long-term caching for hashed assets, no-cache
  HTML and security headers.
- GitHub Actions: CI on pull requests into `dev` and `main` (format, lint, typecheck, version and
  changelog check, build), and deployment to Firebase Hosting on every push to `main`, which also
  tags the release as `vX.Y.Z`.
- Preview deploys for pull requests: each one is published to a temporary Firebase Hosting channel
  (expires after 7 days) and its URL is commented on the pull request.
- Version check script that requires `.VERSION` and `CHANGELOG.md` to agree and the version to be
  bumped on every pull request.
- ESLint (with accessibility rules), Prettier (with Astro and Tailwind class sorting),
  EditorConfig and VS Code recommendations.
- `README.md`, `CLAUDE.md`, `CHANGELOG.md`, `.VERSION` and a pull request template.
