# VISIST × Padukone School of Badminton

The portal retains the supplied **psb-skill-badges.html** award engine, role menus, source assessment history and simulator. Approved extensions provide batch-aware scheduling, full-collection plus-one eligibility and a maximum of three teaching groups per session. PSB branding, VISIST green and official level/badge artwork remain unchanged.

## Run

```sh
npm start
```

Open **http://127.0.0.1:4173/**. Python 3 and a modern browser are required. No installation or build step is needed. If port 4173 is occupied, check whether the portal is already running there.

## Workspace behaviour

- **Academy account:** Academy Dashboard, Players, Coaches, Venues, Assessment Planner, Curriculum, Skill Mapping and Settings.
- **Head coach:** Academy Dashboard, Players, Coaches, Venues and Assessment Planner; sees every player across venues and can reassign coaches inline.
- **Coach:** My Players, Day Plan and Assessment Planner; works with assigned players and can add a player within their own scope.
- **Player intake:** optional parent WhatsApp and an explicit coach/venue/time-slot batch. New players start at Spark with zero skill badges.
- **Profiles:** Badge board, History and Family view (phase 2), including per-video scores, best scores, attempt history, direct booking and simulated family sharing. Selecting a badge opens its full skill detail; Back restores the player profile and badge focus.
- **Curriculum:** responsive badge collections with the official teaching standards and assessment checklists in accessible detail dialogs.
- **Overview:** metrics, coach bars and badge bottlenecks open scoped player or award records; next assessment planning is directly accessible.
- **Day plan:** select an actual training batch, mark its present students and receive at most three groups. Shared missing/unassessed skills take priority over separate immediate gaps. Repeated failures can justify focused individual support. When no valid common target exists, a guided group practises the listed drills together in sequence; it is not multiple hidden parallel groups. Completed players continue practice within the same three-group cap. Every focus shows mapped drills and its exact teaching target.
- **Skills to run (PSB F-01):** on an assessment day each player runs only the skills they still need at that level, in order. A **Needed only / All skills** switch on the Assessment planner and the player profile shows either list.
- **VISIST skill sheet (F-02):** each Day plan drill shows the VISIST skills it maps to (from the backend's `skills.yaml`) and whether the badge is fully, partly or not yet covered. The mapping is `VISIST_MAP` in `js/workspace.js`.
- **December review:**
  - Menu and page names use a capital letter for every word. Coaches and Venues are separate pages, and Training Batches sit on Venues.
  - The dashboard opens with four coloured summary cards (Players, Skill Badges Earned, Level-ups, Need Attention). The top-bar date is larger.
  - Curriculum shows **Badge Criteria** at the top, a criteria line for each collection and skill card, and "Badge Criteria" in the skill pop-up. All criteria text follows the threshold and level rule in Settings.
  - A player opened from a dashboard list (for example Skill Badges Earned) or a coach profile shows a **Back to …** link. Player tabs switch without redrawing the window, and the arrow keys move between them.
  - The Players list, dashboard drill-down lists and the planner's assigned players show 10 rows per page, with **Full View** for all rows. Players can be sorted by clicking a column header, and drill-down lists by newest or name. A new filter or search returns to page 1, and a newly added player's page opens.
  - Coach cards show a large photo (initials until photos arrive), role, venues, batches and labelled numbers. Venue cards show the coaches, the batches and the same numbers. A photo can be a file under `assets/`, for example `photo:'assets/coaches/divya.jpg'` on a coach or venue.
- **Drill counts and post-session checklist (F-03, F-04):** each player shows how many times they have done their drill. **After the session**, the coach ticks each drill the group ran and rates it positive, neutral or negative; ticked drills count for every player present. On this branch the checklist is kept for the browser session only; saving it needs the backend connection.
- **Planner:** academy-defined assessment dates, manual Add students, batch/time-slot rosters and per-student Completed / Not completed status. Coaches work within their assigned scope. Picker search/filter/save/cancel preserves other batches, hidden coach assignments and completed history. Recording and its sequence remain outside this page.
- **Assessment eligibility:** current and immediate plus-one collections are readily available in profiles and the planner. Each attempt covers the full configured collection (four official skills), never a single skill. A Scout player can attempt the four Champ-named skills in the Star collection; this does not skip to the final Champ collection. Cleared collections and beyond-plus-one attempts are rejected in booking and scoring. Pending future rosters stop showing newly cleared collections; historical attempts/awards remain intact.
- **Training batches:** academy/head coaches add and edit coach, venue, training days, start and end times on the Venues page. Players have explicit batch assignments; reassignment revalidates coach/venue. Overlapping sessions for the same coach are rejected. Seeded timings are editable sample schedules derived from the source coach/venue fixture, not confirmed PSB operating data. New assessment attempts snapshot their batch timing; existing historical records remain unchanged.
- **Awards:** follow the reference’s per-video scores and best-score accumulation. The default ordered-column rule and alternative count rule behave exactly as in the HTML.
- **Settings:** academy-only ordinal weekday per level, fifth-week policy and notice period apply immediately. Student assignment is always manual.
- **Skill mapping:** library skills → editable skill sets → badge columns, including drag/drop, renaming, remapping and New skill set.

The previous manual Cleared/Not cleared form, result references, separate booked-assessment management, fitness workflow, rescheduling dialogs, custom curricula, Reports and isolated simulation workspace are **not part of the active UI**. The approved coaching/batch rules above supersede the reference where explicitly described.

## Event simulator and scenarios

The simulator is a **non-modal side panel** operating on the same workspace. Its Assessment result, Onboard, Rules and Event log tabs retain the reference controls: AI-score sliders, Re-roll, All pass, Submit to AI scoring, prior skill, placement, threshold replay and count/column rule comparison. New submissions enforce the same current/plus-one, full-collection, batch and cleared-collection guards; importing/replaying existing history does not erase older records.

**Seeded academy** retains the source’s 18 players and history, plus 36 additional fictional test profiles. **4-athlete dry run** uses Aarav Kumar, Diya Nair, Kabir Singh and Myra Reddy. The reference fixture clock starts on **17 November 2026** and advances through assessment events. Closing the simulator retains changes in the current workspace.

All scores, video playback placeholders and family-sharing actions are simulated, as in the supplied HTML. There is no external evaluator, messaging service, authentication or server database.

## Storage

The workspace uses the reference’s **in-memory state**. Reloading restores the seeded academy and default settings, while keeping the selected account in the current browser tab via a separate session-storage preference. Scenario changes replace workspace data as in the reference; library/mapping edits follow the reference’s shared runtime configuration.

Previously saved portal records under `visist-demo-v1` are **neither loaded nor overwritten**. The former modules remain in the repository for historical comparison and compatibility checks; `index.html` does not load them.

## Active files

- `index.html`: VISIST shell and source-compatible DOM.
- `js/coaching-logic.js`: pure eligibility and bounded teaching-group algorithms, loaded before the workspace.
- `js/workspace.js`: source award/calendar controller plus batch state, guarded booking/scoring, coaching views, output escaping and presentation adapters.
- `workspace-reference.css`: reference component structure.
- `workspace-skin.css`: VISIST visual identity and responsive adaptations.
- `reference/psb-skill-badges.html`: unchanged copy of the supplied source; SHA-256 `e7f0b7565d7a38bdd6ea5b5291ba6a1e538d8458f6841d49a06232100e4fce65`.

## Validation

```sh
npm run check
npm test
```

`tests/workspace-parity.test.js` compares the unchanged award/calendar/role functions, score history (apart from added batch metadata), scoring outcomes, rule replay and family-sharing ledger against the supplied HTML. New tests cover eligibility, timing-aware assignments and teaching groups. It also checks that legacy browser storage is unused and user-authored names render safely. The earlier domain tests remain as compatibility checks for inactive code.

The active browser suites are `browser-workspace`, `browser-workspace-after-refresh`, `browser-workspace-responsive`, `browser-day-badges`, `browser-experience`, `browser-planner`, `browser-compact` and `browser-coaching-rules` in `tests/`. `coaching-logic.test.js` tests the pure algorithms. Run them only in an isolated browser session. The other browser scripts describe the retired controller and are not acceptance tests for this workspace.

Latest verification: **132 unit/compatibility checks** and **346 targeted browser assertions** passed, covering full workflows, reload/storage, every role destination, responsive dialogs, all sixteen badge pop-ups, full-collection plus-one and cleared-level exclusion, batch administration, scoped assignments, completion/history and teaching-group drill targets.

The default seeded academy includes **54 fictional players (18 per coach)**: the original 18 plus 36 additional test players across the five existing batches. Cases include new starters, different missing badges, Scout-to-Champ-skill plus-one candidates, repeated failures, final-collection learners and completed all-16-badge players. Refresh restores this expanded dataset; the four-athlete dry-run remains unchanged.
