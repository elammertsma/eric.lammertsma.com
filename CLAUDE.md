# CLAUDE.md

Rules and context for Claude (and any other contributor) working in this repository. These rules
are mandatory unless the repository owner explicitly says otherwise in the conversation.

## Project

The personal, resume and portfolio website of Eric Lammertsma, served at
<https://eric.lammertsma.com>. The goal is a site that is high-tech, fast and impressive, both
technically and visually. Performance is a feature: every page should be static HTML first, with
JavaScript only where it earns its place.

- **Framework:** [Astro 7](https://docs.astro.build), static output (`dist/`), one HTML file per
  page (`build.format: 'file'`).
- **Interactivity:** React 19 components hydrated as Astro islands.
- **Styling:** Tailwind CSS 4 through `@tailwindcss/vite`; global styles and design tokens live in
  `src/styles/global.css`.
- **Language:** TypeScript with Astro's `strictest` config. Import from `src/` with the `@/` alias.
- **Hosting:** Firebase Hosting (`firebase.json`, `.firebaserc`), deployed by GitHub Actions.
- **Node:** version in `.nvmrc` (24 LTS). Package manager: npm (commit `package-lock.json`).

## Commands

| Command                  | What it does                                                              |
| ------------------------ | ------------------------------------------------------------------------- |
| `npm ci`                 | Install dependencies from the lockfile.                                   |
| `npm run dev`            | Start the dev server at <http://localhost:4321>.                          |
| `npm run build`          | Build the static site into `dist/`.                                       |
| `npm run resume`         | Build today's resume PDF into `public/files/` (the build does this too).  |
| `npm run preview`        | Serve the production build locally.                                       |
| `npm run format`         | Format everything with Prettier.                                          |
| `npm run lint:fix`       | Lint with ESLint and fix what it can.                                     |
| `npm run typecheck`      | Type-check `.astro`, `.ts` and `.tsx` files with `astro check`.           |
| `npm run version:check`  | Check that `.VERSION` is valid and matches the newest changelog entry.    |
| `npm run validate`       | Everything CI runs. **Run this before every commit you push.**            |
| `npm run firebase:serve` | Build, then serve `dist/` with the Firebase Hosting emulator (port 5000). |

## Branches and pull requests

- **`main` is production.** Every push to `main` deploys to Firebase Hosting through
  `.github/workflows/deploy.yml`. Never commit or push to `main` directly.
- **`dev` is the integration branch.** Never commit or push to `dev` directly either.
- **All work happens on a short-lived branch created from the latest `dev`**, and lands through a
  pull request into `dev`:

  ```sh
  git fetch origin dev
  git switch -c feat/short-description origin/dev
  ```

  Name branches `<type>/<short-description>` with type `feat`, `fix`, `perf`, `refactor`, `chore`,
  `docs` or `content`. If the environment assigns you a branch name (for example `claude/...`), use
  it, but still base it on `origin/dev` and target `dev`.

- **Pull requests target `dev`.** Only open a pull request into `main` when asked to make a release.
  A release is a pull request from `dev` into `main`; merging it deploys the site.
- **Hotfixes**, only when asked: branch from `main`, open a pull request into `main`, and after it
  merges, merge `main` back into `dev`.
- **Merge methods:** squash-merge pull requests into `dev`. Merge release pull requests from `dev`
  into `main` with a merge commit, never squash or rebase, so `main` and `dev` keep a shared
  history.
- Keep each pull request to one concern. Fill in the pull request template.
- Never force-push or rewrite history on `dev` or `main`.

## Every pull request into `dev` must

1. **Bump the version in `.VERSION`** exactly once, relative to the version on `dev` (see
   [Versioning](#versioning)).
2. **Add an entry to the top of `CHANGELOG.md`** for that version (see [Changelog](#changelog)).
3. **Pass `npm run validate`.**

CI enforces all three (`scripts/check-version.mjs` checks the version and changelog). Release pull
requests from `dev` into `main` do not bump the version again: they ship what is already on `dev`.

If `dev` moves on while your pull request is open and now has the same or a higher version, merge
`dev` into your branch, bump again on top of the new version, and move your changelog entry above
the new ones.

## Versioning

The project uses [Semantic Versioning](https://semver.org): `MAJOR.MINOR.PATCH`. `.VERSION` is the
single source of truth. Do not add a `version` field to `package.json`. The homepage shows the
version through `src/version.ts`.

Choose the bump by the most significant change in the pull request:

- **PATCH** (`0.1.0` → `0.1.1`): bug fixes, copy and content edits, small style fixes, performance
  improvements, refactors, dependency updates, documentation, and CI or tooling changes that add
  nothing visible.
- **MINOR** (`0.1.1` → `0.2.0`): new pages, sections, components or features, and noticeable visual
  or design changes. Reset PATCH to 0.
- **MAJOR** (`0.9.3` → `1.0.0`): `1.0.0` is the first public launch of the real site, replacing the
  under-construction page. After that, MAJOR is for a complete redesign or re-architecture, or for
  removing or renaming public URLs without redirects. Reset MINOR and PATCH to 0. Never bump MAJOR
  without the owner's explicit approval.

## Changelog

`CHANGELOG.md` follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Add the new entry
directly under the introduction, above all older entries:

```md
## [0.2.0] - 2026-10-20

### Added

- Projects section on the homepage.

### Fixed

- Navigation overlapping the header on small screens.
```

- Use the date the pull request is opened, as `YYYY-MM-DD`.
- Group items under `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed` or `Security`, in that
  order, and leave out empty groups.
- Write for a reader of the site's history: what changed and why it matters, not which files moved.
- Do not edit entries for versions that are already on `dev`, apart from fixing typos.

## Code conventions

- **Static by default.** Build pages and components as `.astro` files. Use a React (`.tsx`)
  component only when it needs client-side state or interactivity, and hydrate it with the least
  eager directive that works (`client:visible` or `client:idle` before `client:load`).
- **Performance budget.** Aim for 100 in every Lighthouse category. Avoid layout shift, use
  `astro:assets` (`<Image />`, `<Picture />`) for images, self-host fonts, and keep JavaScript
  small. Justify any heavy dependency (3D, animation, charting) in the pull request and load it
  lazily.
- **Accessibility.** Use semantic HTML, keep colour contrast at WCAG AA or better, make everything
  keyboard reachable, and honour `prefers-reduced-motion` for every animation.
- **Styling.** Use Tailwind utilities. Put shared design tokens in the `@theme` block of
  `src/styles/global.css`. Avoid ad-hoc CSS files.
- **Types.** No `any` and no `@ts-ignore`. Type component props with an `interface Props`.
- **Formatting and linting.** Prettier and ESLint are the source of truth; do not hand-format
  against them. Run `npm run format` before committing.
- **Dependencies.** Add them deliberately, use exact npm package names, and commit the updated
  `package-lock.json`.

## Deployment

- Deploys only happen through GitHub Actions on pushes to `main`. Do not run `firebase deploy` by
  hand unless the owner asks for it.
- The deploy workflow builds the site (the checks ran on the pull requests that brought the code to
  `main`), deploys `dist/` to the Firebase Hosting `live` channel, and then tags the commit
  `v<version>`.
- Keep each workflow run to one job: GitHub bills each job rounded up to the minute. Dependencies and
  firebase-tools come from `.github/actions/deps`, cached on the lockfile; pull requests into `main`
  get no preview deploy, since `dev`'s pull requests already had one. The firebase-tools version is
  pinned in `ci.yml`, `deploy.yml` and that action: change all three together.
- Every pull request into `dev` from a branch in this repository is also deployed to a temporary Firebase
  Hosting preview channel that expires after 7 days. The preview URL is commented on the pull
  request; check it before merging visual changes.
- Both need the `FIREBASE_SERVICE_ACCOUNT` repository secret and the Firebase project ID in
  `.firebaserc`. Never commit credentials, service account keys or `.env` files.
- The homepage's NJT Tracker figures (the chart, the dusk panel's riders since launch) read
  `src/data/njt-mau.json`. `npm run build` first runs `scripts/fetch-mau.mjs`, which refreshes that
  file from PostHog when the `POSTHOG_API_KEY` secret (a personal API key with query access) is set
  and keeps the committed snapshot otherwise. A refreshed file is a build artefact; commit it only
  to update the snapshot.
- The resume PDF is built too (`scripts/build-resume.mjs`, after `fetch-mau.mjs`): it fills
  `resume/template.pdf` with NJT Tracker's current figures and writes
  `public/files/Eric-Lammertsma-<date>.pdf`, which the site links to. Those PDFs, their list
  (`public/files/resumes.json`) and `src/data/resume.generated.json` are build artefacts and are
  not committed. The live site is the archive of past resumes (the latest and one per week): a
  build downloads the ones to keep, and the production deploy fails if it can't
  (`RESUME_ARCHIVE: required`). Edit the resume's fixed content by replacing the template with
  `scripts/resume/make-template.py`, never by hand.
- `.github/workflows/refresh.yml` calls `main`'s Deploy workflow once a day, so the live figures
  follow PostHog. It lives on the default branch (`dev`) because schedules only run there, and it
  never deploys `dev` itself: the called workflow checks out `main`. It needs `deploy.yml` on `main`
  to accept `workflow_call`, so changes to how the two connect must reach `main` together.
- Caching and security headers live in `firebase.json`. Files in `dist/_astro/` have hashed names
  and are cached for a year; everything else is revalidated on every request.
