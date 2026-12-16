import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft, CheckCircle2, Sparkles, UsersRound } from "lucide-react"

const FEATURES = [
  "Entretiens techniques évalués par IA",
  "Analyse de CV et matching automatique",
  "Suivi transparent des candidatures",
]

type AuthLayoutProps = {
  icon: ReactNode
  roleLabel: string
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
  backTo?: string
}

function AuthLayout({
  icon,
  roleLabel,
  title,
  subtitle,
  children,
  footer,
  backTo = "/login",
}: AuthLayoutProps) {
  return (
    <main className="grid min-h-screen md:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 px-12 py-14 text-white md:flex">
        <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div className="animate-float-slow pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="animate-float-slow-reverse pointer-events-none absolute -bottom-32 -right-16 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

        <Link to="/login" className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 backdrop-blur">
            <UsersRound size={22} />
          </div>
          <span className="font-display text-lg font-bold tracking-tight">
            AI Interview Platform
          </span>
        </Link>

        <div className="relative z-10">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Sparkles size={14} />
            Recrutement propulsé par l’IA
          </div>

          <h2 className="font-display text-3xl font-bold leading-tight">
            Des entretiens plus justes,
            <br /> évalués en toute objectivité.
          </h2>

          <ul className="mt-8 space-y-4">
            {FEATURES.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-3 text-sm text-blue-50/90"
              >
                <CheckCircle2
                  size={18}
                  className="mt-0.5 shrink-0 text-emerald-400"
                />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-blue-100/60">
          © {new Date().getFullYear()} AI Interview Platform
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-slate-50 px-6 py-12">
        <div className="w-full max-w-md">
          {backTo && (
            <Link
              to={backTo}
              className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-slate-700"
            >
              <ArrowLeft size={15} />
              Changer d’espace
            </Link>
          )}

          <div className="animate-fade-in-up rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30">
                {icon}
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-blue-600">
                  {roleLabel}
                </p>
                <h1 className="font-display text-xl font-bold text-slate-900">
                  {title}
                </h1>
              </div>
            </div>

            <p className="mb-6 text-sm text-slate-500">{subtitle}</p>

            {children}
          </div>

          {footer && (
            <div className="animate-fade-in-up mt-6 text-center [animation-delay:150ms]">
              {footer}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

export default AuthLayout
