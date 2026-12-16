import { useState } from "react"
import { NavLink, useNavigate } from "react-router-dom"
import {
  FileSearch,
  History,
  LogOut,
  Menu,
  Shield,
  UsersRound,
  X,
} from "lucide-react"
import { getAuthUser, logout } from "../utils/auth"

const ROLE_LABELS: Record<string, string> = {
  admin: "Espace administrateur",
  recruiter: "Espace recruteur",
  candidate: "Espace candidat",
}

function getInitials(label: string) {
  const parts = label.trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()

  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function Navbar() {
  const navigate = useNavigate()
  const user = getAuthUser()
  const [menuOpen, setMenuOpen] = useState(false)

  function handleLogout() {
    logout()
    navigate("/login")
  }

  const displayName =
    user?.full_name ||
    user?.name ||
    user?.company ||
    user?.email ||
    "Utilisateur"

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive
      ? "flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/30 transition-colors"
      : "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"

  const navLinks = (
    <>
      {user?.type === "admin" && (
        <NavLink
          to="/admin/dashboard"
          className={linkClass}
          onClick={() => setMenuOpen(false)}
        >
          <Shield size={16} />
          Administration
        </NavLink>
      )}

      {user?.type === "recruiter" && (
        <>
          <NavLink
            to="/recruiter/dashboard"
            className={linkClass}
            onClick={() => setMenuOpen(false)}
          >
            <FileSearch size={16} />
            Mes sujets
          </NavLink>

          <NavLink
            to="/applications"
            className={linkClass}
            onClick={() => setMenuOpen(false)}
          >
            <History size={16} />
            Candidatures
          </NavLink>
        </>
      )}

      {user?.type === "candidate" && (
        <>
          <NavLink to="/" className={linkClass} onClick={() => setMenuOpen(false)}>
            <FileSearch size={16} />
            Sujets disponibles
          </NavLink>

          <NavLink
            to="/candidate/training"
            className={linkClass}
            onClick={() => setMenuOpen(false)}
          >
            <History size={16} />
            Entraînement libre
          </NavLink>
        </>
      )}
    </>
  )

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30">
            <UsersRound size={22} />
          </div>

          <div className="hidden sm:block">
            <h1 className="font-display text-lg font-bold leading-tight tracking-tight text-slate-900">
              AI Interview Platform
            </h1>

            {user && (
              <p className="text-xs font-medium text-slate-500">
                {ROLE_LABELS[user.type]}
              </p>
            )}
          </div>
        </div>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm md:flex">
          {navLinks}
        </nav>

        {/* Desktop user chip + logout */}
        {user && (
          <div className="hidden items-center gap-2 md:flex">
            <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 py-1.5 pl-1.5 pr-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                {getInitials(displayName)}
              </div>

              <span className="max-w-[9rem] truncate text-sm font-semibold text-slate-700">
                {displayName}
              </span>
            </div>

            <button
              onClick={handleLogout}
              title="Déconnexion"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-red-600 transition-colors hover:bg-red-50"
            >
              <LogOut size={18} />
            </button>
          </div>
        )}

        {/* Mobile toggle */}
        {user && (
          <button
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 md:hidden"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        )}
      </div>

      {/* Mobile menu */}
      {menuOpen && user && (
        <div className="border-t border-slate-200 bg-white px-6 py-4 md:hidden">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
              {getInitials(displayName)}
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-800">
                {displayName}
              </p>
              <p className="text-xs text-slate-500">{ROLE_LABELS[user.type]}</p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            {navLinks}

            <button
              onClick={handleLogout}
              className="mt-2 flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              <LogOut size={16} />
              Déconnexion
            </button>
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar
