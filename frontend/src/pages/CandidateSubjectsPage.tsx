import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { api } from "../api/api"

type Subject = {
  id: number
  title: string
  description: string | null
  recruiter_id: number
  created_at: string
}

type ApplyResult = {
  application_id: number
  match_score: number
  matching_threshold: number
  interview_allowed: boolean
  message: string
}

function CandidateSubjectsPage() {
  const navigate = useNavigate()

  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [selectedFiles, setSelectedFiles] = useState<Record<number, File | null>>({})
  const [applyingSubjectId, setApplyingSubjectId] = useState<number | null>(null)
  const [applyResults, setApplyResults] = useState<Record<number, ApplyResult>>({})

  async function loadSubjects() {
    try {
      setLoading(true)
      setError("")

      const response = await api.get("/candidates/subjects")
      setSubjects(response.data.subjects || [])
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

  function handleFileChange(subjectId: number, file: File | null) {
    setSelectedFiles((previous) => ({
      ...previous,
      [subjectId]: file,
    }))
  }

  async function handleOpenSubjectFile(subjectId: number) {
    try {
      setError("")

      const response = await api.get(
        `/candidates/subjects/${subjectId}/file`,
        {
          responseType: "blob",
        }
      )

      const fileUrl = URL.createObjectURL(response.data)
      window.open(fileUrl, "_blank")

      setTimeout(() => {
        URL.revokeObjectURL(fileUrl)
      }, 10000)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Impossible d’ouvrir le fichier du sujet."
      )
    }
  }

  async function handleOfficialApply(subjectId: number) {
    const cvFile = selectedFiles[subjectId]

    if (!cvFile) {
      alert("Veuillez choisir un CV PDF avant de postuler.")
      return
    }

    try {
      setApplyingSubjectId(subjectId)
      setError("")

      const formData = new FormData()
      formData.append("cv_file", cvFile)

      const response = await api.post(
        `/candidates/subjects/${subjectId}/apply`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      )

      setApplyResults((previous) => ({
        ...previous,
        [subjectId]: {
          application_id: response.data.application_id,
          match_score: response.data.match_score,
          matching_threshold: response.data.matching_threshold,
          interview_allowed: response.data.interview_allowed,
          message: response.data.message,
        },
      }))
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Erreur lors de la postulation officielle."
      )
    } finally {
      setApplyingSubjectId(null)
    }
  }

  async function handleStartInterview(applicationId: number) {
    try {
      setError("")

      const response = await api.post(`/sessions/start/${applicationId}`)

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
          "Impossible de démarrer l’entretien."
      )
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-10">
        <p className="text-slate-600">Chargement des sujets disponibles...</p>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 flex items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Sujets officiels disponibles
          </h1>

          <p className="mt-2 max-w-3xl text-slate-600">
            Consultez le sujet officiel publié par le recruteur, importez votre
            CV, puis lancez le matching. Si votre score est suffisant, vous
            pourrez commencer l’entretien.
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
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {subjects.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="font-semibold text-slate-700">
            Aucun sujet officiel disponible pour le moment.
          </p>
        </div>
      ) : (
        <div className="grid gap-6">
          {subjects.map((subject) => {
            const result = applyResults[subject.id]
            const isApplying = applyingSubjectId === subject.id

            return (
              <section
                key={subject.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="mb-5">
                  <h2 className="text-xl font-extrabold text-slate-900">
                    {subject.title}
                  </h2>

                  {subject.description && (
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {subject.description}
                    </p>
                  )}

                  <p className="mt-3 text-xs font-semibold text-slate-400">
                    Sujet #{subject.id} · Recruteur #{subject.recruiter_id}
                  </p>

                  <button
                    onClick={() => handleOpenSubjectFile(subject.id)}
                    className="mt-4 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Consulter le sujet PDF
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Importer votre CV PDF
                  </label>

                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(event) =>
                      handleFileChange(
                        subject.id,
                        event.target.files?.[0] || null
                      )
                    }
                    className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />

                  <button
                    onClick={() => handleOfficialApply(subject.id)}
                    disabled={isApplying}
                    className="mt-4 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                  >
                    {isApplying
                      ? "Analyse en cours..."
                      : "Postuler officiellement"}
                  </button>
                </div>

                {result && (
                  <div className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Résultat du matching
                    </h3>

                    <p className="mt-2 text-sm text-slate-700">
                      Score obtenu :
                      <span className="ml-2 font-extrabold">
                        {result.match_score} / 100
                      </span>
                    </p>

                    <p className="mt-1 text-sm text-slate-700">
                      Seuil requis :
                      <span className="ml-2 font-extrabold">
                        {result.matching_threshold} / 100
                      </span>
                    </p>

                    {result.interview_allowed ? (
                      <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
                        <p className="font-bold text-green-700">
                          Matching accepté. Vous pouvez commencer l’entretien.
                        </p>

                        <button
                          onClick={() =>
                            handleStartInterview(result.application_id)
                          }
                          className="mt-4 rounded-xl bg-green-600 px-5 py-3 text-sm font-bold text-white hover:bg-green-700"
                        >
                          Commencer l’entretien
                        </button>
                      </div>
                    ) : (
                      <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-4">
                        <p className="font-bold text-orange-700">
                          Score insuffisant. L’entretien n’est pas autorisé pour
                          cette candidature.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}
    </main>
  )
}

export default CandidateSubjectsPage