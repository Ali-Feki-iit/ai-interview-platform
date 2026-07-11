import { Navigate } from "react-router-dom"
import { getAuthUser, getToken } from "../utils/auth"

type ProtectedRouteProps = {
  children: React.ReactNode
  allowedRoles: Array<"admin" | "recruiter" | "candidate">
}

function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const token = getToken()
  const user = getAuthUser()

 if (!token || !user) {
  return <Navigate to="/login" replace />
}

  if (!allowedRoles.includes(user.type)) {
    if (user.type === "admin") {
      return <Navigate to="/admin/dashboard" replace />
    }

  if (user.type === "recruiter") {
  return <Navigate to="/recruiter/dashboard" replace />
}

    return <Navigate to="/" replace />
  }

  return children
}

export default ProtectedRoute