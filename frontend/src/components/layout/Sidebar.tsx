
import { NavLink } from 'react-router'

function Sidebar() {
  const navItems = [
    { label: 'Projects', path: '/projects' },
    { label: 'My tasks', path: '/my-tasks' },
    { label: 'Dashboard', path: '/dashboard' },
  ]

  return (
    <aside className="w-64 bg-slate-900 text-white flex flex-col shrink-0">

      <div className="h-16 px-6 flex items-center border-b border-slate-700">
        <span className="text-xl font-bold">Personal Jira</span>
      </div>

      <nav className="p-4 space-y-2">
        <div className="px-3 py-2 text-xs uppercase text-slate-400">
          Workspace
        </div>

        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto p-4 border-t border-slate-700">
        <div className="text-sm text-slate-400">
          Personal workspace
        </div>
      </div>

    </aside>
  )
}

export default Sidebar
