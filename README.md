# +EDGE app

One native screen, built to judge whether a native app is worth it: **NFL This Week's Matchups** from the
Weekly Gridiron Board, as a React Native (Expo) app for iPhone and Android.

Ryan decided on Nov 30, 2026 to build +EDGE as a native app, every screen native; this trial screen is
the first. Conventions: `CONVENTIONS.md`. The app's colours and team colours come from the website
(`npm run sync-theme`), never typed in by hand.

This repo is separate from the live sites. Nothing here changes rhyman7.github.io, the dashboards, the
value boards or any scheduled task. Plan: Project doc `claude/plan-native-trial-screen-2026-11-26.md`.

## Run it on your phone (Windows, free)

1. Install **Expo Go** on the iPhone from the App Store.
2. In Command Prompt:
   ```
   git clone https://github.com/rhyman7/gridiron-app
   cd gridiron-app
   npm install
   npx expo start
   ```
3. A QR code appears. Scan it with the iPhone camera, with the phone and the computer on the same Wi-Fi.
   The app opens in Expo Go. Leave the Command Prompt window open while you use it.

If Windows asks whether to allow Node through the firewall, allow it on private networks.
If the phone can't connect, stop it (Ctrl+C) and run `npx expo start --tunnel` instead.

**If Expo Go says the project is not compatible:** Expo Go from the store runs one Expo version at a
time. This project is on SDK 58 (moved from 57 on Nov 26, 2026, when the store app had changed). When
Expo Go moves on again the project needs a one-step upgrade; tell Claude.

After pulling a change that moves the Expo version, run `npm install` again before `npx expo start`.

## What the screen does

- This week's NFL games as cards, grouped by day and kickoff time.
- Team blocks in the team's color, lettered in its secondary color (the website's own rule, never black).
- Spread and total, what they opened at when they have moved, implied scores, the value board's line
  and any bet it flags.
- Stadium and city; "Indoors" for indoor games; the kickoff forecast for outdoor games, with no label.
- Find a team, and the Conferences filter (AFC, NFC and their divisions).
- Pull down to refresh. If a refresh fails it keeps what was on screen and says so.
- Tap a game to open the website's matchup page inside the app.

## Where the data comes from

The same files the website publishes: `rhyman7.github.io/nfl/data/data.json` and the value board's
feed `fb-value-board/docs/feed/nfl.json`, plus Open-Meteo for the forecast. No new data and no
Odds API credits.

## Different from the website, on purpose

- **No live scores.** The website reads them from ESPN. A game that has kicked off shows "Under way"
  until the site's data has the final score.
- **The line** is the value board's market line when its feed has the game, otherwise the week's line
  in the site's data. The website also reads a live line from ESPN, so the two can differ slightly.
- NFL only. No college, packets, PDFs, alerts, sign-in or offline copy.

## For whoever works on this next

```
npm test            # data rules and the team-color rule (27 tests)
npm run typecheck
npm run preview     # web build in dist/, for a phone-width look in a browser
```

- `src/lib/games.ts` holds the line, implied-score, grouping and filter rules, ported from
  rhyman7/nfl `common.js` and `matchups.js`. `src/lib/teamColors.ts` is a port of `teamcolors.js`;
  a test checks every team's block against the website's output. Change the site and this together.
- Uses only modules included in Expo Go. Adding a library with native code means a development build.
