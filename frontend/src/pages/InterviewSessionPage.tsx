import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { api } from "../api/api"

function InterviewSessionPage() {
  const { sessionId } = useParams()

  const [questionData, setQuestionData] = useState<any>(null)
  const [answerText, setAnswerText] = useState("")
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const loadCurrentQuestion = async () => {
    try {
      setLoading(true)
      setError("")
      setSuccess("")

      const response = await api.get(`/sessions/${sessionId}/current-question`)
      setQuestionData(response.data.data)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Impossible de charger la question actuelle."
      )
    } finally {
      setLoading(false)
    }
  }

  const submitAnswer = async () => {
    if (!answerText.trim()) {
      setError("Veuillez saisir une réponse avant de continuer.")
      return
    }

    try {
      setSubmitting(true)
      setError("")
      setSuccess("")

      await api.post(`/sessions/${sessionId}/answer`, {
        answer_text: answerText,
      })

      setAnswerText("")
      setSuccess("Réponse enregistrée avec succès.")

      await loadCurrentQuestion()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Impossible d’enregistrer la réponse."
      )
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    loadCurrentQuestion()
  }, [sessionId])

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="rounded-2xl bg-white p-8 shadow">
          Chargement de la question...
        </div>
      </main>
    )
  }

  if (error && !questionData) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="rounded-2xl bg-red-50 p-8 text-red-700 shadow">
          {error}
        </div>
      </main>
    )
  }

  if (questionData?.status === "completed") {
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <div className="rounded-3xl bg-white p-8 shadow">
          <h1 className="text-3xl font-bold text-slate-900">
            Entretien terminé
          </h1>

          <p className="mt-4 text-slate-600">
            Toutes les questions de cette session ont été traitées.
          </p>

          <Link
            to="/applications"
            className="mt-6 inline-block rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Retour à l’historique
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-6">
        <Link
          to="/applications"
          className="text-sm font-semibold text-blue-600 hover:text-blue-700"
        >
          ← Retour aux candidatures
        </Link>

        <h1 className="mt-3 text-3xl font-bold text-slate-900">
          Session d’entretien
        </h1>

        <p className="mt-2 text-slate-600">
          Les questions sont affichées une par une. Le candidat ne voit pas les
          questions suivantes à l’avance.
        </p>
      </div>

      <section className="rounded-3xl bg-white p-8 shadow">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
              Question {questionData.current_question_index + 1} /{" "}
              {questionData.total_questions}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Catégorie : {questionData.category}
            </p>
          </div>

          <div className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
            Session #{questionData.session_id}
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50 p-6">
          <h2 className="text-xl font-bold leading-8 text-slate-900">
            {questionData.question}
          </h2>
        </div>

        <div className="mt-6">
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Réponse du candidat
          </label>

          <textarea
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            rows={7}
            placeholder="Saisir la réponse du candidat..."
            className="w-full rounded-2xl border border-slate-300 bg-white p-4 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          />
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </div>
        )}

        <button
          onClick={submitAnswer}
          disabled={submitting}
          className="mt-6 w-full rounded-2xl bg-blue-600 px-5 py-4 font-semibold text-white hover:bg-blue-700 disabled:bg-slate-400"
        >
          {submitting ? "Enregistrement..." : "Enregistrer et passer à la question suivante"}
        </button>
      </section>
    </main>
  )
}

export default InterviewSessionPage