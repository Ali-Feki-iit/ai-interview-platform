import { NavLink } from "react-router-dom"

function Navbar() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? "rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm"
      : "rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <NavLink to="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-lg font-black text-white shadow-md">
            AI
          </div>

          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
              AI Interview
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Recruiter Dashboard
            </p>
          </div>
        </NavLink>

        <nav className="flex items-center gap-2 rounded-2xl bg-slate-50 p-1">
          <NavLink to="/" className={linkClass}>
            Nouvelle analyse
          </NavLink>

          <NavLink to="/applications" className={linkClass}>
            Historique
          </NavLink>
        </nav>
      </div>
    </header>
  )
}

export default Navbar