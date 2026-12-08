# VISIST × Padukone School of Badminton

The PSB academy portal, built on the Academy Assessment Portal's backend (SportsIntelligence `assetmgmt`). It always works with live data: sign in with the academy's Academy Assessment Portal account, and every change is saved to the backend.

It keeps the supplied **psb-skill-badges.html** award engine, role menus and official level/badge artwork, and adds:
- batch-aware scheduling
- full-collection plus-one eligibility
- at most three teaching groups per session

## Run

1. Set where the backend is in `js/config.js`: `window.PSB_CONFIG={apiBase:'https://<assetmgmt host>'}`. Leave `apiBase` empty if the portal is served from the same origin as the backend.
2. Serve the folder with `npm start` (any static web server works). Python 3 and a modern browser are needed; there is no build step.
3. Sign in with the academy admin account (role `enterprise_root_owner`). Other account types are refused.

The backend needs the **academy-workspace module** (SportsIntelligence-backend, branch `feature/academy-workspace-psb`). `docs/backend-integration.md` lists every endpoint the portal uses.

## What it does

- **Sign-in:**
  - The session survives reloads.
  - Sign out is in the account menu and in Settings.
- **Data from the backend:**
  - Venues come from locations; coaches and players come from the academy endpoints.
  - Batches, player profiles, badge history, settings, curriculum and activity come from `/assetmgmt/academy-workspace/*`.
- **Saving:** every change saves automatically.
  - **New players** need a parent's mobile, date of birth and gender.
  - **New coaches** need a mobile number.
  - Both are created in the Academy Assessment backend, so they also appear in the coach app.
- **Booking:**
  - Booking a player creates an assessment at that venue and date, using the recording module linked to the level in Settings, and adds the player.
  - Removing the last player deletes that empty PSB-created day, but only while nothing has been recorded on it.
- **Assessment day** (the **Open day** button on a planner venue, the same flow as the Academy Assessment Portal):
  - **Players:** the roster, the recording coach, and links to the SmartAssessments app, which coaches use to record.
  - **Attendance:** mark players Present or Absent, then close attendance. This locks the roster and opens recording. Absent players can be booked onto the next day of that level.
  - **Recording:** each player's videos per skill, as they are uploaded from the app.
  - **Reports:** submit for review, generate and download reports (one at a time or all as a ZIP), and mark the day complete.
  - A player's uploaded videos and per-clip reports are in their profile, under **Videos**.
- **Updates from elsewhere:**
  - Results and edits made on other devices arrive every 15 seconds without a reload.
  - The header shows a status badge only when something is wrong: *Offline · retrying* or *Not saved*.
  - If the server is down, writes retry automatically. If it rejects a change, the portal says why and shows the saved data again.

## Roles

- **Academy account:** Academy overview, Players, Coaches & venues, Assessment planner, Curriculum & rules, Skill mapping and Settings.
- **Head coach:** overview, Players, Coaches & venues and planner, across every venue.
- **Coach:** My players, Day plan and Assessment planner, for their own players only.

Head coach vs coach is a PSB setting stored in the academy-workspace module. Coaches can't sign in to the portal yet: the academy account previews their views with **View as**.

## Workspace behaviour

- **Profiles:**
  - Badge board, history and family view, with per-video and best scores.
  - Selecting a badge opens its skill detail.
- **Day plan:**
  - Pick a training batch and mark who is present, and get at most three teaching groups.
  - Shared missing skills come first, and each focus lists its mapped drills.
- **Planner:**
  - Academy-defined assessment dates, manual Add students, batch rosters, and per-player Completed / Not completed.
- **Eligibility:**
  - Current and immediate plus-one collections.
  - Each attempt covers a full four-skill collection.
  - Cleared collections can't be repeated.
- **Training batches:**
  - Coach, venue, days and times.
  - Overlapping sessions for the same coach are rejected.
- **Awards:**
  - Per-video best scores, with the ordered-column or count rule from the reference.
- **Settings:**
  - Assessment weekday per level, fifth-week policy, notice period, and the recording module per level.

**Scores:** results reach the portal as badge attempts in the academy-workspace module. The AI pipeline doesn't produce 0–100 scores yet; see "Still open" in the integration doc.

## Files

- `index.html`: the portal shell.
- `js/config.js`: where the backend is.
- `js/psb-api.js`: API client and data mapping.
- `js/psb-live.js`: sign-in, loading, saving and polling.
- `js/coaching-logic.js`: pure eligibility and teaching-group algorithms.
- `js/workspace.js`: award engine, calendar, batches, booking and every screen.
- `workspace-reference.css`, `workspace-skin.css`: layout and VISIST styling.
- `reference/psb-skill-badges.html`: unchanged copy of the supplied source; SHA-256 `e7f0b7565d7a38bdd6ea5b5291ba6a1e538d8458f6841d49a06232100e4fce65`.
- `docs/backend-integration.md`: the API contract.

### Development only (not loaded by the portal)

- `tests/fixtures/sample-academy.js`: a fictional sample academy (54 players), used by the unit tests and the local mock backend.
- `tools/mock-backend.mjs`: a local stand-in for the backend with the same API shapes, for development without a server. Run `npm run live`, open http://127.0.0.1:4300 and sign in with `admin@psb.test` / `psb-demo-2026`.
- `js/app.js`, `js/data.js`, `js/state.js` and the other older modules are kept for compatibility tests only; `index.html` doesn't load them.

## Validation

```sh
npm run check        # syntax
npm test             # unit tests: award engine parity with the reference, eligibility, teaching groups, API mapping
npm run test:live    # browser, against the local mock backend
PSB_API_BASE=… PSB_EMAIL=… PSB_PASSWORD=… npm run test:real   # browser, against a real local or staging backend
```

The browser suites need Playwright; set `PLAYWRIGHT_PATH` if it isn't installed in the project. `test:real` adds a test coach, player and assessment to the academy it signs in to, so never point it at production.
