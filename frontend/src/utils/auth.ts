export type AuthUser = {
  type: "admin" | "recruiter" | "candidate"
  id?: number
  name?: string
  full_name?: string
  email?: string
  phone?: string
  company?: string
}

export function saveAuth(token: string, user: AuthUser) {
  localStorage.setItem("access_token", token)
  localStorage.setItem("auth_user", JSON.stringify(user))
}

export function getToken() {
  return localStorage.getItem("access_token")
}

export function getAuthUser(): AuthUser | null {
  const user = localStorage.getItem("auth_user")

  if (!user) {
    return null
  }

  try {
    return JSON.parse(user)
  } catch {
    return null
  }
}

export function logout() {
  localStorage.removeItem("access_token")
  localStorage.removeItem("auth_user")
}