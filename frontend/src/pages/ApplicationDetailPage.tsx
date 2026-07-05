import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { api } from "../api/api"

function ApplicationDetailPage() {
  const { id } = useParams()
  const [application, setApplication] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function loadApplication() {
      try {
        setLoading(true)
        setError("")

        const response = await api.get(`/applications/${id}`)
        setApplication(response.data.application)
      } catch (err: any) {
        const detail = err.response?.data?.detail

        if (typeof detail === "string") {
          setError(detail)
        } else if (typeof detail === "object" && detail !== null) {
          setError(detail.message || JSON.stringify(detail))
        } else {
          setError("Impossible de charger le détail de la candidature.")
        }
      } finally {
        setLoading(false)
      }
    }

    loadApplication()
  }, [id])

  const formatDate = (date: string | null) => {
    if (!date) return "Non spécifié"

    return new Date(date).toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
    })
  }

  const renderList = (items: string[] | undefined, icon: string) => {
    if (!items || items.length === 0) {
      return <li>Non spécifié</li>
    }

    return items.map((item, index) => (
      <li key={index}>
        {icon} {item}
      </li>
    ))
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="rounded-2xl bg-white p-8 text-slate-700 shadow">
          Chargement du détail...
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="rounded-2xl bg-red-50 p-8 text-red-600 shadow">
          {error}
        </div>
      </main>
    )
  }

  if (!application) {
    return (
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="rounded-2xl bg-white p-8 text-slate-700 shadow">
          Candidature introuvable.
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <Link
            to="/applications"
            className="text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            ← Retour à l’historique
          </Link>

          <h1 className="mt-3 text-3xl font-bold text-slate-900">
            Détail candidature #{application.id}
          </h1>

          <p className="mt-2 text-slate-600">
            Analyse complète de la candidature sauvegardée.
          </p>
        </div>

        <div className="rounded-3xl bg-slate-900 px-8 py-6 text-center text-white shadow">
          <p className="text-sm text-slate-400">Score Matching</p>

          <p className="mt-1 text-5xl font-bold">
            {application.match_score ?? 0}%
          </p>

          <p className="mt-2 text-sm text-emerald-300">
            {application.compatibility_level || "Non spécifié"}
          </p>
        </div>
      </div>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl bg-white p-6 shadow">
          <h2 className="text-xl font-bold text-slate-900">Candidat</h2>

          <div className="mt-4 space-y-3 text-sm text-slate-600">
            <p>
              <span className="font-semibold text-slate-900">Nom :</span>{" "}
              {application.candidate_name || "Non spécifié"}
            </p>

            <p>
              <span className="font-semibold text-slate-900">Email :</span>{" "}
              {application.candidate_email || "Non spécifié"}
            </p>

            <p>
              <span className="font-semibold text-slate-900">Téléphone :</span>{" "}
              {application.cv_analysis?.phone || "Non spécifié"}
            </p>

            <p>
              <span className="font-semibold text-slate-900">
                Localisation :
              </span>{" "}
              {application.cv_analysis?.location || "Non spécifié"}
            </p>

            <p>
              <span className="font-semibold text-slate-900">CV :</span>{" "}
              {application.cv_filename}
            </p>

            <p>
              <span className="font-semibold text-slate-900">Date :</span>{" "}
              {formatDate(application.created_at)}
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow">
          <h2 className="text-xl font-bold text-slate-900">Sujet de stage</h2>

          <div className="mt-4 space-y-3 text-sm text-slate-600">
            <p>
              <span className="font-semibold text-slate-900">Titre :</span>{" "}
              {application.subject_title || "Non spécifié"}
            </p>

            <p>
              <span className="font-semibold text-slate-900">Fichier :</span>{" "}
              {application.subject_filename}
            </p>

            <p>
              <span className="font-semibold text-slate-900">Niveau :</span>{" "}
              {application.subject_analysis?.expected_level || "Non spécifié"}
            </p>

            <p>
              <span className="font-semibold text-slate-900">Difficulté :</span>{" "}
              {application.subject_analysis?.difficulty_level || "Non spécifié"}
            </p>

            <p>
              <span className="font-semibold text-slate-900">Département :</span>{" "}
              {application.subject_analysis?.company_or_department ||
                "Non spécifié"}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-3xl bg-white p-6 shadow">
        <h2 className="text-xl font-bold text-slate-900">Résumé recruteur</h2>

        <div className="mt-4 space-y-4 text-sm leading-7 text-slate-600">
          <p>{application.report?.candidate_summary || "Non spécifié"}</p>
          <p>{application.report?.subject_summary || "Non spécifié"}</p>
          <p>{application.report?.matching_summary || "Non spécifié"}</p>
        </div>
      </section>

      <section className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl bg-white p-6 shadow">
          <h2 className="text-xl font-bold text-slate-900">
            Forces principales
          </h2>

          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            {renderList(application.report?.main_strengths, "✅")}
          </ul>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow">
          <h2 className="text-xl font-bold text-slate-900">
            Faiblesses principales
          </h2>

          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            {renderList(application.report?.main_weaknesses, "⚠️")}
          </ul>
        </div>
      </section>

      <section className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl bg-white p-6 shadow">
          <h2 className="text-xl font-bold text-slate-900">
            Compétences manquantes
          </h2>

          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            {renderList(application.matching?.missing_skills, "❌")}
          </ul>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow">
          <h2 className="text-xl font-bold text-slate-900">
            Points à vérifier en entretien
          </h2>

          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            {renderList(application.matching?.interview_focus_points, "🎯")}
          </ul>
        </div>
      </section>

      <section className="mt-6 rounded-3xl bg-white p-6 shadow">
        <h2 className="text-xl font-bold text-slate-900">
          Questions recommandées
        </h2>

        <div className="mt-4 space-y-4">
          {application.report?.top_questions_to_ask?.length > 0 ? (
            application.report.top_questions_to_ask.map(
              (question: string, index: number) => (
                <div
                  key={index}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                >
                  <p className="text-sm font-semibold text-blue-600">
                    Question {index + 1}
                  </p>

                  <p className="mt-2 text-sm leading-6 text-slate-700">
                    {question}
                  </p>
                </div>
              )
            )
          ) : (
            <p className="text-sm text-slate-600">
              Aucune question recommandée.
            </p>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-3xl bg-white p-6 shadow">
        <h2 className="text-xl font-bold text-slate-900">
          Recommandation finale
        </h2>

        <p className="mt-4 leading-7 text-slate-600">
          {application.report?.recruiter_recommendation || "Non spécifié"}
        </p>

        <p className="mt-4 leading-7 text-slate-600">
          {application.report?.final_decision_support || "Non spécifié"}
        </p>
      </section>
    </main>
  )
}

export default ApplicationDetailPage