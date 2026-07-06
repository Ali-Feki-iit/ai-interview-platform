import { BrowserRouter, Route, Routes } from "react-router-dom"
import Navbar from "./components/Navbar"
import AnalyzePage from "./pages/AnalyzePage"
import ApplicationsPage from "./pages/ApplicationsPage"
import ApplicationDetailPage from "./pages/ApplicationDetailPage"
import InterviewSessionPage from "./pages/InterviewSessionPage"

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100">
        <Navbar />

        <Routes>
          <Route path="/" element={<AnalyzePage />} />
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/applications/:id" element={<ApplicationDetailPage />} />
          <Route path="/sessions/:sessionId" element={<InterviewSessionPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App