import { Link, useParams } from "react-router-dom"

function ApplicationDetailPage() {
  const { id } = useParams()

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <Link
        to="/applications"
        className="text-sm font-semibold text-blue-600 hover:text-blue-700"
      >
        ← Retour à l’historique
      </Link>

      <div className="mt-6 rounded-2xl bg-white p-8 shadow">
        <h1 className="text-3xl font-bold text-slate-900">
          Détail candidature #{id}
        </h1>

        <p className="mt-3 text-slate-600">
          Cette page affichera le détail complet de la candidature.
        </p>
      </div>
    </main>
  )
}

export default ApplicationDetailPage