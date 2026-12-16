import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Briefcase, Lock, Mail } from "lucide-react"
import { api } from "../api/api"
import { saveAuth } from "../utils/auth"
import AuthLayout from "../components/AuthLayout"
import Alert from "../components/Alert"
import { PasswordField, TextField } from "../components/FormFields"

function RecruiterLoginPage() {
  const navigate = useNavigate()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const response = await api.post("/auth/login", {
        account_type: "recruiter",
        identifier: email,
        password,
      })

      saveAuth(response.data.access_token, response.data.user)
      navigate("/recruiter/dashboard")
    } catch (err: any) {
      setError(err.response?.data?.detail || "Erreur de connexion recruteur.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      icon={<Briefcase size={22} />}
      roleLabel="Espace recruteur"
      title="Connexion"
      subtitle="Connectez-vous avec le compte créé par l’admin."
    >
      {error && <Alert type="error">{error}</Alert>}

      <form onSubmit={handleLogin} className="space-y-5">
        <TextField
          label="Email"
          icon={<Mail size={17} />}
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="recruteur@test.com"
          autoComplete="email"
          required
        />

        <PasswordField
          label="Mot de passe"
          icon={<Lock size={17} />}
          value={password}
          onChange={setPassword}
          placeholder="Mot de passe"
          autoComplete="current-password"
          required
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition-all hover:shadow-lg hover:shadow-blue-600/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:from-slate-400 disabled:to-slate-400 disabled:shadow-none disabled:active:scale-100"
        >
          {loading ? "Connexion..." : "Se connecter"}
        </button>
      </form>
    </AuthLayout>
  )
}

export default RecruiterLoginPage
