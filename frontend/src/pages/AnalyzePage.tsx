import { useState } from "react"
import { api } from "../api/api"
import {
  AlertCircle,
  Brain,
  Briefcase,
  CheckCircle2,
  FileText,
  Rocket,
  Search,
  ShieldCheck,
  TriangleAlert,
  Upload,
} from "lucide-react"

function AnalyzePage() {
  const [cvFile, setCvFile] = useState<File | null>(null)
  const [subjectFile, setSubjectFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState("")

  const handleAnalyze = async () => {
    if (!cvFile || !subjectFile) {
      setError("Veuillez sélectionner le CV et le sujet de stage.")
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
        setError("Erreur pendant l’analyse. Vérifiez que le backend est lancé.")
      }
    } finally {
      setLoading(false)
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
              <Briefcase size={16} />
              Espace recruteur
            </p>

            <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight md:text-5xl">
              Analyse intelligente des candidatures de stage
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-7 text-slate-300">
              Importez un CV et un sujet de stage. La plateforme analyse le profil
              du candidat, calcule le score de matching et génère un rapport
              recruteur avec des questions d’entretien personnalisées.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <div className="rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-300">
                  <FileText size={24} />
                </div>
                <p className="text-3xl font-black text-blue-300">01</p>
                <p className="mt-2 text-sm font-medium text-slate-300">
                  CV PDF
                </p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/20 text-purple-300">
                  <Briefcase size={24} />
                </div>
                <p className="text-3xl font-black text-purple-300">02</p>
                <p className="mt-2 text-sm font-medium text-slate-300">
                  Sujet PDF
                </p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
                  <Brain size={24} />
                </div>
                <p className="text-3xl font-black text-emerald-300">03</p>
                <p className="mt-2 text-sm font-medium text-slate-300">
                  Analyse IA
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                <ShieldCheck size={18} className="text-emerald-300" />
                Ce module permet au recruteur de préparer rapidement un entretien
                technique personnalisé.
              </p>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                Les questions générées sont destinées au recruteur et ne doivent
                pas être affichées au candidat avant l’entretien.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] bg-white p-7 shadow-2xl ring-1 ring-slate-200/70">
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
              Nouvelle analyse
            </p>

            <h2 className="mt-2 text-3xl font-black text-slate-900">
              Importer les documents
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Sélectionnez un CV PDF et un sujet de stage PDF. Le système vérifiera
              automatiquement si les fichiers sont placés dans les bons champs.
            </p>
          </div>

          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700">
                CV du candidat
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
                  accept="application/pdf"
                  onChange={(e) => {
                    setCvFile(e.target.files?.[0] || null)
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
                Sujet de stage
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-7 text-center transition hover:border-purple-400 hover:bg-purple-50/50">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
                  <Upload size={26} />
                </div>

                <span className="mt-3 text-sm font-semibold text-slate-800">
                  Choisir le sujet
                </span>

                <span className="mt-1 text-xs text-slate-500">
                  Format accepté : PDF
                </span>

                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    setSubjectFile(e.target.files?.[0] || null)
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
                  Vérification du document
                </div>
                {error}
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-2xl bg-blue-600 px-5 py-4 font-bold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:shadow-none"
            >
              {loading ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Analyse en cours...
                </>
              ) : (
                <>
                  <Rocket size={18} />
                  Lancer l’analyse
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
                  Résultat de l’analyse
                </p>

                <h2 className="mt-2 text-3xl font-black text-slate-900">
                  {result.cv_analysis?.candidate_name || "Candidat"}
                </h2>

                <p className="mt-2 max-w-2xl text-slate-500">
                  {result.subject_analysis?.subject_title || "Sujet non spécifié"}
                </p>
              </div>

              <div className="rounded-[2rem] bg-slate-950 px-8 py-6 text-center text-white shadow-xl">
                <p className="text-sm font-medium text-slate-400">
                  Score Matching
                </p>

                <p className="mt-1 text-5xl font-black">
                  {result.matching?.match_score ?? 0}%
                </p>

                <p className="mt-2 text-sm font-semibold text-emerald-300">
                  {result.matching?.compatibility_level || "Non spécifié"}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-[2rem] bg-white p-6 shadow-xl ring-1 ring-slate-200/70">
              <div className="mb-4 flex items-center gap-2">
                <CheckCircle2 size={20} className="text-emerald-600" />
                <h3 className="text-xl font-black text-slate-900">
                  Forces principales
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
                ) : (
                  <li>Non spécifié</li>
                )}
              </ul>
            </div>

            <div className="rounded-[2rem] bg-white p-6 shadow-xl ring-1 ring-slate-200/70">
              <div className="mb-4 flex items-center gap-2">
                <TriangleAlert size={20} className="text-amber-600" />
                <h3 className="text-xl font-black text-slate-900">
                  Compétences à vérifier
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
                Recommandation recruteur
              </h3>
            </div>

            <p className="mt-4 rounded-2xl bg-blue-50 p-5 leading-7 text-slate-700">
              {result.report?.recruiter_recommendation || "Non spécifié"}
            </p>
          </div>

          <div className="rounded-[2rem] bg-white p-6 shadow-xl ring-1 ring-slate-200/70">
            <div className="mb-4 flex items-center gap-2">
              <Search size={20} className="text-slate-700" />
              <h3 className="text-xl font-black text-slate-900">
                Questions recommandées
              </h3>
            </div>

            <div className="mt-4 space-y-4">
              {result.report?.top_questions_to_ask?.length > 0 ? (
                result.report.top_questions_to_ask.map(
                  (question: string, index: number) => (
                    <div
                      key={index}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                    >
                      <p className="text-sm font-bold text-blue-600">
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
          </div>
        </section>
      )}
    </main>
  )
}

export default AnalyzePage