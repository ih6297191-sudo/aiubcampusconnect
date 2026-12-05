import { Route, Routes } from 'react-router-dom'
import './App.css'
import RequireVerifiedStudent from './auth/RequireVerifiedStudent.jsx'
import RequireAdmin from './auth/RequireAdmin.jsx'
import SiteLayout from './components/SiteLayout.jsx'
import AboutPage from './pages/AboutPage.jsx'
import AuthPage from './pages/AuthPage.jsx'
import ComingSoonPage from './pages/ComingSoonPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import DashboardHomePage from './pages/DashboardHomePage.jsx'
import ExplorePage from './pages/ExplorePage.jsx'
import HomePage from './pages/HomePage.jsx'
import HelpRequestsPage from './pages/HelpRequestsPage.jsx'
import LegalPage from './pages/LegalPage.jsx'
import MySkillsPage from './pages/MySkillsPage.jsx'
import NewSkillPage from './pages/NewSkillPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import StudentProfilePage from './pages/StudentProfilePage.jsx'
import AdminPage from './pages/AdminPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<DashboardHomePage />} />
        <Route path="welcome" element={<HomePage />} />
        <Route path="help-requests" element={<HelpRequestsPage />} />
        <Route path="messages" element={<ComingSoonPage section="Messages" />} />
        <Route path="notifications" element={<ComingSoonPage section="Notifications" />} />
        <Route
          path="explore"
          element={<ExplorePage />}
        />
        <Route
          path="dashboard"
          element={(
            <RequireVerifiedStudent>
              <DashboardPage />
            </RequireVerifiedStudent>
          )}
        />
        <Route
          path="profile"
          element={(
            <RequireVerifiedStudent>
              <ProfilePage />
            </RequireVerifiedStudent>
          )}
        />
        <Route
          path="admin"
          element={(
            <RequireAdmin>
              <AdminPage />
            </RequireAdmin>
          )}
        />
        <Route
          path="skills/new"
          element={(
            <RequireVerifiedStudent>
              <NewSkillPage />
            </RequireVerifiedStudent>
          )}
        />
        <Route
          path="skills/mine"
          element={(
            <RequireVerifiedStudent>
              <MySkillsPage />
            </RequireVerifiedStudent>
          )}
        />
        <Route
          path="students/:studentId"
          element={(
            <RequireVerifiedStudent>
              <StudentProfilePage />
            </RequireVerifiedStudent>
          )}
        />
        <Route path="about" element={<AboutPage />} />
        <Route path="privacy" element={<LegalPage type="privacy" />} />
        <Route path="terms" element={<LegalPage type="terms" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="auth" element={<AuthPage />} />
    </Routes>
  )
}
