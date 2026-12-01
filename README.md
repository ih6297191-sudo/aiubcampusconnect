# CampusConnect

A React and Vite frontend concept for an AIUB student peer-learning and skill-exchange community.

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
- `/explore` — searchable demo helper directory
- `/dashboard` — sample student dashboard
- `/profile` — sample student profile
- `/students/:studentId` — individual helper profiles such as `/students/maya`
- `/about` — CampusConnect mission and skill-exchange overview
- `/auth` — login and registration forms on the same route

`src/main.jsx` wraps the application in `BrowserRouter`. `src/App.jsx` maps browser paths to page components, and `SiteLayout` provides the shared navigation and footer for the main product pages. The authentication page has its own split-screen layout.

## Frontend-only preview

Student profiles and activity remain sample data in `src/data/demoData.js`. Search, category filters, route navigation, password visibility, and form validation work in the browser. When Firebase is not configured, account creation and login remain a clearly labeled preview. When Firebase is configured, the existing auth form can create accounts and sign users in; this phase does not write student profiles to Firestore.

Selecting a helper opens `/students/:studentId`. Each profile is looked up by its demo ID from the `helpers` array; unknown IDs show a 404 page. `/profile` stays reserved for the current user's own demo profile.

## Firebase foundation (local only)

No Firebase project is selected for production. The checked-in Firebase alias uses the emulator-only project ID `demo-campusconnect`.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`. The example values are placeholders for local emulators, not a real Firebase project.
3. Run `npm run test:rules`. This command starts the Firestore emulator for the tests and shuts it down afterward.
4. For interactive testing, run `npm run emulators` in one terminal and `npm run dev` in another. The auth form connects to the local Authentication emulator when configured.

The Emulator Suite UI is available at `http://127.0.0.1:4000`; Firestore uses port `8081` to avoid the common `8080` conflict. Do not copy real credentials or a service-account key into `.env.local`. Vite Firebase web configuration is public client configuration, not a server secret.

Firebase authentication distinguishes signed-out, verification-required, verified-student, and ineligible-account states. Unverified accounts can resend their verification email and recheck after clicking its link; the auth context exposes a student `user` only after a verified `@student.aiub.edu` email. Wrap future student-only routes in `RequireVerifiedStudent`; Firestore Rules remain the final protection for database operations. Run `npm run test:auth` to check the verification-state and action logic.

`firestore.rules` denies access by default, restricts student profile fields, and reserves administrative writes for future trusted server operations. `functions/` is an inert scaffold: it exports no callable or HTTP functions in this phase. No Firebase Console project setup, production deployment, billing change, or admin-role grant has been performed.

### First-admin bootstrap (future phase; not performed)

There is no admin user or bootstrap script in Phase 1. When the admin backend is ready, an authorized project owner should:

1. Confirm the production project ID and enable MFA on the operator account.
2. Create and verify the intended admin's Firebase Authentication account through the approved institutional process.
3. Use a reviewed, one-time server-side bootstrap tool from a trusted environment authenticated with Google Cloud Application Default Credentials and least-privilege IAM. The tool must check the exact production project and target UID, set the custom claim, create the active `adminUsers/{uid}` record, and record the bootstrap event.
4. Verify access, then remove or disable the one-time bootstrap tool. Never grant a role from the browser, through a public callable endpoint, or by committing credentials.

The bootstrap tool will be implemented and reviewed only in a later approved phase. To revoke access, a trusted server-side operation must deactivate the admin record, remove the custom claim, and revoke refresh tokens.

## Deploy to GitHub Pages

The `main` branch deploys automatically to [CampusConnect on GitHub Pages](https://ih6297191-sudo.github.io/aiubcampusconnect/) using the workflow in `.github/workflows/deploy.yml`. The workflow publishes the built app shell as GitHub Pages' 404 fallback so direct links and refreshed nested routes continue to work. The Pages deployment source must be set to **GitHub Actions** in the repository settings.

## Project structure

```text
src/
  components/   Shared navigation and UI components
  data/         Clearly labeled sample content
  pages/        One React component for each route
  App.jsx       Route definitions
  main.jsx      BrowserRouter and React entry point
```
