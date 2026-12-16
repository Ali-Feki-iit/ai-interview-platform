import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { api } from "../api/api"

type ApplicationItem = {
  id: number
  candidate_id: number | null
  candidate_name: string | null
  candidate_email: string | null
  subject_id: number | null
  subject_title: string | null
  match_score: number | null
  compatibility_level: string | null
  mode: string
  created_at: string | null
}

function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function loadApplications() {
      try {
        setLoading(true)
        setError("")

        const response = await api.get("/recruiter/applications")
        const data = response.data?.applications

        if (Array.isArray(data)) {
          setApplications(data)
        } else {
          setApplications([])
        }
      } catch (err: any) {
        const detail = err.response?.data?.detail

        if (typeof detail === "string") {
          setError(detail)
        } else if (typeof detail === "object" && detail !== null) {
          setError(detail.message || JSON.stringify(detail))
        } else {
          setError(
            "Impossible de charger les candidatures reçues. Vérifiez que le backend est lancé."
          )
        }
      } finally {
        setLoading(false)
      }
    }

    loadApplications()
  }, [])

  const formatDate = (date: string | null) => {
    if (!date) return "Non spécifié"

    return new Date(date).toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
    })
  }

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Candidatures reçues
          </h1>

          <p className="mt-2 text-slate-600">
            Liste des candidatures officielles liées à vos sujets publiés.
          </p>
        </div>

        <Link
          to="/recruiter/dashboard"
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Mes sujets
        </Link>
      </div>

      {loading && (
        <div className="rounded-2xl bg-white p-8 text-slate-700 shadow">
          Chargement des candidatures...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl bg-red-50 p-8 text-red-600 shadow">
          {error}
        </div>
      )}

      {!loading && !error && applications.length === 0 && (
        <div className="rounded-2xl bg-white p-8 text-slate-700 shadow">
          Aucune candidature officielle reçue pour le moment.
        </div>
      )}

      {!loading && !error && applications.length > 0 && (
        <div className="rounded-2xl bg-white p-6 shadow">
          <p className="mb-4 text-sm font-semibold text-slate-700">
            Nombre de candidatures reçues : {applications.length}
          </p>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b bg-slate-100 text-slate-700">
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Candidat</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Sujet</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Compatibilité</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>

              <tbody>
                {applications.map((application) => (
                  <tr
                    key={application.id}
                    className="border-b hover:bg-slate-50"
                  >
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      #{application.id}
                    </td>

                    <td className="px-4 py-3 text-slate-700">
                      {application.candidate_name || "Non spécifié"}
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      {application.candidate_email || "Non spécifié"}
                    </td>

                    <td className="max-w-md px-4 py-3 text-slate-700">
                      {application.subject_title || "Non spécifié"}
                    </td>

                    <td className="px-4 py-3">
                      <span className="rounded-full bg-blue-100 px-3 py-1 font-semibold text-blue-700">
                        {application.match_score ?? 0}%
                      </span>
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      {application.compatibility_level || "Non spécifié"}
                    </td>

                    <td className="px-4 py-3">
                      <span className="rounded-full bg-green-100 px-3 py-1 font-semibold text-green-700">
                        {application.mode}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-slate-500">
                      {formatDate(application.created_at)}
                    </td>

                    <td className="px-4 py-3">
                      <Link
                        to={`/applications/${application.id}`}
                        className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                      >
                        Voir détail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  )
}

export default ApplicationsPage