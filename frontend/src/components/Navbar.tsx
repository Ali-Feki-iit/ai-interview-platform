import { Link } from "react-router-dom"

function Navbar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link to="/" className="text-xl font-bold text-slate-900">
          AI Interview Platform
        </Link>

        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link
            to="/"
            className="rounded-xl px-4 py-2 text-slate-700 hover:bg-slate-100"
          >
            Nouvelle analyse
          </Link>

          <Link
            to="/applications"
            className="rounded-xl px-4 py-2 text-slate-700 hover:bg-slate-100"
          >
            Historique
          </Link>
        </nav>
      </div>
    </header>
  )
}

export default Navbar