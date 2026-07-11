import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { api } from "../api/api"
import { saveAuth } from "../utils/auth"

function LoginPage() {
  const navigate = useNavigate()

  const [accountType, setAccountType] = useState("candidate")
  const [identifier, setIdentifier] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const response = await api.post("/auth/login", {
        account_type: accountType,
        identifier,
        password,
      })

      const token = response.data.access_token
      const user = response.data.user

      saveAuth(token, user)

      if (user.type === "admin") {
        navigate("/applications")
      } else if (user.type === "recruiter") {
        navigate("/applications")
      } else {
        navigate("/")
      }
    } catch (err: any) {
      setError(
        err.response?.data?.detail || "Erreur lors de la connexion."
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          Connexion
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Connectez-vous à votre espace.
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Type de compte
            </label>

            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="candidate">Candidat</option>
              <option value="recruiter">Recruteur</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              {accountType === "admin" ? "Nom admin" : "Email"}
            </label>

            <input
              type={accountType === "admin" ? "text" : "email"}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={accountType === "admin" ? "admin" : "email@test.com"}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Mot de passe
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Votre mot de passe"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          Nouveau candidat ?{" "}
          <a href="/register" className="font-semibold text-blue-600 hover:underline">
            Créer un compte
          </a>
        </p>
      </div>
    </main>
  )
}

export default LoginPage