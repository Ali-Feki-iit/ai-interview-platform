import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom"

import Navbar from "./components/Navbar"
import ProtectedRoute from "./components/ProtectedRoute"

import LoginChoicePage from "./pages/LoginChoicePage"
import AdminLoginPage from "./pages/AdminLoginPage"
import RecruiterLoginPage from "./pages/RecruiterLoginPage"
import CandidateLoginPage from "./pages/CandidateLoginPage"
import CandidateRegisterPage from "./pages/CandidateRegisterPage"

import AdminDashboardPage from "./pages/AdminDashboardPage"
import RecruiterDashboardPage from "./pages/RecruiterDashboardPage"

import CandidateSubjectsPage from "./pages/CandidateSubjectsPage"
import AnalyzePage from "./pages/AnalyzePage"

import ApplicationsPage from "./pages/ApplicationsPage"
import ApplicationDetailPage from "./pages/ApplicationDetailPage"
import InterviewSessionPage from "./pages/InterviewSessionPage"

function AppContent() {
  const location = useLocation()

  const hideNavbar =
    location.pathname.startsWith("/login") ||
    location.pathname.startsWith("/admin/login") ||
    location.pathname.startsWith("/recruiter/login") ||
    location.pathname.startsWith("/candidate/login") ||
    location.pathname.startsWith("/candidate/register") ||
    location.pathname.startsWith("/register") ||
    location.pathname.startsWith("/sessions/")

  return (
    <div className="min-h-screen bg-slate-50">
      {!hideNavbar && <Navbar />}

      <Routes>
        {/* Public auth routes */}
        <Route path="/login" element={<LoginChoicePage />} />
        <Route path="/register" element={<Navigate to="/candidate/register" replace />} />

        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/recruiter/login" element={<RecruiterLoginPage />} />
        <Route path="/candidate/login" element={<CandidateLoginPage />} />
        <Route path="/candidate/register" element={<CandidateRegisterPage />} />

        {/* Admin routes */}
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Recruiter routes */}
        <Route
          path="/recruiter/dashboard"
          element={
            <ProtectedRoute allowedRoles={["recruiter"]}>
              <RecruiterDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/applications"
          element={
            <ProtectedRoute allowedRoles={["recruiter"]}>
              <ApplicationsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/applications/:id"
          element={
            <ProtectedRoute allowedRoles={["recruiter"]}>
              <ApplicationDetailPage />
            </ProtectedRoute>
          }
        />

        {/* Candidate routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute allowedRoles={["candidate"]}>
              <CandidateSubjectsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/candidate/training"
          element={
            <ProtectedRoute allowedRoles={["candidate"]}>
              <AnalyzePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/sessions/:sessionId"
          element={
            <ProtectedRoute allowedRoles={["candidate"]}>
              <InterviewSessionPage />
            </ProtectedRoute>
          }
        />

        {/* Unknown route */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}

export default App