import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Lock, Mail, Phone, User, UserPlus } from "lucide-react"
import { api } from "../api/api"
import AuthLayout from "../components/AuthLayout"
import Alert from "../components/Alert"
import { PasswordField, TextField } from "../components/FormFields"

function CandidateRegisterPage() {
  const navigate = useNavigate()

  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSuccess("")
    setLoading(true)

    try {
      await api.post("/candidates/register", {
        full_name: fullName,
        email,
        phone,
        password,
      })

      setSuccess("Compte candidat créé avec succès. Vous pouvez vous connecter.")

      setTimeout(() => {
        navigate("/login")
      }, 1200)
    } catch (err: any) {
      setError(
        err.response?.data?.detail || "Erreur lors de la création du compte."
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      icon={<UserPlus size={22} />}
      roleLabel="Espace candidat"
      title="Créer un compte"
      subtitle="Créez votre compte pour lancer votre analyse et votre entretien."
      footer={
        <p className="text-sm text-slate-500">
          Déjà un compte ?{" "}
          <Link
            to="/candidate/login"
            className="font-semibold text-blue-600 hover:underline"
          >
            Se connecter
          </Link>
        </p>
      }
    >
      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <form onSubmit={handleRegister} className="space-y-5">
        <TextField
          label="Nom complet"
          icon={<User size={17} />}
          value={fullName}
          onChange={setFullName}
          placeholder="Jean Dupont"
          autoComplete="name"
          required
        />

        <TextField
          label="Email"
          icon={<Mail size={17} />}
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="vous@exemple.com"
          autoComplete="email"
          required
        />

        <TextField
          label="Téléphone"
          icon={<Phone size={17} />}
          value={phone}
          onChange={setPhone}
          placeholder="06 00 00 00 00"
          autoComplete="tel"
          required
        />

        <PasswordField
          label="Mot de passe"
          icon={<Lock size={17} />}
          value={password}
          onChange={setPassword}
          placeholder="Mot de passe"
          autoComplete="new-password"
          required
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition-all hover:shadow-lg hover:shadow-blue-600/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:from-slate-400 disabled:to-slate-400 disabled:shadow-none disabled:active:scale-100"
        >
          {loading ? "Création..." : "Créer mon compte"}
        </button>
      </form>
    </AuthLayout>
  )
}

export default CandidateRegisterPage
