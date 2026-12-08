# CampusConnect

A student-focused peer-learning and skill-exchange platform built for the AIUB student community. CampusConnect helps verified students discover one another, publish skills, request help, and build academic connections through a single web application.

**Live website:** https://ih6297191-sudo.github.io/aiubcampusconnect/

## Overview

CampusConnect is built with React and Vite, with Firebase services supporting student authentication and application data. Students can create and manage profiles, explore published student profiles and approved skill listings, and interact through help requests.

The application is designed around AIUB student accounts. Access to student-only areas is restricted to verified email addresses using the `@student.aiub.edu` domain.

## Key features

- Student registration and sign-in with email verification
- Protected routes for verified AIUB students
- Student profile creation, editing, and public visibility preferences
- Explore directory with published profiles, search, and category filters
- Skill listing submission and management with moderation status
- Help requests between students, including request status management
- Profile and request reporting for administrator review
- Responsive interface for desktop and mobile screens

Some moderation and administration workflows remain manual. The Privacy and Terms pages contain project placeholders and should be reviewed before broader public use.

## Technology stack

- **Frontend:** React, JavaScript, Vite, React Router
- **Backend services:** Firebase Authentication and Cloud Firestore
- **Quality checks:** ESLint and Node.js test runner
- **Deployment:** GitHub Pages with GitHub Actions

## Getting started

### Requirements

- Node.js and npm
- Git

### Install and run locally

```bash
git clone https://github.com/ih6297191-sudo/aiubcampusconnect.git
cd aiubcampusconnect
npm install
npm run dev
```

Open the local URL printed by Vite.

### Build and lint

```bash
npm run build
npm run lint
```

### Run tests

```bash
npm run test:auth
npm run test:rules
```

The Firestore rules test starts the Firebase Emulator Suite for the test run. For interactive local emulator testing, use two terminals:

```bash
npm run emulators
npm run dev
```

The emulator configuration uses Authentication on port `9099`, Firestore on port `8081`, Functions on port `5001`, and the Emulator UI on port `4000`.

## Firebase configuration

The application uses Firebase client configuration supplied through environment variables. For local development, create a `.env.local` file based on `.env.example` and provide the appropriate Firebase web app values. Do not commit `.env.local`, service-account keys, or other private credentials.

The checked-in `.firebaserc` default alias is `demo-campusconnect`, which is intended for local emulator workflows. It is not the production Firebase project. Production project selection and web configuration are managed separately from this committed alias; verify the target project before running any Firebase deployment command.

Firestore security rules and composite index definitions are maintained in `firestore.rules` and `firestore.indexes.json`. The client-side application uses Firebase SDK access, while Firestore Rules enforce database permissions.

## Application routes

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/auth` | Login and registration |
| `/explore` | Browse published student profiles and approved skill listings |
| `/dashboard` | Verified-student dashboard |
| `/profile` | Create and edit the signed-in student's profile |
| `/students/:studentId` | View a published student profile |
| `/skills/new` | Submit a skill listing |
| `/skills/mine` | Manage submitted skill listings |
| `/about` | Project mission and overview |
| `/privacy` | Privacy information placeholder |
| `/terms` | Community terms placeholder |

Student-only routes require a verified `@student.aiub.edu` account. A verified student who has not completed profile setup is directed to create their profile.

## Current limitations

- Skill listing approval and rejection are handled manually.
- Submitted reports do not yet have an in-app administrator review queue; they require review through Firebase Console.
- First-admin bootstrap and secure administrator role assignment are not implemented as a self-service workflow.
- Privacy and Terms content is placeholder material and needs review before real-world launch.

These limitations are documented so that users and contributors can distinguish implemented student features from workflows that still need administrative setup.

## Deployment

The `main` branch is deployed to GitHub Pages through the workflow in `.github/workflows/deploy.yml`.

Live site: https://ih6297191-sudo.github.io/aiubcampusconnect/

The GitHub Pages source should be set to **GitHub Actions**. The deployment workflow builds the Vite application and publishes the generated site.

## Project structure

```text
src/
  components/   Shared navigation and UI components
  data/         Shared skill categories and data
  pages/        Page components for application routes
  App.jsx       Route definitions
  main.jsx      React entry point and BrowserRouter

functions/      Firebase Functions workspace/scaffold
tests/          Authentication and Firestore rules tests
docs/           Project setup and operational documentation
public/         Static assets
```

## Contributing

Before submitting changes, run the build, lint, and relevant tests. Keep Firebase credentials and private configuration out of commits.

## Developer

Developed as an academic project by an AIUB Computer Science and Engineering student.
