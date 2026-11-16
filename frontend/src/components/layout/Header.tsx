import type { User } from '../../types/auth'

type HeaderProps = {
  title: string
  currentUser?: User | null
  onLogout?: () => void
}

function Header({ title, currentUser, onLogout }: HeaderProps) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0">
      <h1 className="text-lg font-semibold text-slate-800">
        {title}
      </h1>

      <div className="flex items-center gap-4 text-sm text-slate-500">
        {currentUser && (
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700">{currentUser.full_name}</span>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="text-slate-600 hover:text-slate-900"
              >
                Log out
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  )
}

export default Header
