import { Link } from "react-router-dom"
import { Shield, Briefcase, UserRound } from "lucide-react"

function LoginChoicePage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-bold text-slate-900">
          Choisir votre espace
        </h1>
        <p className="mt-3 text-sm text-slate-500">
          Connectez-vous selon votre rôle dans la plateforme.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Link
          to="/admin/login"
          className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm hover:border-blue-300 hover:shadow-md"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Shield size={26} />
          </div>
          <h2 className="mt-5 text-lg font-bold text-slate-900">
            Admin
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Gérer les recruteurs, candidats et sujets.
          </p>
        </Link>

        <Link
          to="/recruiter/login"
          className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm hover:border-blue-300 hover:shadow-md"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Briefcase size={26} />
          </div>
          <h2 className="mt-5 text-lg font-bold text-slate-900">
            Recruteur
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Importer des sujets et consulter les candidatures.
          </p>
        </Link>

        <Link
          to="/candidate/login"
          className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm hover:border-blue-300 hover:shadow-md"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-600 text-white">
            <UserRound size={26} />
          </div>
          <h2 className="mt-5 text-lg font-bold text-slate-900">
            Candidat
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Voir les sujets, postuler ou faire un entraînement.
          </p>
        </Link>
      </div>

      <p className="mt-8 text-center text-sm text-slate-500">
        Nouveau candidat ?{" "}
        <Link to="/candidate/register" className="font-semibold text-blue-600 hover:underline">
          Créer un compte candidat
        </Link>
      </p>
    </main>
  )
}

export default LoginChoicePage