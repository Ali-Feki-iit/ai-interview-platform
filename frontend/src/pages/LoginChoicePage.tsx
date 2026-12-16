import { Link } from "react-router-dom"
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Shield,
  Sparkles,
  UserRound,
  UsersRound,
} from "lucide-react"

const ROLES = [
  {
    to: "/admin/login",
    icon: Shield,
    title: "Admin",
    description: "Gérer les recruteurs, candidats et sujets.",
  },
  {
    to: "/recruiter/login",
    icon: Briefcase,
    title: "Recruteur",
    description: "Importer des sujets et consulter les candidatures.",
  },
  {
    to: "/candidate/login",
    icon: UserRound,
    title: "Candidat",
    description: "Voir les sujets, postuler ou faire un entraînement.",
  },
]

const FEATURES = [
  "Entretiens techniques évalués par IA",
  "Analyse de CV et matching automatique",
  "Suivi transparent des candidatures",
]

function LoginChoicePage() {
  return (
    <main className="min-h-screen bg-slate-50">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 px-6 py-20 text-white">
        <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div className="animate-float-slow pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="animate-float-slow-reverse pointer-events-none absolute -bottom-32 -right-16 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="animate-fade-in-up relative z-10 mx-auto max-w-3xl text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 backdrop-blur">
            <UsersRound size={28} />
          </div>

          <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Sparkles size={14} />
            Recrutement propulsé par l’IA
          </div>

          <h1 className="font-display mt-5 text-4xl font-bold tracking-tight md:text-5xl">
            AI Interview Platform
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-blue-100/80">
            Choisissez votre espace pour continuer.
          </p>

          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            {FEATURES.map((feature) => (
              <li
                key={feature}
                className="flex items-center gap-2 text-sm text-blue-50/90"
              >
                <CheckCircle2 size={16} className="text-emerald-400" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Role cards */}
      <div className="mx-auto max-w-5xl px-6 py-14">
        <div className="grid gap-6 md:grid-cols-3">
          {ROLES.map(({ to, icon: Icon, title, description }, index) => (
            <Link
              key={to}
              to={to}
              style={{ animationDelay: `${index * 100}ms` }}
              className="animate-fade-in-up group relative flex flex-col rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm transition-all hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-600/10 active:translate-y-0 active:scale-[0.98]"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25 transition-transform group-hover:scale-105">
                <Icon size={26} />
              </div>

              <h2 className="font-display mt-5 text-lg font-bold text-slate-900">
                {title}
              </h2>

              <p className="mt-2 flex-1 text-sm text-slate-500">
                {description}
              </p>

              <span className="mt-5 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-blue-600">
                Continuer
                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-1"
                />
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-10 text-center text-sm text-slate-500">
          Nouveau candidat ?{" "}
          <Link
            to="/candidate/register"
            className="font-semibold text-blue-600 hover:underline"
          >
            Créer un compte candidat
          </Link>
        </p>
      </div>
    </main>
  )
}

export default LoginChoicePage
