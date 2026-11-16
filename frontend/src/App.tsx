
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router'

import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import ProjectsListPage from './pages/ProjectsListPage'
import ProjectDetailsPage from './pages/ProjectDetailsPage'
import PlaceholderPage from './pages/PlaceholderPage'
import CreateIssuePage from './pages/CreateIssuePage'
import IssuePage from './pages/IssuePage'
import ProjectBoardPage from './pages/ProjectBoardPage'
import DashboardPage from './pages/DashboardPage'

function ProjectDetailsPageRoute() {
  const { projectId } = useParams()

  return <ProjectDetailsPage key={projectId} />
}

function App() {
  const location = useLocation()

  const pageTitles: Record<string, string> = {
    '/projects': 'Projects',
    '/my-tasks': 'My tasks',
    '/dashboard': 'Dashboard',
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

  return (
    <div className="min-h-screen bg-slate-100 flex">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <Header title={title} />

        <Routes>
          <Route path="/" element={<Navigate to="/projects" replace />} />

          <Route path="/projects" element={<ProjectsListPage />} />

          <Route
            path="/projects/:projectId"
            element={<ProjectDetailsPageRoute />}
          />

          <Route
            path="/projects/:projectId/board"
            element={<ProjectBoardPage />}
          />

          <Route
            path="/projects/:projectId/issues/new"
            element={<CreateIssuePage />}
          />

          <Route
            path="/issues/:issueId"
            element={<IssuePage />}
          />

          <Route
            path="/my-tasks"
            element={
              <PlaceholderPage
                title="My tasks"
                description="All tasks assigned to you."
              />
            }
          />

          <Route
            path="/dashboard"
            element={<DashboardPage />}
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
