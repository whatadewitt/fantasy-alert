# fantasy-alert

Yahoo fantasy baseball lineup alerter. Runs on a Mac mini, checks your teams
throughout the day, and pushes notifications to your iPhone / Mac / Windows
machine via [ntfy.sh](https://ntfy.sh) when something needs your attention.

## Alert conditions

1. **Empty slot** — an active position slot (not BN/IL) has no player for today.
2. **Not in MLB lineup** — an active fantasy hitter isn't in their MLB team's
   posted lineup today.
3. **Status change** — a rostered player's status flipped (e.g. → IL, DTD, NA).
4. **SP probable, not started** — a rostered starter is MLB's probable pitcher
   today but isn't in an SP slot.

## One-time setup

1. Create a Yahoo developer app at https://developer.yahoo.com/apps/.
   - **Application Type:** Web Application
   - **Redirect URI:** `http://localhost:7878/auth/callback`
   - **API Permissions:** Fantasy Sports → Read
2. Copy `.env.example` to `.env` and fill in `YAHOO_CLIENT_ID` and
   `YAHOO_CLIENT_SECRET`. Change `DEFAULT_NTFY_TOPIC` to a long random string.
3. `npm install`
4. `npm run refresh-chadwick` — downloads the Yahoo↔MLB player id map.
5. `npm start` — starts the web server and the in-process scheduler.
6. Open http://localhost:7878, click **Sign in with Yahoo**, and pick which
   teams you want to monitor. Optionally set a per-team ntfy topic.
7. Install the ntfy app on your devices and subscribe to your topic(s):
   - iOS: https://apps.apple.com/app/ntfy/id1625396347
   - macOS: https://ntfy.sh/docs/subscribe/desktop/
   - Windows: https://ntfy.sh (web) or the desktop app
8. `npm run install-launchd` — registers a launchd agent so the process
   starts at login and is restarted if it crashes.

## Running ad-hoc

```sh
npm start                # run foreground, ctrl-c to stop
DRY_RUN=1 npm start      # don't POST to ntfy, log alerts instead
```

## Layout

See [plan](../.claude/plans) and `src/` — the scheduler, web app, Yahoo
client, MLB client, and alert check modules are each in their own directory.

## Data files

Everything mutable lives in `data/` (gitignored):
- `tokens.json` — Yahoo OAuth tokens, managed by `yahoo-fantasy`.
- `config.json` — which teams to monitor and their ntfy topics. Written by
  the web UI, don't hand-edit.
- `state.sqlite` — dedup table, status log.
- `chadwick-people.csv` — player id map, refreshed by `npm run refresh-chadwick`.
