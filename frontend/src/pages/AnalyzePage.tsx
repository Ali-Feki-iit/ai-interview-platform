import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { api } from "../api/api"
import {
  AlertCircle,
  Brain,
  Briefcase,
  CheckCircle2,
  FileText,
  Rocket,
  ShieldCheck,
  TriangleAlert,
  Upload,
} from "lucide-react"

function AnalyzePage() {
  const navigate = useNavigate()

  const [cvFile, setCvFile] = useState<File | null>(null)
  const [subjectFile, setSubjectFile] = useState<File | null>(null)

  const [loading, setLoading] = useState(false)
  const [startingInterview, setStartingInterview] = useState(false)

  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState("")

  const getMatchScore = () => {
    return (
      result?.match_score ??
      result?.matching?.match_score ??
      result?.matching?.score ??
      0
    )
  }

  const getCompatibilityLevel = () => {
    return (
      result?.matching?.compatibility_level ||
      result?.matching?.niveau_compatibilite ||
      result?.report?.compatibility_level ||
      "Non spécifié"
    )
  }

  const handlePrepareTraining = async () => {
    if (!cvFile || !subjectFile) {
      setError("Veuillez sélectionner votre CV et votre sujet d’entraînement.")
      return
    }

    try {
      setLoading(true)
      setError("")
      setResult(null)

      const formData = new FormData()
      formData.append("cv_file", cvFile)
      formData.append("subject_file", subjectFile)

      const response = await api.post("/interview/prepare", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })

      setResult(response.data)
    } catch (err: any) {
      const detail = err.response?.data?.detail

      if (typeof detail === "string") {
        setError(detail)
      } else if (typeof detail === "object" && detail !== null) {
        setError(
          `${detail.message || "Erreur de validation du document."}
Type détecté : ${detail.detected_type || "inconnu"}
Confiance : ${detail.confidence || "non spécifiée"}%
Raison : ${detail.reason || "Non spécifiée"}`
        )
      } else {
        setError(
          "Erreur pendant la préparation de l’entraînement. Vérifiez que le backend est lancé."
        )
      }
    } finally {
      setLoading(false)
    }
  }

  const handleStartTrainingInterview = async () => {
    if (!result?.application_id) {
      setError("Aucune préparation d’entretien trouvée.")
      return
    }

    try {
      setStartingInterview(true)
      setError("")

      const response = await api.post(`/sessions/start/${result.application_id}`)

      const sessionId =
        response.data.session_id ||
        response.data.id ||
        response.data.session?.id

      if (!sessionId) {
        setError("Session créée, mais aucun session_id n’a été retourné.")
        return
      }

      navigate(`/sessions/${sessionId}`)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Impossible de démarrer l’entretien d’entraînement."
      )
    } finally {
      setStartingInterview(false)
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <section className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="relative overflow-hidden rounded-[2rem] bg-slate-950 p-8 text-white shadow-2xl">
          <div className="absolute right-[-80px] top-[-80px] h-64 w-64 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="absolute bottom-[-100px] left-[-80px] h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />

          <div className="relative">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-blue-500/15 px-4 py-2 text-sm font-medium text-blue-200 ring-1 ring-blue-400/20">
              <Brain size={16} />
              Entraînement libre candidat
            </p>

            <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight md:text-5xl">
              Préparez un entretien avec votre propre CV et votre propre sujet
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-7 text-slate-300">
              Importez votre CV et un sujet de stage personnel. La plateforme
              prépare un entretien d’entraînement privé avec matching, questions
              personnalisées et session vocale sécurisée.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <div className="rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300">
                  <FileText size={24} />
                </div>

                <p className="text-3xl font-black text-blue-300">01</p>

                <p className="mt-2 text-sm font-medium text-slate-300">
                  Votre CV
                </p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/20 text-purple-300">
                  <Briefcase size={24} />
                </div>

                <p className="text-3xl font-black text-purple-300">02</p>

                <p className="mt-2 text-sm font-medium text-slate-300">
                  Sujet personnel
                </p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
                  <ShieldCheck size={24} />
                </div>

                <p className="text-3xl font-black text-emerald-300">03</p>

                <p className="mt-2 text-sm font-medium text-slate-300">
                  Entretien vocal
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                <ShieldCheck size={18} className="text-emerald-300" />
                Cet entraînement est privé.
              </p>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                Le recruteur ne voit pas vos entraînements libres. À la fin,
                vous pourrez consulter vos réponses et votre feedback
                approximatif.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] bg-white p-7 shadow-2xl ring-1 ring-slate-200/70">
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
              Préparer un entraînement
            </p>

            <h2 className="mt-2 text-3xl font-black text-slate-900">
              Importer les documents
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Sélectionnez votre CV et un sujet de stage personnel. Le système
              vérifiera automatiquement si les fichiers sont placés dans les
              bons champs.
            </p>
          </div>

          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                Votre CV
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center transition hover:border-blue-400 hover:bg-blue-50/50">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                  <Upload size={26} />
                </div>

                <span className="mt-3 text-sm font-semibold text-slate-800">
                  Choisir le CV
                </span>

                <span className="mt-1 text-xs text-slate-500">
                  Format accepté : PDF
                </span>

                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(event) => {
                    setCvFile(event.target.files?.[0] || null)
                    setError("")
                  }}
                  className="hidden"
                />
              </label>

              {cvFile && (
                <div className="mt-3 flex items-center gap-2 rounded-2xl bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
                  <FileText size={16} />
                  CV sélectionné : {cvFile.name}
                </div>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                Sujet d’entraînement
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center transition hover:border-purple-400 hover:bg-purple-50/50">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
                  <Upload size={26} />
                </div>

                <span className="mt-3 text-sm font-semibold text-slate-800">
                  Choisir le sujet
                </span>

                <span className="mt-1 text-xs text-slate-500">
                  Formats acceptés : PDF ou DOCX
                </span>

                <input
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(event) => {
                    setSubjectFile(event.target.files?.[0] || null)
                    setError("")
                  }}
                  className="hidden"
                />
              </label>

              {subjectFile && (
                <div className="mt-3 flex items-center gap-2 rounded-2xl bg-purple-50 px-4 py-3 text-sm font-medium text-purple-700">
                  <Briefcase size={16} />
                  Sujet sélectionné : {subjectFile.name}
                </div>
              )}
            </div>

            {error && (
              <div className="whitespace-pre-line rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium leading-6 text-red-700">
                <div className="mb-2 flex items-center gap-2 font-semibold">
                  <AlertCircle size={18} />
                  Vérification
                </div>

                {error}
              </div>
            )}

            <button
              onClick={handlePrepareTraining}
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-2xl bg-blue-600 px-5 py-4 font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:shadow-none"
            >
              {loading ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Préparation en cours...
                </>
              ) : (
                <>
                  <Rocket size={18} />
                  Préparer mon entretien d’entraînement
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {result && (
        <section className="mt-10 space-y-6">
          <div className="rounded-[2rem] bg-white p-8 shadow-xl ring-1 ring-slate-200/70">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-blue-600">
                  Entraînement préparé
                </p>

                <h2 className="mt-2 text-3xl font-black text-slate-900">
                  {result.cv_analysis?.candidate_name ||
                    result.candidate?.full_name ||
                    "Candidat"}
                </h2>

                <p className="mt-2 max-w-2xl text-slate-500">
                  {result.subject_analysis?.subject_title ||
                    result.subject?.title ||
                    "Sujet non spécifié"}
                </p>

                <p className="mt-3 text-sm font-semibold text-slate-500">
                  Mode : {result.mode || "training"} · Application #
                  {result.application_id}
                </p>
              </div>

              <div className="rounded-[2rem] bg-slate-950 px-8 py-6 text-center text-white shadow-xl">
                <p className="text-sm font-medium text-slate-400">
                  Score Matching
                </p>

                <p className="mt-1 text-5xl font-black">
                  {getMatchScore()}%
                </p>

                <p className="mt-2 text-sm font-semibold text-emerald-300">
                  {getCompatibilityLevel()}
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 size={22} className="mt-0.5 text-emerald-600" />

                <div>
                  <p className="font-bold text-emerald-800">
                    Votre entretien d’entraînement est prêt.
                  </p>

                  <p className="mt-1 text-sm leading-6 text-emerald-700">
                    Vous pouvez maintenant lancer une session vocale sécurisée.
                    Le score n’empêche pas l’entraînement : il sert seulement à
                    vous donner une idée de votre compatibilité.
                  </p>
                </div>
              </div>

              <button
                onClick={handleStartTrainingInterview}
                disabled={startingInterview}
                className="mt-5 rounded-2xl bg-emerald-600 px-6 py-4 font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {startingInterview
                  ? "Démarrage de l’entretien..."
                  : "Commencer l’entretien d’entraînement"}
              </button>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-[2rem] bg-white p-6 shadow-xl ring-1 ring-slate-200/70">
              <div className="mb-4 flex items-center gap-2">
                <CheckCircle2 size={20} className="text-emerald-600" />
                <h3 className="text-xl font-black text-slate-900">
                  Forces identifiées
                </h3>
              </div>

              <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
                {result.report?.main_strengths?.length > 0 ? (
                  result.report.main_strengths.map(
                    (item: string, index: number) => (
                      <li
                        key={index}
                        className="rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-800"
                      >
                        {item}
                      </li>
                    )
                  )
                ) : result.matching?.candidate_strengths?.length > 0 ? (
                  result.matching.candidate_strengths.map(
                    (item: string, index: number) => (
                      <li
                        key={index}
                        className="rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-800"
                      >
                        {item}
                      </li>
                    )
                  )
                ) : (
                  <li>Non spécifié</li>
                )}
              </ul>
            </div>

            <div className="rounded-[2rem] bg-white p-6 shadow-xl ring-1 ring-slate-200/70">
              <div className="mb-4 flex items-center gap-2">
                <TriangleAlert size={20} className="text-amber-600" />

                <h3 className="text-xl font-black text-slate-900">
                  Points à améliorer
                </h3>
              </div>

              <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
                {result.report?.missing_skills_to_verify?.length > 0 ? (
                  result.report.missing_skills_to_verify.map(
                    (item: string, index: number) => (
                      <li
                        key={index}
                        className="rounded-2xl bg-amber-50 px-4 py-3 text-amber-800"
                      >
                        {item}
                      </li>
                    )
                  )
                ) : result.matching?.missing_skills?.length > 0 ? (
                  result.matching.missing_skills.map(
                    (item: string, index: number) => (
                      <li
                        key={index}
                        className="rounded-2xl bg-amber-50 px-4 py-3 text-amber-800"
                      >
                        {item}
                      </li>
                    )
                  )
                ) : (
                  <li>Non spécifié</li>
                )}
              </ul>
            </div>
          </div>

          <div className="rounded-[2rem] bg-white p-6 shadow-xl ring-1 ring-slate-200/70">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck size={20} className="text-blue-600" />

              <h3 className="text-xl font-black text-slate-900">
                Conseil d’entraînement
              </h3>
            </div>

            <p className="mt-4 rounded-2xl bg-blue-50 p-5 leading-7 text-slate-700">
              {result.report?.recruiter_recommendation ||
                result.matching?.final_opinion ||
                "Préparez vos réponses sur les points techniques manquants, puis lancez l’entretien vocal pour vous entraîner."}
            </p>
          </div>
        </section>
      )}
    </main>
  )
}

export default AnalyzePage