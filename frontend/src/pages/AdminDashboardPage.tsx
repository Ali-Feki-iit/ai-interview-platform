import { useEffect, useState } from "react"
import { api } from "../api/api"

type Recruiter = {
  id: number
  full_name: string
  email: string
  company: string
  is_active: boolean
}

type Candidate = {
  id: number
  full_name: string
  email: string
  phone: string
  is_active: boolean
}

type Subject = {
  subject_title: string
  subject_filename: string
  created_at: string
}

function AdminDashboardPage() {
  const [recruiters, setRecruiters] = useState<Recruiter[]>([])
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])

  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [company, setCompany] = useState("")
  const [password, setPassword] = useState("")

  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [loading, setLoading] = useState(false)

  async function loadAdminData() {
    const [recruitersResponse, candidatesResponse, subjectsResponse] =
      await Promise.all([
        api.get("/admin/recruiters"),
        api.get("/admin/candidates"),
        api.get("/admin/subjects"),
      ])

    setRecruiters(recruitersResponse.data.recruiters)
    setCandidates(candidatesResponse.data.candidates)
    setSubjects(subjectsResponse.data.subjects)
  }

  async function handleCreateRecruiter(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSuccess("")
    setLoading(true)

    try {
      await api.post("/admin/recruiters", {
        full_name: fullName,
        email,
        password,
        company,
      })

      setSuccess("Compte recruteur créé avec succès.")
      setFullName("")
      setEmail("")
      setCompany("")
      setPassword("")
      await loadAdminData()
    } catch (err: any) {
      setError(err.response?.data?.detail || "Erreur lors de la création du recruteur.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAdminData().catch(() => {
      setError("Impossible de charger les données admin. Connectez-vous comme admin.")
    })
  }, [])

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Tableau de bord administrateur
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Gestion des recruteurs, consultation des candidats et des sujets existants.
        </p>
      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Recruteurs</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{recruiters.length}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Candidats</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{candidates.length}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Sujets existants</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{subjects.length}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Créer un compte recruteur
          </h2>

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

          <form onSubmit={handleCreateRecruiter} className="mt-6 space-y-4">
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nom complet"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
              required
            />

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email recruteur"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
              required
            />

            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Entreprise"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
              required
            />

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mot de passe"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
              required
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-slate-400"
            >
              {loading ? "Création..." : "Créer le recruteur"}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Liste des recruteurs
          </h2>

          <div className="mt-6 space-y-3">
            {recruiters.map((recruiter) => (
              <div key={recruiter.id} className="rounded-xl border border-slate-200 p-4">
                <p className="font-semibold text-slate-900">{recruiter.full_name}</p>
                <p className="text-sm text-slate-500">{recruiter.email}</p>
                <p className="text-sm text-slate-500">{recruiter.company}</p>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  {recruiter.is_active ? "Actif" : "Désactivé"}
                </p>
              </div>
            ))}

            {recruiters.length === 0 && (
              <p className="text-sm text-slate-500">Aucun recruteur.</p>
            )}
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Candidats inscrits
          </h2>

          <div className="mt-6 space-y-3">
            {candidates.map((candidate) => (
              <div key={candidate.id} className="rounded-xl border border-slate-200 p-4">
                <p className="font-semibold text-slate-900">{candidate.full_name}</p>
                <p className="text-sm text-slate-500">{candidate.email}</p>
                <p className="text-sm text-slate-500">{candidate.phone}</p>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  {candidate.is_active ? "Actif" : "Désactivé"}
                </p>
              </div>
            ))}

            {candidates.length === 0 && (
              <p className="text-sm text-slate-500">Aucun candidat inscrit.</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Sujets existants
          </h2>

          <div className="mt-6 space-y-3">
            {subjects.map((subject, index) => (
              <div key={index} className="rounded-xl border border-slate-200 p-4">
                <p className="font-semibold text-slate-900">
                  {subject.subject_title}
                </p>
                <p className="text-sm text-slate-500">
                  Fichier : {subject.subject_filename}
                </p>
              </div>
            ))}

            {subjects.length === 0 && (
              <p className="text-sm text-slate-500">
                Aucun sujet analysé pour le moment.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}

export default AdminDashboardPage