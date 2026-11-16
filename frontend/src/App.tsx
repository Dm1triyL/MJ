
import { useEffect, useState } from 'react'
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router'

import { getCurrentUser } from './api/auth'
import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import ProjectsListPage from './pages/ProjectsListPage'
import ProjectDetailsPage from './pages/ProjectDetailsPage'
import PlaceholderPage from './pages/PlaceholderPage'
import CreateIssuePage from './pages/CreateIssuePage'
import IssuePage from './pages/IssuePage'
import ProjectBoardPage from './pages/ProjectBoardPage'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import MyTasksPage from './pages/MyTasksPage'
import ProfilePage from './pages/ProfilePage'
import UsersPage from './pages/UsersPage'
import type { User } from './types/auth'

function ProjectDetailsPageRoute() {
  const { projectId } = useParams()

  return <ProjectDetailsPage key={projectId} />
}

function App() {
  const location = useLocation()
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [isAuthReady, setIsAuthReady] = useState(false)

  const handleAuthenticated = (token: string, username: string) => {
    localStorage.setItem('personal-jira-token', token)
    void getCurrentUser().then((user) => setCurrentUser(user)).catch(() => {
      localStorage.removeItem('personal-jira-token')
      setCurrentUser(null)
    })
    if (username) {
      localStorage.setItem('personal-jira-username', username)
    }
  }

  const handleUserUpdated = (user: User) => {
    setCurrentUser(user)
  }

  const handleLogout = () => {
    localStorage.removeItem('personal-jira-token')
    localStorage.removeItem('personal-jira-username')
    setCurrentUser(null)
  }

  useEffect(() => {
    const token = localStorage.getItem('personal-jira-token')

    if (!token) {
      setIsAuthReady(true)
      return
    }

    getCurrentUser()
      .then((user) => setCurrentUser(user))
      .catch(() => {
        localStorage.removeItem('personal-jira-token')
        setCurrentUser(null)
      })
      .finally(() => setIsAuthReady(true))
  }, [])

  const pageTitles: Record<string, string> = {
    '/projects': 'Projects',
    '/my-tasks': 'My tasks',
    '/dashboard': 'Dashboard',
    '/profile': 'Profile',
    '/users': 'Users',
  }

  const isProjectPage = /^\/projects\/\d+$/.test(location.pathname)
  const isProjectBoardPage = /^\/projects\/\d+\/board$/.test(location.pathname)
  const isNewIssuePage = /^\/projects\/\d+\/issues\/new$/.test(location.pathname)
  const isIssuePage = /^\/issues\/\d+(\/edit)?$/.test(location.pathname)

  const title = isNewIssuePage
    ? 'Create issue'
    : isIssuePage
      ? location.pathname.endsWith('/edit')
        ? 'Edit issue'
        : 'Issue'
      : isProjectBoardPage
        ? 'Board'
        : isProjectPage
          ? 'Project'
          : pageTitles[location.pathname] ?? 'Personal Jira'

  if (!isAuthReady) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-100 text-slate-500">Loading...</div>
  }

  if (!currentUser) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage onAuthenticated={handleAuthenticated} />} />
        <Route path="/register" element={<RegisterPage onAuthenticated={handleAuthenticated} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100 flex">
      <Sidebar currentUser={currentUser} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col min-w-0">
        <Header title={title} currentUser={currentUser} onLogout={handleLogout} />

        <Routes>
          <Route path="/" element={<Navigate to="/projects" replace />} />

          <Route path="/projects" element={<ProjectsListPage />} />

          <Route
            path="/projects/:projectId"
            element={<ProjectDetailsPageRoute />}
          />

          <Route
            path="/projects/:projectId/board"
            element={<ProjectBoardPage currentUser={currentUser} />}
          />

          <Route
            path="/projects/:projectId/issues/new"
            element={<CreateIssuePage currentUser={currentUser} />}
          />

          <Route
            path="/issues/:issueId"
            element={<IssuePage currentUser={currentUser} />}
          />

          <Route
            path="/my-tasks"
            element={<MyTasksPage currentUser={currentUser} />}
          />

          <Route
            path="/dashboard"
            element={<DashboardPage />}
          />

          <Route
            path="/profile"
            element={<ProfilePage currentUser={currentUser} onUserUpdated={handleUserUpdated} />}
          />

          <Route
            path="/users"
            element={<UsersPage currentUser={currentUser} />}
          />

          <Route
            path="*"
            element={
              <PlaceholderPage
                title="Page not found"
                description="The requested page does not exist."
              />
            }
          />
        </Routes>
      </div>
    </div>
  )
}

export default App
