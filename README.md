# CampusConnect

A React and Vite frontend concept for an AIUB student peer-learning and skill-exchange community.
Visit CampusConnect: https://ih6297191-sudo.github.io/aiubcampusconnect/

## Run the project

```bash
npm install
npm run dev
```

Open the local address printed by Vite. To check a production build and code style:

```bash
npm run build
npm run lint
```

## Routes

- `/` — focused landing page
- `/explore` — paginated directory of published profiles and approved skill listings
- `/dashboard` — verified-student dashboard backed by the signed-in student's Firestore profile
- `/profile` — verified-student profile setup and editing
- `/students/:studentId` — verified-student published profile and approved skill listings
- `/skills/new` — verified-student skill submission form
- `/skills/mine` — verified-student skill management and moderation status
- `/privacy` — plain-language privacy placeholder
- `/terms` — plain-language community terms placeholder
- `/about` — CampusConnect mission and skill-exchange overview
- `/auth` — login and registration forms on the same route

`src/main.jsx` wraps the application in `BrowserRouter`. `src/App.jsx` maps browser paths to page components, and `SiteLayout` provides the shared navigation and footer for the main product pages. The authentication page has its own split-screen layout.

## Frontend-only preview

The home page uses product illustrations rather than sample student records. When Firebase is configured, Explore loads published profiles for verified students in pages of 20 and shows approved skill listings; search and category filters apply to the loaded results. Verified students can submit skill listings for manual review and manage their own pending, approved, or rejected listings. Students can request help from a profile or an approved skill, manage sent and received requests from the dashboard, and report a profile or received request for administrator review. Request participants can accept, decline, complete, or cancel requests according to their role. When Firebase is not configured, account creation and login remain a clearly labeled preview and Firebase-backed routes are unavailable. A verified student without a private `users/{uid}` profile is sent to profile setup; saving creates or updates the private profile and matching `publicProfiles/{uid}` document together. Students can choose whether their public profile appears in Explore. The dashboard and `/profile` use the signed-in student's Firestore data.

Student profile routes show only published Firestore profiles and approved skill listings. Missing or unpublished profiles use the existing not-found page. Explore, the dashboard, student profiles, profile editing, and skill routes require a verified `@student.aiub.edu` account.

The Privacy and Terms pages contain student-project placeholders and must be reviewed before a real launch. Reports currently have no in-app admin queue and must be reviewed through Firebase Console.

## Firebase foundation (local only)

No Firebase project is selected for production. The checked-in Firebase alias uses the emulator-only project ID `demo-campusconnect`.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`. The example values are placeholders for local emulators, not a real Firebase project.
3. Run `npm run test:rules`. This command starts the Firestore emulator for the tests and shuts it down afterward.
4. For interactive testing, run `npm run emulators` in one terminal and `npm run dev` in another. The auth form connects to the local Authentication emulator when configured.

The Emulator Suite UI is available at `http://127.0.0.1:4000`; Firestore uses port `8081` to avoid the common `8080` conflict. Do not copy real credentials or a service-account key into `.env.local`. Vite Firebase web configuration is public client configuration, not a server secret.

Before connecting a real Firebase project or enabling GitHub Pages builds, follow [docs/manual-setup.md](docs/manual-setup.md). The dashboard's sent and received help-request queries use composite indexes on `requesterUid + createdAt DESC` and `helperUid + createdAt DESC`; the complete index configuration is in `firestore.indexes.json`.

Firebase authentication distinguishes signed-out, verification-required, verified-student, and ineligible-account states and exposes a loading flag and logout action. Unverified accounts can resend their verification email and recheck after clicking its link; the auth context exposes a student `user` only after a verified `@student.aiub.edu` email. `RequireVerifiedStudent` protects student routes, preserves the requested route through sign-in, and routes verified students through profile setup when needed. `src/firebase/profileService.js` reads and writes student profiles with the Firebase client SDK; Firestore Rules remain the final protection for database operations. Run `npm run test:auth` to check the verification-state and route-return logic.

`firestore.rules` denies access by default, restricts student profile fields, and reserves administrative writes for future trusted server operations. `functions/` is an inert scaffold: it exports no callable or HTTP functions in this phase. No Firebase Console project setup, production deployment, billing change, or admin-role grant has been performed.

### First-admin bootstrap

Admin bootstrap is not implemented or performed. See [docs/admin-bootstrap.md](docs/admin-bootstrap.md) for the future-phase security requirements.

Skill review is currently manual. See [docs/manual-moderation.md](docs/manual-moderation.md) for the Firebase Console steps.

## Deploy to GitHub Pages

The `main` branch deploys automatically to [CampusConnect on GitHub Pages](https://ih6297191-sudo.github.io/aiubcampusconnect/) using the workflow in `.github/workflows/deploy.yml`. The workflow publishes the built app shell as GitHub Pages' 404 fallback so direct links and refreshed nested routes continue to work. The Pages deployment source must be set to **GitHub Actions** in the repository settings.

## Project structure

```text
src/
  components/   Shared navigation and UI components
  data/         Shared skill categories
  pages/        One React component for each route
  App.jsx       Route definitions
  main.jsx      BrowserRouter and React entry point
```
