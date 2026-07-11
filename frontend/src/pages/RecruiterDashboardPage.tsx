import { useEffect, useState } from "react"
import { api } from "../api/api"

type Subject = {
  id: number
  title: string
  description: string | null
  subject_filename: string | null
  subject_analysis: any
  is_active: boolean
  created_at: string
}

function RecruiterDashboardPage() {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [file, setFile] = useState<File | null>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  async function loadSubjects() {
    const response = await api.get("/recruiter/subjects")
    setSubjects(response.data.subjects)
  }

  async function handleImportSubject(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (!file) {
      setError("Veuillez sélectionner un fichier PDF ou DOCX.")
      return
    }

    const formData = new FormData()
    formData.append("file", file)

    setLoading(true)

    try {
      await api.post("/recruiter/subjects", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      })

      setSuccess("Sujet importé et analysé avec succès.")
      setFile(null)

      const input = document.getElementById("subject-file") as HTMLInputElement
      if (input) {
        input.value = ""
      }

      await loadSubjects()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Erreur lors de l’importation du sujet."
      )
    } finally {
      setLoading(false)
    }
  }

  async function handleDisableSubject(subjectId: number) {
    setError("")
    setSuccess("")

    try {
      await api.patch(`/recruiter/subjects/${subjectId}/disable`)
      setSuccess("Sujet désactivé avec succès.")
      await loadSubjects()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Erreur lors de la désactivation du sujet."
      )
    }
  }

  useEffect(() => {
    loadSubjects().catch(() => {
      setError("Impossible de charger vos sujets. Connectez-vous comme recruteur.")
    })
  }, [])

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Tableau de bord recruteur
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Importez vos sujets de stage en PDF ou DOCX. Ils seront analysés automatiquement et rendus visibles aux candidats.
        </p>
      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Total sujets</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {subjects.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Sujets actifs</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {subjects.filter((subject) => subject.is_active).length}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Importer un sujet
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Formats acceptés : PDF ou DOCX.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </div>
          )}

          <form onSubmit={handleImportSubject} className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Fichier sujet
              </label>

              <input
                id="subject-file"
                type="file"
                accept=".pdf,.docx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                required
              />
            </div>

            {file && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                Fichier sélectionné :{" "}
                <span className="font-semibold text-slate-900">
                  {file.name}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {loading ? "Analyse du sujet..." : "Importer et analyser"}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Mes sujets
          </h2>

          <div className="mt-6 space-y-3">
            {subjects.map((subject) => (
              <div
                key={subject.id}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-900">
                      {subject.title}
                    </p>

                    {subject.description && (
                      <p className="mt-2 text-sm text-slate-500">
                        {subject.description}
                      </p>
                    )}

                    {subject.subject_filename && (
                      <p className="mt-2 text-xs text-slate-500">
                        Fichier : {subject.subject_filename}
                      </p>
                    )}

                    {subject.subject_analysis?.technologies && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {subject.subject_analysis.technologies
                          .slice(0, 5)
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

                    <p className="mt-3 text-xs font-semibold text-slate-600">
                      {subject.is_active ? "Actif" : "Désactivé"}
                    </p>
                  </div>

                  {subject.is_active && (
                    <button
                      onClick={() => handleDisableSubject(subject.id)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Désactiver
                    </button>
                  )}
                </div>
              </div>
            ))}

            {subjects.length === 0 && (
              <p className="text-sm text-slate-500">
                Aucun sujet importé pour le moment.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}

export default RecruiterDashboardPage