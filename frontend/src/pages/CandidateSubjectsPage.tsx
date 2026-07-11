import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { api } from "../api/api"

type Subject = {
  id: number
  title: string
  description: string | null
  subject_filename: string | null
  subject_analysis: any
  recruiter_id: number
  created_at: string
}

function CandidateSubjectsPage() {
  const navigate = useNavigate()

  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  async function loadSubjects() {
    setLoading(true)
    setError("")

    try {
      const response = await api.get("/candidates/subjects")
      setSubjects(response.data.subjects)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Impossible de charger les sujets disponibles."
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSubjects()
  }, [])

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Sujets disponibles
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Choisissez un sujet officiel proposé par un recruteur ou lancez un entraînement libre.
          </p>
        </div>

        <button
          onClick={() => navigate("/candidate/training")}
          className="rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-bold text-blue-700 hover:bg-blue-100"
        >
          Entraînement libre
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
          Chargement des sujets...
        </div>
      )}

      {!loading && subjects.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
          Aucun sujet disponible pour le moment.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {subjects.map((subject) => (
          <section
            key={subject.id}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold text-slate-900">
              {subject.title}
            </h2>

            {subject.description && (
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {subject.description}
              </p>
            )}

            {subject.subject_analysis?.technologies && (
              <div className="mt-4 flex flex-wrap gap-2">
                {subject.subject_analysis.technologies
                  .slice(0, 6)
                  .map((tech: string, index: number) => (
                    <span
                      key={index}
                      className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700"
                    >
                      {tech}
                    </span>
                  ))}
              </div>
            )}

            {subject.subject_analysis?.required_skills && (
              <div className="mt-4">
                <p className="text-sm font-bold text-slate-700">
                  Compétences demandées
                </p>

                <ul className="mt-2 list-inside list-disc text-sm text-slate-600">
                  {subject.subject_analysis.required_skills
                    .slice(0, 5)
                    .map((skill: string, index: number) => (
                      <li key={index}>{skill}</li>
                    ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                disabled
                className="rounded-xl bg-slate-300 px-4 py-3 text-sm font-bold text-white"
              >
                Postuler officiellement
              </button>

              <button
                onClick={() => navigate("/candidate/training")}
                className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                S’entraîner avec mon propre sujet
              </button>
            </div>

            <p className="mt-3 text-xs text-slate-400">
              La candidature officielle sera activée dans l’étape suivante.
            </p>
          </section>
        ))}
      </div>
    </main>
  )
}

export default CandidateSubjectsPage