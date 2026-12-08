# PSB portal ↔ Academy Assessment backend

The portal talks to the SportsIntelligence `assetmgmt` service, the same backend the Academy Assessment Portal uses. Every contract below was checked against that code and a running local copy of it (7 Dec 2026).

**Who can sign in:** the academy admin account (role `enterprise_root_owner`). The academy is that account: `academyId` = the admin's `_id`. Other roles are refused on the login screen, and their session is closed.

All responses have the shape `{code, message, data}`, and the HTTP status equals `code`. Error messages look like `INVALID_GENDER. Select the student's gender`; the portal shows only the sentence. CORS is open (`*`), so the portal can live on any host.

## 1. Existing endpoints the portal uses

| Purpose | Endpoint | Notes |
|---|---|---|
| Sign in / out | `POST /assetmgmt/admin/login`, `POST /assetmgmt/admin/logout` | Login returns `data.token.token`, `data.role` and `data.academyProfile.academyName`. A bad token returns **401**, which takes the portal back to sign-in. |
| Venues | `GET /assetmgmt/locations` | `[{_id,name,value,isActive}]`. New assessments are sent `location: value`. |
| Coaches | `GET /assetmgmt/academy/coaches?limit=0` | `limit=0` means all; the default is 10. |
| Players | `GET /assetmgmt/academy/players?limit=0` | A player's coach is `roleAssociation.associates[0]`; `profileData.dob` is `DD-MM-YYYY`. |
| Add a coach | `POST /assetmgmt/academy/coaches` `{name, phone:{cc,number}}` | Returns the coach (`_id`). If the phone is already one of this academy's coaches, returns 200 `COACH_ALREADY_EXISTS` with that coach. If the phone belongs to a player, returns 409. |
| Add a player | `POST /assetmgmt/academy/players` `{name, phone:{cc,number}, gender, dob, coachId?}` | Returns 201 `{user:{_id}, created:true, linkedCoach}`. **Gender and DOB are required.** The name must be letters only (≤ 50). If the phone is already this academy's player, returns 200 with `created:false`. If the phone belongs to another academy, a coach or an account being deleted, returns 409. |
| Recording modules | `GET /assetmgmt/academy-assessment/modules` | Linked per PSB level in Settings. |
| Assessments in a date window | `GET /assetmgmt/academy-assessment?startDate&endDate&page&limit=100` | Returns `data:{assessments, pagination:{totalPages}}`. |
| Create an assessment day | `POST /assetmgmt/academy-assessment` `{name, date, location, assessmentType, attendanceRequired:true}` | Name + date must be unique. The PSB name format is `PSB <Level> · <Venue> · <date>`. Fails with 400 `TAG_MISSING` until the module's skill tags exist in `tags`. |
| Roster | `GET/POST /assetmgmt/academy-assessment/:id/participants`, `DELETE …/participants/:participantId` | POST takes `{students:[{userId,name,phone,phoneCc,gender,age}]}`, at most 100 per call. DELETE returns 409 once attendance is closed. |
| Remove an empty day | `DELETE /assetmgmt/academy-assessment/:id` | The portal does this only for its own `PSB …` days with no one left, while the state is still `CREATED` or `ONBOARDED`. |

### Assessment day workflow (the Assessment Portal's flow, inside PSB)

Recording itself happens in the **SmartAssessments** coach app (`ai.visist.smartassessments`). The portal runs the rest of the day from the **Open day** button on each planner venue.

States: `CREATED` → `ONBOARDED` (players added) → `RECORDING_IN_PROGRESS` (attendance closed) → `RECORDING_COMPLETE` (submitted for review) → `ASSESSMENTS_COMPLETE`.

| Step | Endpoint | Notes |
|---|---|---|
| Day detail | `GET /assetmgmt/academy-assessment/:id` | Gives `state`, `attendanceSession` and `attendanceData.coach`. |
| Recording coach | `PATCH /assetmgmt/academy-assessment/:id` `{'attendanceData.coach':{name,phone,phoneCc,exists:true,coachId}}` | Linked when the day is created: the venue's head coach, otherwise the coach of most booked players. This coach records the day in the app, so it can be changed on the Players tab. |
| Players and capture status | `GET …/:id/participants` | Per player: `attendanceStatus`, `skillStatus{skill:{status,postId}}`, `completedSkills/totalSkills`. |
| Attendance draft | `PUT …/:id/attendance-session/marks` `{marks:[{participantId,status}]}` | Saved as marks are made. |
| Close attendance | `POST …/:id/attendance-session/close` `{marks}` | Needs every player marked; returns 409 with `missingParticipantIds` otherwise. After closing, the roster is **locked**: adding or removing players returns 409 (subCode 6106), so the planner refuses those changes. |
| Submit for review | `POST …/:id/request-review` | Allowed once at least one present player has every video. |
| Report status | `GET …/:id/match-review/status` | Per player: uploaded/expected/reviewed posts, `isEligible`, `existingReport`, `matchReviewStatus`. |
| Generate reports | `POST …/:id/match-review/generate` `{participantIndex}`, `POST …/:id/match-review/generate-bulk` | Downloads come from `existingReport`. **Download all** builds a ZIP in the browser. |
| Mark day complete | `PATCH …/:id` `{state:'ASSESSMENTS_COMPLETE'}` | Offered once every eligible report is ready. |
| Player videos (profile → Videos) | `GET /assetmgmt/allposts?playerId&page&limit`, `POST /assetmgmt/post/:id/reports` | `allposts` returns `{success, posts, totalPosts}`, not the usual `data` shape. |

**Absent players:** the portal doesn't use the backend's make-up assessment. It books absent players onto the next day of the same level at that venue (one that isn't closed), which goes through the normal booking path.

## 2. New module: `/assetmgmt/academy-workspace/*`

This is the PSB-specific data the backend didn't have. It is built in **SportsIntelligence-backend, branch `feature/academy-workspace-psb`**:
- model: `assetmgmt/routes/models/academyWorkspace.js`
- service: `services/academyWorkspace.js`
- controller: `controllers/academyWorkspace.js`
- routes: `routes/academy-workspace.js`, mounted in `routes.js`
- tests: `assetmgmt/test/academyWorkspace.test.js`

Every route requires the academy admin, and every document is scoped to that admin's `academyId`. Coach, player and venue ids are checked to belong to the academy.

| Method & path | Body | Result |
|---|---|---|
| `GET /sync?since=<ISO>` | none | `{serverTime, full, config, staff[], batches[], profiles[], attempts[], activity[]}`. Without `since`, returns everything. With it, returns only records changed after it; deleted ones come as `{id, deleted:true}`. `serverTime` is 2 s early so nothing is missed. |
| `PUT /config` | `{version, plan, rules, venueMoves, levelModules, curriculum, venueNotes}` | Optimistic: `version` is the one last read (0 before any exists). A stale version returns 409 with `data.version`, and the portal then reloads. |
| `PUT /staff/:coachId` | `{role: head\|assistant, title, venues[], batch, joined}` | Coach's PSB role and venues. |
| `PUT /batches/:batchId`, `DELETE /batches/:batchId` | `{name, coachId, venue, days[0-6], start, end}` | Training batches. Returns 409 if the coach already has a batch overlapping that time. |
| `PUT /players/:playerId` | `{coachId, venue, batchId, joined, note, notified[], age}` | PSB player profile. |
| `PUT /attempts/:attemptId`, `DELETE /attempts/:attemptId` | `{playerId, level: spark\|scout\|star\|champ, date, scores:{videoId:0-100}, batch?, assessmentId?}` | One badge attempt. `source` is `coach` (or `ai` / `import`). |
| `POST /activity` | `{entries:[{date, kind, text, student?}]}` (1–50) | Activity feed. |

## 3. How the portal writes

- Changes are compared with the last saved copy and sent in order: new coaches, new players, batches, staff, player profiles, settings, bookings, activity.
- A coach or player created in the portal gets its server id first; the remaining writes are then recomputed with that id.
- If the server is down (network error, 5xx or 429), the write is retried after 5, 15, 30 and 60 s. Other rejections show the server's message and reload the latest data.
- Every 15 s the portal fetches `/sync?since=…`, and every 60 s it reloads everything, so other devices' changes and results appear without a reload.

## 4. Still open

1. **Results.** AI feedback on posts is text only (`feedbacks[].comments`); there is no 0–100 score per video. PSB badges need those scores. Today `PUT /attempts/:id` is the way in, for a coach entry screen or an import. To make AI results flow on their own, the scoring pipeline needs to write an attempt (with `source:'ai'`) when it finishes an assessment.
2. **Tags in new environments.** Creating an assessment needs every skill of the module to have a row in the `tags` collection. Production has them; a fresh database does not.
3. **No QR code for the app.** The Assessment Portal shows a QR code; PSB links to the App Store and Play Store listings instead.
4. **Swagger.** The academy-workspace routes are not yet in `assetmgmt/swagger.json`.

## 5. Running and testing it

- **Portal against any backend:** set `window.PSB_CONFIG={apiBase:'https://<assetmgmt host>'}` in `js/config.js`.
- **Backend addresses** (from the backend's environment files, checked 7 Dec 2026):

  | Environment | `apiBase` | Status on 7 Dec |
  |---|---|---|
  | Staging | `https://stg.visist.ai` | Reachable. Existing endpoints answer; `/assetmgmt/academy-workspace/*` returns 404 until the module is deployed. |
  | POC | `poc.visist.ai` (API server `13.232.136.242:9002`) | Not reachable from outside its network. |
  | Production | `https://api-prod.visist.ai` | Reachable; no academy-workspace module yet. |

  `stg.borqs.io` and `api.visist.ai` (in `swagger.json`) are out of date.
- **Without a backend:** `npm run live` starts `tools/mock-backend.mjs`, which mirrors the real shapes above. Open http://127.0.0.1:4300 and sign in with `admin@psb.test` / `psb-demo-2026`. `npm run test:live` runs 43 browser checks against it.
- **Against a real backend (local or staging, never production):**
  ```
  PSB_API_BASE=http://127.0.0.1:4501 PSB_EMAIL=… PSB_PASSWORD=… npm run test:real
  ```
  This runs 24 browser checks: sign-in, loading, adding a coach and a player, settings, booking and unbooking, activity, results and edits from elsewhere, and settings conflicts. It adds a test coach, player and assessment to the academy it signs in to.
- **Local backend notes:**
  - MongoDB must run as a replica set, because the backend uses transactions (a single node with `--replSet rs0` is enough).
  - The `bootstrap` service must be running.
  - `ASSETMGMT_DEPLOYMENT_ENV` needs a settings file, for example `staging-test`.
