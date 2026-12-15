# Client Portal Panel (`/login`) — ODD Tracking
Objective: Turn `/login` from an auth-only placeholder into a real private client portal (`0 €/mes`, Firebase Auth + Firestore Spark) with sign-up, password reset, client goal profile, weekly check-ins, progress metrics, WhatsApp summary export, and strict per-UID Firestore security rules.
Branch: `feat/client-portal-panel` | Delivery strategy: `ask-on-risk` | Test runner: `node --test` (`npm test`), `npm run lint`, `npm run build` | Forecast: ~650 authored changed lines (2-3 reviewable work-unit commits).

## Specs

- **S1 — Authorized product choice (verbatim user context):**
  - User selected option 1: `"haz el 1"` in response to: `"1. Panel privado real en /login (evolución de AuthIsland.jsx): hoy al iniciar sesión muestra 'Tu panel privado de seguimiento nutricional estará disponible aquí próximamente'. Podemos sumar recuperación de contraseña / registro y un panel privado real de seguimiento del cliente (por ejemplo registro de check-ins, objetivos y evolución), teniendo en cuenta que persistir datos en la nube requiere activar Firestore en Firebase Spark (0 €/mes) y sus reglas de seguridad."`
  - Acceptance: Strict `0 €/mes` operation (Firebase Spark + Cloudflare Workers Static Assets); zero Firebase/Firestore JS bundled into the 20 public routes; SSR build (`npm run build`) succeeds even without `.env`.

- **S2 — Client sign-up & password recovery in `/login`:**
  - Extend `src/lib/authHelpers.js` (`validateSignUpInput`, `validateResetEmail`, Spanish error mappings including `auth/email-already-in-use`, `auth/weak-password`, `auth/requires-recent-login`, `auth/invalid-action-code`) and `src/components/AuthIsland.jsx` to support:
    1. Sign in (existing Email/Password + Google popup).
    2. Create account (`createUserWithEmailAndPassword` + optional display name via `updateProfile`).
    3. Password recovery (`sendPasswordResetEmail` with clear confirmation status).
  - Checks: TDD RED -> GREEN in `tests/auth.test.js`, regression check preserving existing `validateLoginInput` / `getAuthErrorMessage` behavior, `npm run lint`, `npm run build`.

- **S3 — Firestore data layer, pure tracking metrics & security rules:**
  - Pure domain module `src/lib/clientPortalHelpers.js`: validate client goal profile (`goal`, `targetWeightKg`, `heightCm`, `notes`) and check-in entries (`date`, `weightKg`, `adherence` 1..10, `energy` 1..5, `notes`), calculate progress metrics (current weight, target delta, IMC/BMI, check-in count/streak), map Firestore errors in Spanish (`permission-denied`, `unavailable`, `unauthenticated`), and build pre-encoded WhatsApp check-in summary URLs (`https://wa.me/34655397061?text=...`).
  - Browser-only Firestore initialization in `src/lib/firebase.js` (`getFirebaseDb()` guarded with `typeof window === 'undefined'` and `isFirebaseConfigured()`, using lazy dynamic `import('firebase/firestore')`) and CRUD service `src/lib/clientPortalService.js` scoped strictly under `clients/{uid}` and `clients/{uid}/checkins/{id}`.
  - Defense-in-depth `firestore.rules` restricting read/write strictly to `request.auth != null && request.auth.uid == userId` with field validation.
  - Checks: TDD RED -> GREEN in `tests/clientPortal.test.js` + SSR isolation assertion (`getFirebaseDb()` returns `null` in Node), `npm test`, `npm run lint`.

- **S4 — Private Client Portal UI (`ClientPortal.jsx` + `AuthIsland.jsx` + `login.astro`):**
  - Replace the `"próximamente"` placeholder in `AuthIsland.jsx` with a lazy-loaded (`React.lazy` + `Suspense`) `src/components/ClientPortal.jsx` mounted only when `status === 'authenticated' && user` (preserving zero Firestore JS on public routes and unauthenticated `/login` first paint).
  - Accessible UI matching brand palette (`bg-secondary`, `accent`, `silver`, `primary`, `primary-light` WCAG AA >= 4.5:1): goal/profile editor, check-in form + history list with delete, progress summary cards (non-decorative, real values / honest empty states), graceful Spanish fallback banner if Firestore is not yet enabled or offline (retaining user input on save failure and enabling one-click WhatsApp check-in export), plus responsive container expansion on `src/pages/login.astro`.
  - Checks: `npm test`, `npm run lint`, `npm run build`, live/browser QA of `/login` (desktop + mobile 375px, 0 console errors, 0 KB Firebase/Firestore on `/` in `dist/`).

- **S5 — Documentation, independent security/feature verification & closure:**
  - Update `docs/FIREBASE_TUTORIAL.md` with Spark Firestore activation & `firestore.rules` steps, update `plan.md`, `CHANGELOG.md` / `package.json` (`1.5.0`? confirm SemVer), `docs/ADR-001-migracion-arquitectura-islas.md`, `docs/POST_PRODUCTION_ROADMAP.md`, and `README.md`.
  - Independent read-only verification (High Risk item 2: auth, permissions & security rules) + full suite (`npm test`, `npm run lint`, `npm run build`) + diff hygiene check (`git check-ignore -v .env`).

## Tasks

- [x] `T1` | `S1, S2` | Route: `inline` | Risk: `item 2, 3 (auth validation & error map)` | Status: `done` | Extend `authHelpers.js` and `AuthIsland.jsx` with sign-up and password reset (`tests/auth.test.js`) | Commit: `aae16d1`
- [x] `T2` | `S1, S3` | Route: `inline` | Risk: `item 2 (Firestore security rules & browser-only DB init)` | Status: `done` | Add `clientPortalHelpers.js`, `getFirebaseDb()`, `clientPortalService.js`, `firestore.rules`, and `tests/clientPortal.test.js` | Commit: `1b1ebe1`
- [x] `T3` | `S1, S4` | Route: `inline` | Risk: `item 2 (authenticated client portal UI & lazy isolation)` | Status: `done` | Build `ClientPortal.jsx`, lazy-wire in `AuthIsland.jsx`, and adjust `login.astro` layout | Commit: `af43354`
- [x] `T4` | `S5` | Route: `inline` | Risk: `none (docs)` | Status: `done` | Document Firestore Spark + rules in `docs/FIREBASE_TUTORIAL.md` and update `plan.md`, `README.md`, `ADR-001`, `POST_PRODUCTION_ROADMAP.md`, `CHANGELOG.md` | Commit: `10d5112`
- [x] `T5` | `S1-S5` | Route: `delegated verifier` | Risk: `item 2 (independent security/feature verification)` | Status: `done` | Run independent read-only verification over feature diff + live local preview & bundle audit | Commit: `3c25236`

## Log

- **L1 (2026-12-15):** User prompt: `"haz el 1"` (confirming Option 1 from TODO 2: `"Panel privado real en /login (evolución de AuthIsland.jsx)... Podemos sumar recuperación de contraseña / registro y un panel privado real de seguimiento del cliente..."`).
- **L2 (2026-12-15):** Created branch `feat/client-portal-panel` from `main` (`84c0bec`), verified `firebase/firestore` is bundled in `firebase@^13.4.0`, and initialized ODD feature document + Engram mirror. Starting `T1` inline with TDD RED -> GREEN.
- **L3 (2026-12-15):** Committed `T1` (`aae16d1`), `T2` (`1b1ebe1`), `T3` (`af43354`), and `T4` (`10d5112` — `v1.5.0`). Bundle isolation check confirmed `0` Firebase/Firestore references on public routes and `0` `modulepreload` tags for `ClientPortal`/Firestore in `dist/login/index.html`.
- **L4 (2026-12-15):** Independent read-only verifier (`portal-verifier`) returned `PASS` for `S1-S5` with `0` blockers (`19/19` tests, `eslint .`, `astro build` 21 pages). Applied small non-blocking fixes: `grid-cols-1 sm:grid-cols-2` for mobile date picker in `ClientPortal.jsx`, `setShowPassword(false)` on sign-out and safer `try/catch` around `updateProfile` in `AuthIsland.jsx`, plus copy/version/test-count precision in `CHANGELOG.md`, `docs/FIREBASE_TUTORIAL.md`, and `docs/ADR-001-migracion-arquitectura-islas.md`.
- **L5 (2026-12-15):** Verified local preview (`http://127.0.0.1:5173`) in `ego-browser`: `/` loaded `0` Firebase/Firestore assets, `/login` loaded `0` lazy portal/Firestore chunks initially, interactive sign-up and reset validation alerts worked, `375x812` mobile views had `overflowMobile: false` (`scrollWidth: 375`), and console emitted `0` runtime errors.
