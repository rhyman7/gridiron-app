# Conventions: +EDGE app (rhyman7/gridiron-app)

Read this before changing anything in this repo, and update it in the same pull request whenever a
convention changes. Expo specifics are in `AGENTS.md`; the design rules are rhyman7.github.io's
`DESIGN.md`, which applies to the app as well as the site.

## What this is

- Ryan is building +EDGE as a native app (decided Nov 30, 2026), every screen native: the website's
  pages are rebuilt as app screens, not shown inside the app. The one screen so far is the Nov 26, 2026
  trial, NFL This Week's Matchups (plan: Project doc `claude/plan-native-trial-screen-2026-11-26.md`).
  Its "tap a game opens the website's matchup page" is a leftover of the trial and goes when the
  native matchup screen is built.
- Read-only: the app shows files the website already publishes. Nothing here changes the site, the
  dashboards, the value boards or any scheduled task.
- Expo SDK 58, because that is what Ryan's Expo Go runs. Moving the SDK is his call.

## The theme comes from the site

- `src/theme.ts` and `src/generated/teams.ts` are **generated** by `npm run sync-theme`
  (`scripts/sync-theme.mjs`) and never edited by hand:
  - colours, corners: `https://rhyman7.github.io/design/tokens.json`, look `edge` (written from the
    site's `site.css` by its `scripts/tokens.py`); names are the site's `--wgb-*` names in camelCase.
    `R.block` (12) and `R.pill` are DESIGN.md's "Shape" rule, which the site sets per class.
  - fonts: the site's Archivo and Archivo Narrow, bundled from `@expo-google-fonts`; the sync stops
    with an error if the site's fonts change, so a new font is bundled on purpose.
  - team colours: `https://rhyman7.github.io/nfl/teamcolors.js`. The sync runs the site's own file and
    stores its table, its exceptions (`TC_EXCEPT`) and what its `teamColors()` gives each team
    (`SITE_BLOCKS`); the tests hold `blockColors()` to that, team by team.
- **Screens use only `C`, `R` and `F`.** No colour, radius or font name typed into a screen. The one
  allowed literal is a black scrim behind a modal sheet (`rgba(0,0,0,0.6)`).
- **When the site's look changes:** run `npm run sync-theme`, check the app in Expo Go, open a pull
  request with the two regenerated files. `--tokens <file>` / `--teams <file>` read local copies for a
  site change that isn't merged yet.
- **The Checks Action** (`.github/workflows/theme.yml`) runs typecheck, the tests and
  `npm run check-theme` on every pull request, on main and once a day; it fails when the site has
  changed since the last sync.

## How changes get made

- Pull requests; Ryan merges. One topic per pull request.
- Before asking for a merge: `npx tsc --noEmit`, `npx jest`, `npm run check-theme`, and a before and
  after picture when anything visible changes. Ryan checks on his iPhone in Expo Go.
- College football team colours (rhyman7/cfb `teamcolors.js`, keyed by team name) join the sync when
  the first college screen is built.
- Lint: `npx expo lint` is not set up in this repo yet (it installs its config on first run); set it up
  in its own pull request.
