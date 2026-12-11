# eric.lammertsma.com

The personal, resume and portfolio website of Eric Lammertsma, live at
<https://eric.lammertsma.com>.

The site is currently an "under construction" placeholder while the environment is set up.

## Tech stack

- **[Astro 7](https://astro.build)** renders every page to static HTML at build time and ships no
  JavaScript unless a component needs it, so top Lighthouse scores are the default. It also brings
  image optimisation and view transitions.
- **[React 19](https://react.dev) as Astro islands** gives access to the React ecosystem (for
  example Three.js through React Three Fiber, or Motion) for the interactive and visual showpieces,
  hydrated only where they are used.
- **[Tailwind CSS 4](https://tailwindcss.com)** for utility-first styling with CSS-first design
  tokens and only the CSS that is actually used.
- **TypeScript** with Astro's `strictest` settings across `.astro`, `.ts` and `.tsx` files.
- **ESLint** (with accessibility rules) and **Prettier** (with Tailwind class sorting).
- **[Firebase Hosting](https://firebase.google.com/docs/hosting)** on the free Spark plan: a global
  CDN, free SSL for the custom domain, and atomic deploys with one-click rollback.
- **GitHub Actions** checks every pull request and deploys every push to `main`.

## Getting started

Requirements: Node.js 24 LTS (see [`.nvmrc`](./.nvmrc); `nvm use` picks it up) and npm.

```sh
npm ci
npm run dev
```

The dev server runs at <http://localhost:4321>.

## Scripts

| Command                   | What it does                                                           |
| ------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`             | Start the dev server with hot reload.                                  |
| `npm run build`           | Build the static site into `dist/`.                                    |
| `npm run preview`         | Serve the production build locally.                                    |
| `npm run format`          | Format all files with Prettier.                                        |
| `npm run format:check`    | Check formatting without changing files.                               |
| `npm run lint`            | Lint with ESLint (`npm run lint:fix` fixes what it can).               |
| `npm run typecheck`       | Type-check the project with `astro check`.                             |
| `npm run version:check`   | Check that `.VERSION` is valid and matches the newest changelog entry. |
| `npm run validate`        | Run every check CI runs, then build.                                   |
| `npm run firebase:serve`  | Build, then serve `dist/` with the Firebase Hosting emulator.          |
| `npm run firebase:deploy` | Build and deploy by hand (normally CI does this).                      |

## Project structure

```text
.
├── .github/
│   ├── workflows/ci.yml        # Checks on pull requests into dev and main, and on pushes to dev
│   ├── workflows/deploy.yml    # Deploys to Firebase Hosting on pushes to main
│   └── pull_request_template.md
├── public/                     # Copied to the site root as is (favicon, robots.txt)
├── scripts/check-version.mjs   # Enforces the versioning and changelog rules
├── src/
│   ├── layouts/                # Page shells (<html>, <head>, metadata)
│   ├── pages/                  # One file per route
│   ├── styles/global.css       # Tailwind entry point and design tokens
│   └── version.ts              # Exposes .VERSION to the site
├── .VERSION                    # Current version (single source of truth)
├── astro.config.mjs
├── firebase.json               # Hosting config: clean URLs, caching, security headers
├── CHANGELOG.md
└── CLAUDE.md                   # Rules for contributors and Claude
```

## Workflow

```text
feature branch ──PR──▶ dev ──release PR──▶ main ──GitHub Actions──▶ Firebase Hosting
```

1. Branch from the latest `dev`: `git switch -c feat/my-change origin/dev`.
2. Make the change, bump [`.VERSION`](./.VERSION) and add an entry to [`CHANGELOG.md`](./CHANGELOG.md).
3. Run `npm run validate`, push, and open a pull request into `dev`. CI must pass, and a preview
   deploy of the branch is linked in a comment on the pull request.
4. To release, open a pull request from `dev` into `main`. Merging it deploys the site and tags the
   release `vX.Y.Z`.

Versions follow [Semantic Versioning](https://semver.org). The full rules for branches, versions
and the changelog are in [`CLAUDE.md`](./CLAUDE.md).

## Deployment

[`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) runs on every push to `main` (and
can be started by hand from the Actions tab). It builds the site (the checks already ran on the pull
requests), deploys `dist/` to the Firebase Hosting `live` channel and tags the commit with the
version. Workflows restore `node_modules` and firebase-tools from a cache keyed on the lockfile
(`.github/actions/deps`), so each run is one job of well under a minute.

The build pulls NJT Tracker's figures from PostHog (`scripts/fetch-mau.mjs`), and
[`.github/workflows/refresh.yml`](./.github/workflows/refresh.yml) runs that deploy on `main`
once a day, so the live figures stay current. Both need the `POSTHOG_API_KEY` repository secret: a
PostHog personal API key with read access to queries for the NJT Tracker project. Without it the
build keeps the committed snapshot in `src/data/njt-mau.json`.

The build also makes the resume PDF (`scripts/build-resume.mjs`): `resume/template.pdf`, the
designed resume with NJT Tracker's changing figures cut out, filled in with the current ones and
saved as `/files/Eric-Lammertsma-<date>.pdf`, dated the day it is built in New York. The site links
to the latest, `/resume` forwards to it, and `/files/resumes.json` lists what is kept: the latest
and the first of each week, which is Sunday night's, as the daily refresh runs early on Monday. Kept
resumes are carried over from the live site on every deploy, so a production deploy fails rather
than lose them when the live site can't be read. To change the resume's design, replace the template:
`python3 scripts/resume/make-template.py <new resume>.pdf resume/template.pdf` (the slots it cuts
are listed at the top of that script).

Every pull request from a branch in this repository also gets a preview deploy: CI deploys the
build to a temporary Firebase Hosting channel that expires after 7 days and comments its URL on
the pull request. Until the `FIREBASE_SERVICE_ACCOUNT` secret exists, this step is skipped with a
warning.

### One-time setup

1. **Create the Firebase project.** In the [Firebase console](https://console.firebase.google.com),
   create a project on the free Spark plan and enable Hosting. Put its project ID in
   [`.firebaserc`](./.firebaserc) (currently the placeholder `eric-lammertsma-com`).
2. **Create a deploy service account.** In
   [Google Cloud IAM → Service accounts](https://console.cloud.google.com/iam-admin/serviceaccounts)
   for that project, create a service account (for example `github-deploy`) with the roles
   **Firebase Hosting Admin** and **API Keys Viewer**, then create a JSON key for it.
3. **Add the GitHub secret.** In the repository's Settings → Secrets and variables → Actions, add
   the whole JSON key as a secret named `FIREBASE_SERVICE_ACCOUNT`, then delete the downloaded key.
   (`firebase init hosting:github` can do steps 2 and 3 for you, but it names the secret
   differently and offers to overwrite the workflows, so decline those prompts or rename the
   secret.)
4. **Connect the domain.** In Firebase console → Hosting → Add custom domain, add
   `eric.lammertsma.com` and create the DNS records it shows at your DNS provider. Firebase
   provisions the SSL certificate.
5. **Protect the branches.** In Settings → Rules → Rulesets, require a pull request and the passing
   `Validate` check for `main` and `dev`, and block force pushes. Optionally, in Settings →
   Environments → `production` (created by the first deploy), allow deployments from `main` only.
