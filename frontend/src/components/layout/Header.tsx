
type HeaderProps = {
  title: string
}

function Header({ title }: HeaderProps) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0">
      <h1 className="text-lg font-semibold text-slate-800">
        {title}
      </h1>

      <div className="text-sm text-slate-500">
        Personal workspace
      </div>
    </header>
  )
}

export default Header
