import { NavLink, useNavigate } from "react-router-dom"
import { FileSearch, History, LogOut, Shield, UsersRound } from "lucide-react"
import { getAuthUser, logout } from "../utils/auth"

function Navbar() {
  const navigate = useNavigate()
  const user = getAuthUser()

  function handleLogout() {
    logout()
    navigate("/login")
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? "flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm"
      : "flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <UsersRound size={22} />
          </div>

          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
              AI Interview Platform
            </h1>

            <p className="text-xs font-medium text-slate-500">
              {user?.type === "admin" && "Espace administrateur"}
              {user?.type === "recruiter" && "Espace recruteur"}
              {user?.type === "candidate" && "Espace candidat"}
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
          {user?.type === "admin" && (
            <NavLink to="/admin/dashboard" className={linkClass}>
              <Shield size={16} />
              Administration
            </NavLink>
          )}

          {user?.type === "recruiter" && (
            <>
              <NavLink to="/recruiter/dashboard" className={linkClass}>
                <FileSearch size={16} />
                Mes sujets
              </NavLink>

              <NavLink to="/applications" className={linkClass}>
                <History size={16} />
                Candidatures
              </NavLink>
            </>
          )}

          {user?.type === "candidate" && (
            <>
              <NavLink to="/" className={linkClass}>
                <FileSearch size={16} />
                Sujets disponibles
              </NavLink>

              <NavLink to="/candidate/training" className={linkClass}>
                <History size={16} />
                Entraînement libre
              </NavLink>
            </>
          )}

          {user && (
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              <LogOut size={16} />
              Déconnexion
            </button>
          )}
        </nav>
      </div>
    </header>
  )
}

export default Navbar