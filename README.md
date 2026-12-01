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

Student profiles and activity are sample data in `src/data/demoData.js`. Search, category filters, route navigation, password visibility, and form validation work in the browser. Account creation, login, profile editing, and messaging are not connected to a backend; submitted account details are not sent or stored.

Selecting a helper opens `/students/:studentId`. Each profile is looked up by its demo ID from the `helpers` array; unknown IDs show a 404 page. `/profile` stays reserved for the current user's own demo profile.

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
