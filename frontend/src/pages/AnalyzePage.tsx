import { useState } from "react"
import { api } from "../api/api"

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
        <div className="rounded-3xl bg-slate-900 p-8 text-white shadow-xl">
          <p className="mb-4 inline-block rounded-full bg-blue-500/20 px-4 py-2 text-sm text-blue-200">
            Espace recruteur
          </p>

          <h1 className="text-4xl font-bold leading-tight">
            Analyse intelligente des candidatures de stage
          </h1>

          <p className="mt-5 max-w-2xl text-slate-300">
            Importez un CV et un sujet de stage. La plateforme analyse le profil
            du candidat, calcule le score de matching et génère un rapport
            recruteur avec des questions d’entretien personnalisées.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-white/10 p-5">
              <p className="text-3xl font-bold text-blue-300">01</p>
              <p className="mt-2 text-sm text-slate-300">CV PDF</p>
            </div>

            <div className="rounded-2xl bg-white/10 p-5">
              <p className="text-3xl font-bold text-purple-300">02</p>
              <p className="mt-2 text-sm text-slate-300">Sujet PDF</p>
            </div>

            <div className="rounded-2xl bg-white/10 p-5">
              <p className="text-3xl font-bold text-emerald-300">03</p>
              <p className="mt-2 text-sm text-slate-300">Analyse IA</p>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-xl">
          <h2 className="text-2xl font-bold text-slate-900">
            Nouvelle analyse
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Sélectionnez les deux fichiers PDF.
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                CV du candidat
              </label>

              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => {
                  setCvFile(e.target.files?.[0] || null)
                  setError("")
                }}
                className="block w-full rounded-2xl border border-slate-300 bg-slate-50 p-4 text-sm"
              />

              {cvFile && (
                <p className="mt-2 text-sm text-blue-600">{cvFile.name}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Sujet de stage
              </label>

              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => {
                  setSubjectFile(e.target.files?.[0] || null)
                  setError("")
                }}
                className="block w-full rounded-2xl border border-slate-300 bg-slate-50 p-4 text-sm"
              />

              {subjectFile && (
                <p className="mt-2 text-sm text-purple-600">
                  {subjectFile.name}
                </p>
              )}
            </div>

            {error && (
              <div className="whitespace-pre-line rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="w-full rounded-2xl bg-blue-600 px-5 py-4 font-semibold text-white shadow-lg hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {loading ? "Analyse en cours..." : "Lancer l’analyse"}
            </button>
          </div>
        </div>
      </section>

      {result && (
        <section className="mt-10 space-y-6">
          <div className="rounded-3xl bg-white p-8 shadow-xl">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div>
                <p className="text-sm font-semibold uppercase text-blue-600">
                  Résultat
                </p>

                <h2 className="mt-2 text-3xl font-bold text-slate-900">
                  {result.cv_analysis?.candidate_name || "Candidat"}
                </h2>

                <p className="mt-1 text-slate-500">
                  {result.subject_analysis?.subject_title || "Sujet non spécifié"}
                </p>
              </div>

              <div className="rounded-3xl bg-slate-900 px-8 py-6 text-center text-white">
                <p className="text-sm text-slate-400">Score Matching</p>

                <p className="mt-1 text-5xl font-bold">
                  {result.matching?.match_score ?? 0}%
                </p>

                <p className="mt-2 text-sm text-emerald-300">
                  {result.matching?.compatibility_level || "Non spécifié"}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl bg-white p-6 shadow-xl">
              <h3 className="text-xl font-bold text-slate-900">
                Forces principales
              </h3>

              <ul className="mt-4 space-y-2 text-sm text-slate-600">
                {result.report?.main_strengths?.length > 0 ? (
                  result.report.main_strengths.map(
                    (item: string, index: number) => (
                      <li key={index}>✅ {item}</li>
                    )
                  )
                ) : (
                  <li>Non spécifié</li>
                )}
              </ul>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-xl">
              <h3 className="text-xl font-bold text-slate-900">
                Compétences à vérifier
              </h3>

              <ul className="mt-4 space-y-2 text-sm text-slate-600">
                {result.report?.missing_skills_to_verify?.length > 0 ? (
                  result.report.missing_skills_to_verify.map(
                    (item: string, index: number) => (
                      <li key={index}>⚠️ {item}</li>
                    )
                  )
                ) : (
                  <li>Non spécifié</li>
                )}
              </ul>
            </div>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-xl">
            <h3 className="text-xl font-bold text-slate-900">
              Recommandation recruteur
            </h3>

            <p className="mt-4 leading-7 text-slate-600">
              {result.report?.recruiter_recommendation || "Non spécifié"}
            </p>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-xl">
            <h3 className="text-xl font-bold text-slate-900">
              Questions recommandées
            </h3>

            <div className="mt-4 space-y-4">
              {result.report?.top_questions_to_ask?.length > 0 ? (
                result.report.top_questions_to_ask.map(
                  (question: string, index: number) => (
                    <div
                      key={index}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                    >
                      <p className="text-sm font-semibold text-blue-600">
                        Question {index + 1}
                      </p>

                      <p className="mt-2 text-slate-700">{question}</p>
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