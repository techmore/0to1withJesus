# Bible Study Welcome Guide

Static GitHub Pages site for a beginner-friendly, comprehensive guide to Jesus, Christianity, the Bible, historical context, listening paths, and supplemental resources.

**Live site:** https://techmore.github.io/0to1withJesus/

## Pages

- `index.html` for the home hub and resource library
- `reference.html` for vocabulary, Bible books in order, people, locations, timeline, Christian traditions, and quizzes
- `roadmap.html` for the interactive mastery tree and long-form learning path
- [Ministry self-study and sermon practice](https://techmore.github.io/0to1withJesus/roadmap.html#ministry-study) includes the twelve-week fellowship path, seminary reading course, and [printable review sheet](study/sermon-review.txt). Maintain the four annual courses in year-1.html through year-4.html. The roadmap indexes them and forwards earlier lesson bookmarks. Selecting a lesson title saves its position per year on this device.
- `quizzes.md` for quiz coverage planning, canon/chapter inventory, and source references

## Reference experience

The reference browser keeps one search active across every section. Section tabs show live match
counts so readers can see whether a person, place, doctrine, timeline event, or quiz set is relevant
before switching views.

## Project layout

- `index.html`, `reference.html`, `roadmap.html`, `quizzes.html`, `quiz-study.html`, `quizzes/*.html`, `prayer.html`, `poetry.html`, `resources.html` — one HTML file per page. Shared chrome (topbar nav rows, footer, skip link) is duplicated on purpose so every page works without JavaScript; `page-verify.mjs` keeps those copies from drifting apart.
- `topbar.js` — the only classic (non-module) script, loaded with `defer` by every page. It collapses both nav rows behind an accessible Menu button below 760px (Escape and outside clicks close it) and sets `aria-current="page"` on the link for the current page. Without JavaScript the full nav simply stays visible.
- `page-*.js` — per-page entry scripts (`page-home.js`, `page-poetry.js`, `page-prayer.js`, `page-resources.js`). Each page loads only the feature modules it needs.
- `prayer.html` ships its sections as static fallback markup inside `#prayer-sections`, wrapped in `<!-- prayer-sections:start/end -->` markers so the page works without JavaScript. `app-prayer.js` only renders client-side when that static copy is missing, and `page-verify.mjs` re-renders `prayer-data.js` in Node and fails if the static copy drifts. After editing prayer content, regenerate the block between the markers and bump the cache-bust stamp.
- `app-*.js`, `reference*.js`, `quiz-study.js`, `roadmap.js` — feature modules and renderers.
- `*-data.js` — pure content modules (resources, poetry, drawer topics, roadmap nodes, Bible books, …) with no DOM access.
- `styles.css` — the single shared stylesheet; the table of contents comment at the top maps its sections. Colours are semantic tokens (`--bg`, `--surface`, `--text`, `--ink`, `--line`, …) defined on `:root`, with a `@media (prefers-color-scheme: dark)` block that remaps them, so the site follows the reader's OS theme.

Cache busting: asset URLs carry a `?v=YYYYMMDD-N` stamp. Bump the stamp in the HTML files whenever JS or CSS changes (the tests assert the stamps stay uniform across pages; they intentionally do not hardcode the current value).

## Local preview

Open `index.html` directly or serve the folder with a simple static server:

```bash
python3 -m http.server 8000
```

If you prefer shortcuts, `make test` runs the verification suite and `make serve` starts the
static server.

The project pins Node 22 in `.nvmrc` (any Node 20+ works per the `engines` field in
`package.json`). The test suite has no npm dependencies and no longer needs Python.

## Verify

Run the smoke and page checks with:

```bash
npm test
```

The suite covers: module import safety, per-page entry wiring, canonical
navigation/footer/skip-link presence, the shared `topbar.js` script, uniform
cache-bust stamps, data shape checks, and HTTP 200s for every page served by a
built-in Node static server on a free port.

For deeper checks, `npm run audit` (or `make audit`) runs the full test suite
plus `audit.mjs`, which covers internal link/anchor resolution, duplicate ids,
module wiring (orphans), drawer topic reachability, glossary-term coverage,
Bible canon order, quiz duplicate detection, resource group validity, roadmap
prerequisite cycles, and accessibility spot checks. It is offline and
deterministic.

`npm run audit:links` checks every outbound URL against the live web. It needs
network access, so it is not part of the test suite; run it when external
resources change.

## Continuous Integration

Pushes and pull requests run `npm test` and the offline `node audit.mjs` through GitHub Actions
(`.github/workflows/ci.yml`, Node 22). If that check fails, fix the local test suite first and then push again.

## Accessibility and theming

- Skip link, landmark `<main id="top">`, visible focus rings, and `prefers-reduced-motion` support on every page.
- The topbar collapses into a Menu button on phones so the sticky header no longer covers half the screen.
- Light and dark themes follow `prefers-color-scheme`; there is no manual toggle yet.

## Screenshots

_Placeholder: add screenshots of the home hub, reference browser, and roadmap (light and dark) here._

## Roadmap note

The roadmap page uses a browser import map that loads React and React Flow from `esm.sh`. The local
verification scripts confirm the HTML shell and script wiring, but the interactive flow itself still
depends on the browser resolving those remote modules.

## Deploy

Push to GitHub and enable GitHub Pages from the repository settings. The site is static and does not require a build step.

Part of [Techmore](https://techmore.github.io/pages/repos/).
