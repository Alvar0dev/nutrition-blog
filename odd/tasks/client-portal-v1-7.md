# Client Portal v1.7.0 (`edit check-ins + CSV export`) — ODD Tracking
Objective: Enable editing existing weekly check-ins (with strict Firestore `create`/`update` rule separation and `createdAt`/`createdAtMs` immutability) and safe zero-dependency CSV history export (`v1.7.0`, `0 €/mes`).
Branch: `feat/client-portal-v1-7` | Delivery strategy: `ask-on-risk` | Test runner: `node --test` (`npm test`), `npm run lint`, `npm run build` | Forecast: ~320 authored changed lines (3 work-unit commits + closure).

## Specs

- **S1 — Authorized product choice (verbatim user context):**
  - User selected `"2a"` (`TODO 2A — Portal Cliente v1.7.0: edición de check-ins + exportación CSV`) after approving the `2026-12-31` work-unit plan.
  - Constraints: Strict `0 €/mes` operation (Firebase Spark/free-tier + Cloudflare Workers Static Assets); zero Firebase/Firestore JS bundled into the 20 public routes and zero `modulepreload` for `ClientPortal`/Firestore in `/login`; zero new runtime dependencies; no `git push` or remote Firebase Console rule publish without explicit user authorization.

- **S2 — Firestore security rules split (`firestore.rules` + `docs/FIREBASE_TUTORIAL.md`):**
  - Split `allow create, update` on `clients/{userId}/checkins/{checkinId}` into explicit `allow create` and `allow update`.
  - On `create`: allow `['date', 'weightKg', 'adherence', 'energy', 'notes', 'createdAt', 'createdAtMs']`, validate schema/ranges, and require `createdAt == request.time` if present.
  - On `update`: allow `['date', 'weightKg', 'adherence', 'energy', 'notes', 'createdAt', 'createdAtMs', 'updatedAt']`, validate schema/ranges, enforce immutability of `createdAt` and `createdAtMs` against `resource.data` (both when present and absent in existing docs), and require `(!('updatedAt' in data) || data.updatedAt == request.time)`.
  - Preserve `match /{document=**} { allow read, write: if false; }` (Nutricion Hub Center `pacientes` isolation).
  - Update `Paso 6` in `docs/FIREBASE_TUTORIAL.md` to document separated `create`/`update` immutability and re-publish requirement.

- **S3 — Pure CSV export with injection defense + Firestore update service (`RED -> GREEN`):**
  - Pure helpers in `src/lib/clientPortalHelpers.js`: `escapeCsvCell(value)` and `buildCheckInsCsv(checkIns)` with UTF-8 BOM (`\uFEFF`), RFC 4180 quoting/CRLF (`\r\n`), and formula/CSV injection defense (prefix leading `'` when string raw or trimmed value begins with `=`, `+`, `-`, `@`, `\t`, or `\r`).
  - Service `updateClientCheckIn(uid, checkInId, checkInInput)` in `src/lib/clientPortalService.js` sharing UID, ID, and `validateCheckInInput` validation helpers (no duplicated validation), calling `updateDoc` with `updatedAt: serverTimestamp()`.
  - TDD `RED -> GREEN` unit tests in `tests/clientPortal.test.js` covering CSV escaping, UTF-8 BOM, empty list, formula-injection payloads, and existing check-in validation regression check.

- **S4 — Deferred Client Portal UI (`ClientPortal.jsx`) + `v1.7.0` docs & verification:**
  - In `src/components/ClientPortal.jsx`: add `Editar` button per check-in row, populate shared form (`editingCheckInId`, `EDITAR CHECK-IN SEMANAL`, `ACTUALIZAR CHECK-IN`, `CANCELAR EDICIÓN`), clear edit mode if edited item is deleted, update local `checkIns` preserving `createdAtMs` and re-sorting via `sortCheckInsDesc` (recalculating KPIs, ISO streak, SVG chart, and WhatsApp URL), and keep draft data on error.
  - Add `Exportar CSV` button in `HISTORIAL RECIENTE` header (disabled when empty/loading) generating a `Blob` download without external libraries.
  - Bump `package.json` / `package-lock.json` to `1.7.0`, update `CHANGELOG.md`, `plan.md`, `docs/POST_PRODUCTION_ROADMAP.md` (`§1`, `§2.18`, `§3`), `docs/ADR-001-migracion-arquitectura-islas.md` (`§4.22`, `§5`), and `README.md`.
  - Run `npm test`, `npm run lint`, `npm run build`, `dist/` bundle isolation check, secret scan, and one independent read-only verifier over the complete feature diff (`High risk item 2`: Firestore rules & CSV injection defense).

## Tasks

- [x] `T1` | `S1, S2` | Route: `inline` | Risk: `item 2 (Firestore security rules & createdAt immutability)` | Status: `done` | Split `create`/`update` rules in `firestore.rules` and update `docs/FIREBASE_TUTORIAL.md` | Commit: `28008b8`
- [x] `T2` | `S1, S3` | Route: `inline` | Risk: `item 2, 3 (CSV formula-injection defense & shared validation helpers)` | Status: `done` | Add `escapeCsvCell`, `buildCheckInsCsv`, `updateClientCheckIn`, and `RED -> GREEN` tests in `tests/clientPortal.test.js` | Commit: `1732bfa`
- [x] `T3` | `S1, S4` | Route: `inline` | Risk: `item 2 (authenticated edit UI & lazy chunk isolation)` | Status: `done` | Wire check-in edit mode and CSV download in `ClientPortal.jsx` | Commit: `caffe7b`
- [x] `T4` | `S1, S4` | Route: `inline` | Risk: `none (docs & SemVer)` | Status: `done` | Bump `v1.7.0` and synchronize `CHANGELOG.md`, `plan.md`, `POST_PRODUCTION_ROADMAP.md`, `ADR-001`, and `README.md` | Commit: `e0cc171`
- [ ] `T5` | `S1-S4` | Route: `delegated verifier` | Risk: `item 2 (independent security/feature review)` | Status: `partial` | Independent read-only review passed locally (`0` blockers, added 2 durable regression probes + 3 advisory refinements); remote `firestore.rules` publish/Rules Playground (`S2`) and live `/login` QA (`S4`) await explicit user authorization

## Log

- **L1 (2026-12-31):** User prompt: `"2a"` (after `"Planifica bien como hacer los todo y como reflejarlos en la documentacion"` -> `"haz la fase 1"` -> `"si"` -> `"2a"`, authorizing TODO 2A `v1.7.0` Client Portal edit check-ins + CSV export).
- **L2 (2026-12-31):** Branched `feat/client-portal-v1-7` from `main` (`a409313`) and initialized `odd/tasks/client-portal-v1-7.md` + Engram mirror (`odd/client-portal-v1-7/tasks`). Note: remote actions (`firebase deploy --only firestore:rules` / Firebase Console Rules Playground + `git push`) remain gated on explicit user confirmation after local commits and verification pass.
- **L3 (2026-12-31):** Completed `T1` (`28008b8`): split `allow create` / `allow update` on `clients/{userId}/checkins/{checkinId}` in `firestore.rules` (enforcing `createdAt`/`createdAtMs` immutability against `resource.data` and `updatedAt == request.time` on updates, keeping catch-all deny) and updated `Paso 6` + Checklist in `docs/FIREBASE_TUTORIAL.md`; `24/24` tests + `eslint .` green. Starting `T2` with TDD RED.
- **L4 (2026-12-31):** Observed RED (`buildCheckInsCsv` missing export), then implemented `T2` (`1732bfa`): added `escapeCsvCell` (RFC 4180 + formula-injection neutralization) and `buildCheckInsCsv` (UTF-8 BOM, CRLF) in `src/lib/clientPortalHelpers.js`, extracted shared ID/payload validators and added `updateClientCheckIn` in `src/lib/clientPortalService.js`, and passed `27/27` tests + `eslint .` (including regression checks for `addClientCheckIn` and `deleteClientCheckIn`). Starting `T3` (`ClientPortal.jsx`).
- **L5 (2026-12-31):** Completed `T3` (`caffe7b`): wired check-in edit flow (`editingCheckInId`, `EDITAR CHECK-IN SEMANAL`, `ACTUALIZAR CHECK-IN`, `CANCELAR EDICIÓN`, `createdAtMs` preservation, delete cleanup) and zero-dependency `EXPORTAR CSV` download in `src/components/ClientPortal.jsx`; verified `27/27` tests, `eslint .`, `astro build` (`21` pages, `41` WebP), `HOME_DIST_HITS=0`, and `LOGIN_DIST_PRELOAD_HITS=0`. Starting `T4` (`v1.7.0` SemVer + docs).
- **L6 (2026-12-31):** Completed `T4` (`e0cc171`): bumped `package.json`/`package-lock.json` to `1.7.0` and synchronized `CHANGELOG.md`, `plan.md`, `docs/POST_PRODUCTION_ROADMAP.md`, `docs/ADR-001-migracion-arquitectura-islas.md`, and `README.md` (`SECRET_SCAN_HITS=0`, `27/27` tests, `eslint .`, `astro build` `21` pages / `41` WebP, `HOME_DIST_HITS=0`, `LOGIN_DIST_PRELOAD_HITS=0`). Launching `T5` independent read-only verifier over `a409313..e0cc171`.
- **L7 (2026-12-31):** Independent verifier (`odd-verifier`) reported `0` local code/security blockers (`S1` `met`, `S3` `met`, `S2`/`S4` local code+docs+build+isolation met with remote Firebase Console Rules publish/Playground and live `workers.dev/login` QA explicitly marked unverified pending user authorization). Applied all 3 non-blocking advisories (`\s*` Unicode whitespace formula guard in `clientPortalHelpers.js`, `'/'` guard in `assertCheckInId`, `isSavingCheckIn ||` disable guard on delete button in `ClientPortal.jsx`) plus the 2 durable regression probes in `tests/clientPortal.test.js` (`29/29`), cleaned verifier scratch dirs, and synced test counts across docs.
