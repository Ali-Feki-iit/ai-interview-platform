import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { api } from "../api/api"

type LatestSession = {
  id: number
  status: string
  current_question_index: number
  started_at: string | null
  finished_at: string | null
}

type SecurityAlert = {
  id: number
  session_id: number
  application_id: number
  candidate_id: number | null
  recruiter_id: number | null
  alert_type: string
  severity: "low" | "medium" | "high"
  message: string
  source: string
  extra_data: any
  created_at: string | null
}

type SurveillanceSummary = {
  score: number
  level: string
  total_alerts: number
  high_alerts: number
  medium_alerts: number
  low_alerts: number
}

type ApplicationDetail = {
  id: number
  candidate_id: number | null
  candidate_name: string | null
  candidate_email: string | null
  subject_id: number | null
  subject_title: string | null
  match_score: number | null
  compatibility_level: string | null
  mode: string
  cv_analysis: any
  subject_analysis: any
  matching: any
  questions: any
  report: any
  created_at: string | null
  latest_session: LatestSession | null
  interview_result: any | null
  security_alerts: SecurityAlert[]
  surveillance_summary: SurveillanceSummary | null
}

// Frontend-only display labels for alert_type — the backend keeps sending
// the raw snake_case value (see security_alert_service.py's
// CONFIRMED_ALERT_CONFIG and InterviewSessionPage.tsx's addSecurityWarning
// calls for the full list). Any type missing here still displays fine via
// the raw-value fallback in getAlertTypeLabel().
const ALERT_TYPE_LABELS: Record<string, string> = {
  phone_detected: "Téléphone détecté",
  multiple_persons: "Plusieurs personnes détectées",
  laptop_detected: "Ordinateur portable détecté",
  book_detected: "Livre détecté",
  gaze_away: "Regard détourné",
  tab_changed: "Changement d'onglet",
  window_blur: "Perte de focus de la fenêtre",
  fullscreen_failed: "Plein écran non activé",
  time_expired: "Temps de réponse expiré",
  browser_warning: "Avertissement navigateur",
}

function getAlertTypeLabel(alertType: string): string {
  return ALERT_TYPE_LABELS[alertType] ?? alertType
}

function ApplicationDetailPage() {
  const { id } = useParams()

  const [application, setApplication] = useState<ApplicationDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function loadApplicationDetail() {
      try {
        setLoading(true)
        setError("")

        const response = await api.get(`/recruiter/applications/${id}`)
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

    loadApplicationDetail()
  }, [id])

  const formatDate = (date: string | null | undefined) => {
    if (!date) return "Non spécifié"

    return new Date(date).toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
    })
  }

  const renderJsonBlock = (title: string, data: any) => {
    return (
      <section className="rounded-2xl bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-bold text-slate-900">{title}</h2>

        <pre className="max-h-[500px] overflow-auto rounded-xl bg-slate-950 p-4 text-sm text-slate-100">
          {JSON.stringify(data || {}, null, 2)}
        </pre>
      </section>
    )
  }

  const renderList = (items: string[] | undefined, emptyText: string) => {
    if (!items || items.length === 0) {
      return <p className="text-sm text-slate-600">{emptyText}</p>
    }

    return (
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li
            key={index}
            className="rounded-xl bg-white/70 p-3 text-sm leading-6 text-slate-700"
          >
            {item}
          </li>
        ))}
      </ul>
    )
  }

  const getSeverityStyle = (severity: string) => {
    if (severity === "high") {
      return "border-red-200 bg-red-50 text-red-700"
    }

    if (severity === "medium") {
      return "border-orange-200 bg-orange-50 text-orange-700"
    }

    return "border-blue-200 bg-blue-50 text-blue-700"
  }

  const getSurveillanceScoreStyle = (score: number) => {
    if (score >= 80) {
      return "bg-emerald-50 text-emerald-700"
    }

    if (score >= 60) {
      return "bg-orange-50 text-orange-700"
    }

    return "bg-red-50 text-red-700"
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="rounded-2xl bg-white p-8 text-slate-700 shadow">
          Chargement du détail de la candidature...
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="rounded-2xl bg-red-50 p-8 text-red-600 shadow">
          {error}
        </div>

        <Link
          to="/applications"
          className="mt-6 inline-block rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Retour aux candidatures
        </Link>
      </main>
    )
  }

  if (!application) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="rounded-2xl bg-white p-8 text-slate-700 shadow">
          Candidature introuvable.
        </div>
      </main>
    )
  }

  const latestSession = application.latest_session
  const interviewResult = application.interview_result
  const evaluation = interviewResult?.evaluation
  const answers = interviewResult?.answers || []

  const securityAlerts = application.security_alerts || []
  const surveillanceSummary = application.surveillance_summary || {
    score: 100,
    level: "Entretien fiable",
    total_alerts: 0,
    high_alerts: 0,
    medium_alerts: 0,
    low_alerts: 0,
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Détail candidature #{application.id}
          </h1>

          <p className="mt-2 text-slate-600">
            Analyse complète de la candidature officielle reçue.
          </p>
        </div>

        <Link
          to="/applications"
          className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Retour aux candidatures
        </Link>
      </div>

      <section className="mb-6 rounded-2xl bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-bold text-slate-900">
          Informations générales
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-slate-500">Candidat</p>
            <p className="text-slate-900">
              {application.candidate_name || "Non spécifié"}
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-500">Email</p>
            <p className="text-slate-900">
              {application.candidate_email || "Non spécifié"}
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-500">Sujet</p>
            <p className="text-slate-900">
              {application.subject_title || "Non spécifié"}
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-500">Mode</p>
            <p className="text-slate-900">{application.mode}</p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-500">
              Score matching
            </p>
            <p className="text-slate-900">{application.match_score ?? 0}%</p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-500">
              Niveau de compatibilité
            </p>
            <p className="text-slate-900">
              {application.compatibility_level || "Non spécifié"}
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-500">Date</p>
            <p className="text-slate-900">
              {formatDate(application.created_at)}
            </p>
          </div>
        </div>
      </section>

      <section className="mb-6 rounded-2xl bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-bold text-slate-900">
          Surveillance de l’entretien
        </h2>

        <div className="grid gap-4 md:grid-cols-5">
          <div
            className={`rounded-2xl p-5 ${getSurveillanceScoreStyle(
              surveillanceSummary.score
            )}`}
          >
            <p className="text-sm font-semibold">Score surveillance</p>
            <p className="mt-2 text-3xl font-black">
              {surveillanceSummary.score}/100
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-5">
            <p className="text-sm font-semibold text-slate-500">Niveau</p>
            <p className="mt-2 text-lg font-black text-slate-900">
              {surveillanceSummary.level}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-5">
            <p className="text-sm font-semibold text-slate-500">
              Total alertes
            </p>
            <p className="mt-2 text-3xl font-black text-slate-900">
              {surveillanceSummary.total_alerts}
            </p>
          </div>

          <div className="rounded-2xl bg-red-50 p-5">
            <p className="text-sm font-semibold text-red-600">High</p>
            <p className="mt-2 text-3xl font-black text-red-700">
              {surveillanceSummary.high_alerts}
            </p>
          </div>

          <div className="rounded-2xl bg-orange-50 p-5">
            <p className="text-sm font-semibold text-orange-600">Medium</p>
            <p className="mt-2 text-3xl font-black text-orange-700">
              {surveillanceSummary.medium_alerts}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <h3 className="text-lg font-bold text-slate-900">
            Alertes détectées
          </h3>

          {securityAlerts.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm font-semibold text-emerald-700">
              Aucune alerte détectée pendant cet entretien.
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {securityAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`rounded-2xl border p-5 ${getSeverityStyle(
                    alert.severity
                  )}`}
                >
                  <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                    <div>
                      <p className="text-sm font-black uppercase">
                        {getAlertTypeLabel(alert.alert_type)}
                      </p>

                      <p className="mt-2 text-sm font-semibold">
                        {alert.message}
                      </p>
                    </div>

                    <div className="text-sm font-bold">
                      {alert.severity.toUpperCase()} · {alert.source}
                    </div>
                  </div>

                  <p className="mt-3 text-xs font-semibold opacity-80">
                    Date : {formatDate(alert.created_at)}
                  </p>

                  {alert.extra_data && (
                    <pre className="mt-3 overflow-auto rounded-xl bg-white/70 p-3 text-xs text-slate-700">
                      {JSON.stringify(alert.extra_data, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mb-6 rounded-2xl bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-bold text-slate-900">
          Résultat de l’entretien
        </h2>

        {!latestSession && (
          <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5 text-sm font-semibold text-orange-700">
            Le candidat n’a pas encore commencé l’entretien officiel.
          </div>
        )}

        {latestSession && (
          <div className="mb-6 grid gap-4 md:grid-cols-4">
            <div className="rounded-2xl bg-slate-50 p-5">
              <p className="text-sm font-semibold text-slate-500">Session</p>
              <p className="mt-2 text-xl font-black text-slate-900">
                #{latestSession.id}
              </p>
            </div>

            <div className="rounded-2xl bg-blue-50 p-5">
              <p className="text-sm font-semibold text-blue-600">Statut</p>
              <p className="mt-2 text-xl font-black text-blue-700">
                {latestSession.status}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-5">
              <p className="text-sm font-semibold text-slate-500">Début</p>
              <p className="mt-2 text-sm font-bold text-slate-900">
                {formatDate(latestSession.started_at)}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-5">
              <p className="text-sm font-semibold text-slate-500">Fin</p>
              <p className="mt-2 text-sm font-bold text-slate-900">
                {formatDate(latestSession.finished_at)}
              </p>
            </div>
          </div>
        )}

        {latestSession && interviewResult && !interviewResult.result_available && (
          <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5 text-sm font-semibold text-orange-700">
            {interviewResult.message ||
              "L’entretien n’est pas encore terminé. Le résultat final n’est pas disponible."}
          </div>
        )}

        {latestSession && interviewResult?.result_available && (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="rounded-2xl bg-blue-50 p-5">
                <p className="text-sm font-semibold text-blue-600">
                  Score matching
                </p>
                <p className="mt-2 text-3xl font-black text-blue-700">
                  {interviewResult.matching?.score ?? application.match_score ?? 0}%
                </p>
              </div>

              <div className="rounded-2xl bg-emerald-50 p-5">
                <p className="text-sm font-semibold text-emerald-600">
                  Note finale
                </p>
                <p className="mt-2 text-3xl font-black text-emerald-700">
                  {evaluation?.final_score ?? "N/A"}
                  {evaluation?.final_score !== null &&
                    evaluation?.final_score !== undefined &&
                    "/100"}
                </p>
              </div>

              <div className="rounded-2xl bg-purple-50 p-5">
                <p className="text-sm font-semibold text-purple-600">Niveau</p>
                <p className="mt-2 text-xl font-black text-purple-700">
                  {evaluation?.level || "Non spécifié"}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 p-5">
                <p className="text-sm font-semibold text-slate-500">
                  Réponses
                </p>
                <p className="mt-2 text-xl font-black text-slate-900">
                  {interviewResult.answered_questions ?? answers.length} /{" "}
                  {interviewResult.total_questions ?? "?"}
                </p>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
                <h3 className="text-xl font-black text-emerald-800">
                  Points forts
                </h3>

                <div className="mt-4">
                  {renderList(
                    evaluation?.strengths,
                    "Aucun point fort spécifié."
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
                <h3 className="text-xl font-black text-amber-800">
                  Points à améliorer
                </h3>

                <div className="mt-4">
                  {renderList(
                    evaluation?.weaknesses,
                    "Aucun point à améliorer spécifié."
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-6">
              <h3 className="text-xl font-black text-blue-800">
                Feedback final
              </h3>

              <p className="mt-4 leading-7 text-slate-700">
                {evaluation?.feedback || "Aucun feedback disponible."}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-xl font-black text-slate-900">
                Recommandation
              </h3>

              <p className="mt-4 leading-7 text-slate-700">
                {evaluation?.recommendation ||
                  "Aucune recommandation disponible."}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-xl font-black text-slate-900">
                Réponses du candidat
              </h3>

              <div className="mt-5 space-y-4">
                {answers.length > 0 ? (
                  answers.map((answer: any, index: number) => (
                    <div
                      key={answer.id || index}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                    >
                      <p className="text-sm font-bold text-blue-600">
                        Question {(answer.question_index ?? index) + 1}
                      </p>

                      <p className="mt-2 font-semibold leading-7 text-slate-900">
                        {answer.question_text}
                      </p>

                      <p className="mt-4 rounded-xl bg-white p-4 text-sm leading-7 text-slate-700">
                        {answer.answer_text || "Réponse vide."}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-600">
                    Aucune réponse sauvegardée.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-6">
        {renderJsonBlock("Analyse du CV", application.cv_analysis)}
        {renderJsonBlock("Analyse du sujet", application.subject_analysis)}
        {renderJsonBlock("Résultat du matching", application.matching)}
        {renderJsonBlock("Questions générées", application.questions)}
        {renderJsonBlock("Rapport recruteur", application.report)}
      </div>
    </main>
  )
}

export default ApplicationDetailPage