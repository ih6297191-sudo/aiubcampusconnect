# Manual Firebase setup

These are operator steps only. No Firebase project was selected, configured, or deployed as part of this work.

## 1. Configure Firebase Authentication

1. In the Firebase Console, open the existing CampusConnect project.
2. Select **Build → Authentication → Get started**.
3. Under **Sign-in method**, enable **Email/Password**.
4. Under **Settings → Authorized domains**, add the GitHub Pages host `ih6297191-sudo.github.io` if it is not already present.
5. Review the email-verification template and sender details so AIUB students can complete verification.

## 2. Create Firestore and deploy its rules and indexes

1. Select **Build → Firestore Database** and create the database in the region intended for this project.
2. From the repository root, deploy the checked-in rules and indexes to the existing project. Replace the placeholder with that project's ID; this does not change the repository's configured project alias:

   ```sh
   firebase deploy --only firestore:rules,firestore:indexes --project YOUR_EXISTING_FIREBASE_PROJECT_ID
   ```

3. In **Firestore Database → Indexes**, wait for the required indexes to finish building before testing the dashboard.

The dashboard uses these composite queries:

- `helpRequests`: `requesterUid` ascending, then `createdAt` descending (requests sent).
- `helpRequests`: `helperUid` ascending, then `createdAt` descending (requests received).

Other composite indexes used by Explore and Skills are also declared in `firestore.indexes.json`.

## 3. Configure the web client

1. In **Project settings → General → Your apps**, register or select the Firebase Web App for this project.
2. Use its web configuration to set `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID` in a local `.env.local` file. Do not commit this file.
3. In GitHub, open **Settings → Secrets and variables → Actions → Variables** and add the same four names and public web configuration values as repository variables. The Pages workflow reads these public client values at build time.
4. In GitHub, open **Settings → Pages** and set the source to **GitHub Actions**.

## 4. Review the project before real use

- Read and update the placeholder copy on `/privacy` and `/terms`; it is not legal advice.
- Review submitted reports in Firestore Console. There is no in-app report queue yet.
- Approve or reject skill listings using the steps in [manual-moderation.md](manual-moderation.md).
- Keep admin bootstrap and role assignment separate from student-facing app access; see [admin-bootstrap.md](admin-bootstrap.md).

No deploy command has been run for you.
