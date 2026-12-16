import { useEffect, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import {
  AlertTriangle,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  CircleDot,
  ClipboardList,
  Clock,
  Eye,
  EyeOff,
  Hash,
  Laptop,
  Layers,
  Loader2,
  Mic,
  ScanEye,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Square,
  Target,
  TrendingUp,
  Users,
  Volume2,
} from "lucide-react"
import { api } from "../api/api"
import { correctTechTerms } from "../utils/techTermCorrections"
import Alert from "../components/Alert"
import {
  startHeadPoseTracking,
  stopHeadPoseTracking,
  type HeadPoseSample,
} from "../services/headPoseService"

const QUESTION_TIME_SECONDS = 300
const YOLO_CAPTURE_INTERVAL_MS = 500 // ~2 FPS

// Purely cosmetic mirror of the backend's gaze confirm_seconds (see
// GAZE config in security_alert_service.py) — only escalates the badge
// below from "warning" to "confirmed" styling. Never reads or triggers
// real alerts; the actual scoring stays 100% backend-owned.
const GAZE_AWAY_CONFIRM_MS = 2000

function InterviewSessionPage() {
  const { sessionId } = useParams()

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const recognitionRef = useRef<any>(null)
  const finalTranscriptRef = useRef("")
  const lastSpokenQuestionKeyRef = useRef<string | null>(null)
  const isSpeakingRef = useRef(false)
  const resultRequestedRef = useRef(false)
  const alertCooldownRef = useRef<Record<string, number>>({})
  const yoloBusyRef = useRef(false)
  const yoloIntervalRef = useRef<number | null>(null)
  const yoloMountedRef = useRef(true)
  const gazeBusyRef = useRef(false)
  const gazeAwaySinceRef = useRef<number | null>(null)

  const [questionData, setQuestionData] = useState<any>(null)
  const [answerText, setAnswerText] = useState("")
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const [mediaReady, setMediaReady] = useState(false)
  const [secureModeStarted, setSecureModeStarted] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [speechSupported, setSpeechSupported] = useState(true)
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([])

  const [securityWarnings, setSecurityWarnings] = useState<string[]>([])
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME_SECONDS)
  const [timeExpired, setTimeExpired] = useState(false)

  const [interviewResult, setInterviewResult] = useState<any>(null)
  const [resultLoading, setResultLoading] = useState(false)
  const [resultError, setResultError] = useState("")

  const [gazeAway, setGazeAway] = useState(false)
  const [gazeConfirmed, setGazeConfirmed] = useState(false)

  const [yoloSummary, setYoloSummary] = useState<{
    persons: number
    phones: number
    laptops: number
    books: number
  } | null>(null)

  const getQuestionIndex = (data: any) => {
    return data?.current_question_index ?? data?.question_index ?? 0
  }

  const getQuestionText = (data: any) => {
    return data?.question || data?.question_text || "Question indisponible"
  }

  const getQuestionCategory = (data: any) => {
    return data?.category || data?.question_type || "Non spécifiée"
  }

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`
  }

  const formatDateTime = (value: string | null | undefined) => {
    if (!value) return "Non spécifié"

    return new Date(value).toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
    })
  }

  const sendSecurityAlert = async (
    alertType: string,
    severity: "low" | "medium" | "high",
    message: string,
    extraData: Record<string, unknown> = {}
  ) => {
    if (!sessionId) return

    const now = Date.now()
    const lastSentAt = alertCooldownRef.current[alertType] || 0

    if (now - lastSentAt < 5000) {
      return
    }

    alertCooldownRef.current[alertType] = now

    try {
      await api.post("/security-alerts/", {
        session_id: Number(sessionId),
        alert_type: alertType,
        severity,
        message,
        source: "browser",
        extra_data: extraData,
      })
    } catch (err) {
      console.error("Security alert save failed:", err)
    }
  }

  const addSecurityWarning = (
    warning: string,
    alertType: string = "browser_warning",
    severity: "low" | "medium" | "high" = "low",
    extraData: Record<string, unknown> = {}
  ) => {
    setSecurityWarnings((previous) => [...previous, warning])

    void sendSecurityAlert(alertType, severity, warning, extraData)
  }

  const cleanTextForSpeech = (text: string) => {
    return text
      .replace(/\bRAG\b/g, "R A G")
      .replace(/\bAPI\b/g, "A P I")
      .replace(/\bSQL\b/g, "S Q L")
      .replace(/\bLLM\b/g, "L L M")
      .replace(/\bJSON\b/g, "J S O N")
      .replace(/\bPDF\b/g, "P D F")
      .replace(/\bDOCX\b/g, "Doc X")
      .replace(/\bCV\b/g, "C V")
      .replace(/\bERC\b/g, "E R C")
      .replace(/\bAI\b/g, "A I")
      .replace(/\bIA\b/g, "I A")
      .replace(/\bNLP\b/g, "N L P")
      .replace(/\bML\b/g, "machine learning")
      .replace(/\bDL\b/g, "deep learning")
      .replace(/\bCNN\b/g, "C N N")
      .replace(/\bYOLO\b/g, "You Only Look Once")
      .replace(/\bFastAPI\b/g, "Fast A P I")
      .replace(/\bReact\b/g, "Réact")
      .replace(/\bPostgreSQL\b/g, "Postgre S Q L")
      .replace(/\bGitHub\b/g, "Git Hub")
      .replace(/\bDocker\b/g, "Docker")
      .replace(/\bJWT\b/g, "J W T")
      .replace(/\bHTTP\b/g, "H T T P")
      .replace(/\bHTTPS\b/g, "H T T P S")
      .replace(/\bCRUD\b/g, "C R U D")
      .replace(/\bUI\b/g, "U I")
      .replace(/\bUX\b/g, "U X")
      .replace(/\//g, " ou ")
      .replace(/-/g, " ")
      .replace(/:/g, ".")
      .replace(/;/g, ".")
      .replace(/\s+/g, " ")
      .trim()
  }

  const getBestFrenchVoice = () => {
    const frenchVoices = availableVoices.filter((voice) =>
      voice.lang.toLowerCase().startsWith("fr")
    )

    const preferredVoice =
      frenchVoices.find((voice) =>
        voice.name.toLowerCase().includes("denise")
      ) ||
      frenchVoices.find((voice) =>
        voice.name.toLowerCase().includes("hortense")
      ) ||
      frenchVoices.find((voice) =>
        voice.name.toLowerCase().includes("thomas")
      ) ||
      frenchVoices.find((voice) =>
        voice.name.toLowerCase().includes("google")
      ) ||
      frenchVoices.find((voice) =>
        voice.name.toLowerCase().includes("microsoft")
      ) ||
      frenchVoices[0]

    return preferredVoice || availableVoices[0] || null
  }

  const splitTextForSpeech = (text: string) => {
    return text
      .split(/(?<=[.!?])\s+/)
      .map((sentence) => sentence.trim())
      .filter((sentence) => sentence.length > 0)
  }

  const speakOneSentence = (sentence: string) => {
    return new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(sentence)

      utterance.lang = "fr-FR"
      utterance.rate = 0.72
      utterance.pitch = 0.92
      utterance.volume = 1

      const selectedVoice = getBestFrenchVoice()

      if (selectedVoice) {
        utterance.voice = selectedVoice
      }

      utterance.onend = () => {
        setTimeout(() => resolve(), 450)
      }

      utterance.onerror = () => {
        resolve()
      }

      window.speechSynthesis.speak(utterance)
    })
  }

  const speakTextSlowly = async (text: string) => {
    if (!("speechSynthesis" in window)) {
      setError("La lecture vocale de la question n’est pas supportée.")
      return
    }

    if (isSpeakingRef.current) {
      window.speechSynthesis.cancel()
      isSpeakingRef.current = false
      await new Promise((resolve) => setTimeout(resolve, 300))
    }

    isSpeakingRef.current = true

    const sentences = splitTextForSpeech(text)

    for (const sentence of sentences) {
      if (!isSpeakingRef.current) break
      await speakOneSentence(sentence)
    }

    isSpeakingRef.current = false
  }

  const loadCurrentQuestion = async () => {
    try {
      setLoading(true)
      setError("")
      setSuccess("")

      const response = await api.get(`/sessions/${sessionId}/current-question`)
      setQuestionData(response.data.data)
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Impossible de charger la question actuelle."
      )
    } finally {
      setLoading(false)
    }
  }

  const loadInterviewResult = async () => {
    try {
      setResultLoading(true)
      setResultError("")

      const response = await api.get(`/sessions/${sessionId}/result`)
      setInterviewResult(response.data.data)
    } catch (err: any) {
      setResultError(
        err.response?.data?.detail ||
          "Impossible de charger le résultat final de l’entretien."
      )
    } finally {
      setResultLoading(false)
    }
  }

  const readQuestionAloud = async () => {
    if (!questionData || questionData?.status === "completed") return

    if (!("speechSynthesis" in window)) {
      setError("La lecture vocale de la question n’est pas supportée.")
      return
    }

    const questionText = getQuestionText(questionData)
    const cleanQuestion = cleanTextForSpeech(questionText)
    const questionIndex = getQuestionIndex(questionData)

    const spokenText = `
      Bonjour.
      Voici la question numéro ${questionIndex + 1}.
      Écoutez attentivement.
      ${cleanQuestion}.
      Vous avez cinq minutes pour répondre.
      Prenez quelques secondes pour réfléchir.
      Quand vous êtes prêt, cliquez sur démarrer réponse vocale.
    `

    window.speechSynthesis.cancel()

    await speakTextSlowly(spokenText)
  }

  const startSecureMode = async () => {
    try {
      setError("")

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      })

      mediaStreamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }

      setMediaReady(true)
      setSecureModeStarted(true)

      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen()
        }
      } catch {
        addSecurityWarning(
          "Le mode plein écran n’a pas pu être activé.",
          "fullscreen_failed",
          "low",
          {
            frontend_event: "requestFullscreen",
          }
        )
      }
    } catch {
      setError(
        "Caméra et micro obligatoires pour démarrer l’entretien sécurisé."
      )
      setMediaReady(false)
      setSecureModeStarted(false)
    }
  }

  const stopMediaStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop())
      mediaStreamRef.current = null
    }
  }

  const captureAndAnalyzeFrame = async () => {
    if (yoloBusyRef.current) return
    if (!sessionId) return

    const video = videoRef.current

    if (!video || video.readyState < 2 || video.videoWidth === 0) {
      return
    }

    yoloBusyRef.current = true

    try {
      const canvas = document.createElement("canvas")
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      const context = canvas.getContext("2d")
      if (!context) return

      context.drawImage(video, 0, 0, canvas.width, canvas.height)

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((result) => resolve(result), "image/jpeg", 0.7)
      })

      if (!blob) return

      const formData = new FormData()
      formData.append("frame", blob, "frame.jpg")

      const response = await api.post(
        `/sessions/${sessionId}/analyze-frame`,
        formData
      )

      if (yoloMountedRef.current) {
        setYoloSummary(response.data.summary)
      }
    } catch (err) {
      console.error("YOLO frame analysis failed:", err)
    } finally {
      yoloBusyRef.current = false
    }
  }

  // Head-pose inference itself runs client-side (headPoseService.ts,
  // MediaPipe/WASM) — this just reports the resulting yaw/pitch numbers
  // to the backend, which owns the temporal-confirmation + scoring logic
  // (same split of responsibilities as the YOLO pipeline above, minus
  // the per-frame image upload).
  const reportGazeSample = async (sample: HeadPoseSample) => {
    if (gazeBusyRef.current) return
    if (!sessionId) return

    gazeBusyRef.current = true

    try {
      const response = await api.post(
        `/sessions/${sessionId}/analyze-gaze`,
        sample
      )

      // The backend already tells us, per sample, whether this frame's
      // angle crossed the threshold (alerts.gaze_away) — reused as-is
      // for the badge below, never recomputed client-side. Only the
      // "how long has it been continuous" chrono is local/cosmetic.
      const away = Boolean(response.data?.alerts?.gaze_away)

      setGazeAway(away)

      if (!away) {
        gazeAwaySinceRef.current = null
        setGazeConfirmed(false)
      } else {
        if (gazeAwaySinceRef.current === null) {
          gazeAwaySinceRef.current = Date.now()
        }

        setGazeConfirmed(
          Date.now() - gazeAwaySinceRef.current >= GAZE_AWAY_CONFIRM_MS
        )
      }
    } catch (err) {
      console.error("Gaze signal reporting failed:", err)
    } finally {
      gazeBusyRef.current = false
    }
  }

  const startVoiceAnswer = () => {
    if (!secureModeStarted || !mediaReady) {
      setError("Veuillez activer le mode sécurisé avant de répondre.")
      return
    }

    if (timeExpired) {
      setError("Le temps de réponse est terminé pour cette question.")
      return
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition

    if (!SpeechRecognition) {
      setSpeechSupported(false)
      setError(
        "La reconnaissance vocale n’est pas supportée par ce navigateur. Utilisez Chrome."
      )
      return
    }

    setError("")
    setSuccess("")

    const recognition = new SpeechRecognition()
    recognition.lang = "fr-FR"
    recognition.continuous = true
    recognition.interimResults = true

    recognition.onresult = (event: any) => {
      let interimTranscript = ""
      let finalTranscript = ""

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript

        if (event.results[i].isFinal) {
          finalTranscript += transcript + " "
        } else {
          interimTranscript += transcript
        }
      }

      if (finalTranscript) {
        finalTranscriptRef.current += correctTechTerms(finalTranscript)
      }

      setAnswerText(
        `${finalTranscriptRef.current} ${correctTechTerms(interimTranscript)}`.trim()
      )
    }

    recognition.onerror = () => {
      setError("Erreur pendant l’enregistrement vocal.")
      setIsRecording(false)
    }

    recognition.onend = () => {
      setIsRecording(false)
    }

    recognitionRef.current = recognition
    recognition.start()
    setIsRecording(true)
  }

  const stopVoiceAnswer = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }

    setIsRecording(false)
  }

  const submitAnswer = async () => {
    if (!secureModeStarted || !mediaReady) {
      setError("Veuillez activer le mode sécurisé avant de répondre.")
      return
    }

    if (!answerText.trim()) {
      setError("Aucune réponse vocale détectée pour cette question.")
      return
    }

    try {
      setSubmitting(true)
      setError("")
      setSuccess("")

      if (isRecording) {
        stopVoiceAnswer()
      }

      await api.post(`/sessions/${sessionId}/answer`, {
        answer_text: answerText,
      })

      setAnswerText("")
      finalTranscriptRef.current = ""
      setSuccess("Réponse enregistrée avec succès.")

      await loadCurrentQuestion()
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Impossible d’enregistrer la réponse."
      )
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    if (!("speechSynthesis" in window)) return

    const loadVoices = () => {
      setAvailableVoices(window.speechSynthesis.getVoices())
    }

    loadVoices()
    window.speechSynthesis.onvoiceschanged = loadVoices

    return () => {
      window.speechSynthesis.onvoiceschanged = null
    }
  }, [])

  useEffect(() => {
    resultRequestedRef.current = false
    alertCooldownRef.current = {}
    setInterviewResult(null)
    setResultError("")

    loadCurrentQuestion()

    const handleVisibilityChange = () => {
      if (document.hidden) {
        addSecurityWarning(
          "Changement d’onglet détecté pendant l’entretien.",
          "tab_changed",
          "medium",
          {
            frontend_event: "visibilitychange",
          }
        )
      }
    }

    const handleWindowBlur = () => {
      addSecurityWarning(
        "La fenêtre de l’entretien a perdu le focus.",
        "window_blur",
        "medium",
        {
          frontend_event: "blur",
        }
      )
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    window.addEventListener("blur", handleWindowBlur)

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("blur", handleWindowBlur)

      stopMediaStream()
      stopVoiceAnswer()
      stopHeadPoseTracking()

      isSpeakingRef.current = false

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [sessionId])

  useEffect(() => {
    if (!questionData || questionData?.status === "completed") return

    const questionKey = `${sessionId}-${getQuestionIndex(questionData)}`

    setTimeLeft(QUESTION_TIME_SECONDS)
    setTimeExpired(false)
    setAnswerText("")
    finalTranscriptRef.current = ""
    stopVoiceAnswer()

    if (secureModeStarted && lastSpokenQuestionKeyRef.current !== questionKey) {
      lastSpokenQuestionKeyRef.current = questionKey

      setTimeout(() => {
        readQuestionAloud()
      }, 700)
    }
  }, [questionData, secureModeStarted, availableVoices])

  useEffect(() => {
    if (!secureModeStarted) return
    if (!questionData || questionData?.status === "completed") return
    if (timeExpired) return

    const interval = window.setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          stopVoiceAnswer()
          setTimeExpired(true)
          addSecurityWarning(
            "Temps de réponse terminé pour cette question.",
            "time_expired",
            "low",
            {
              frontend_event: "timer_finished",
              question_index: getQuestionIndex(questionData),
            }
          )
          return 0
        }

        return previous - 1
      })
    }, 1000)

    return () => {
      window.clearInterval(interval)
    }
  }, [secureModeStarted, questionData, timeExpired])

  useEffect(() => {
    yoloMountedRef.current = true

    return () => {
      yoloMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!secureModeStarted || !mediaReady) return
    if (!questionData || questionData?.status === "completed") return

    yoloIntervalRef.current = window.setInterval(() => {
      void captureAndAnalyzeFrame()
    }, YOLO_CAPTURE_INTERVAL_MS)

    return () => {
      if (yoloIntervalRef.current) {
        window.clearInterval(yoloIntervalRef.current)
        yoloIntervalRef.current = null
      }
    }
  }, [secureModeStarted, mediaReady, questionData?.status, sessionId])

  useEffect(() => {
    if (!secureModeStarted || !mediaReady) return
    if (!questionData || questionData?.status === "completed") return

    const video = videoRef.current
    if (!video) return

    startHeadPoseTracking(video, (sample) => {
      void reportGazeSample(sample)
    })

    return () => {
      stopHeadPoseTracking()

      gazeAwaySinceRef.current = null
      setGazeAway(false)
      setGazeConfirmed(false)
    }
  }, [secureModeStarted, mediaReady, questionData?.status, sessionId])

  useEffect(() => {
    if (questionData?.status !== "completed") return
    if (resultRequestedRef.current) return

    resultRequestedRef.current = true

    stopVoiceAnswer()
    stopMediaStream()
    stopHeadPoseTracking()

    isSpeakingRef.current = false

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel()
    }

    loadInterviewResult()
  }, [questionData?.status, sessionId])

  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center px-6 py-10">
        <div className="animate-fade-in-up flex flex-col items-center gap-4 rounded-3xl border border-slate-200 bg-white px-10 py-12 text-center shadow-xl shadow-slate-200/60">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30">
            <Loader2 size={26} className="animate-spin" />
          </div>
          <p className="font-display text-lg font-bold text-slate-900">
            Préparation de l’entretien
          </p>
          <p className="text-sm text-slate-500">
            Chargement de la question en cours...
          </p>
        </div>
      </main>
    )
  }

  if (error && !questionData) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">
          <Alert type="error" title="Impossible de charger l’entretien">
            {error}
          </Alert>
        </div>
      </main>
    )
  }

  if (questionData?.status === "completed") {
    const resultData = interviewResult
    const evaluation = resultData?.evaluation
    const answers = resultData?.answers || []

    return (
      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="animate-fade-in-up relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-700">
                <ShieldCheck size={14} />
                Entretien terminé
              </div>

              <h1 className="font-display mt-3 text-3xl font-bold text-slate-900">
                Résultat final de votre entretien
              </h1>

              <p className="mt-3 text-slate-600">
                Toutes les questions de cette session ont été traitées.
              </p>
            </div>

            <Link
              to={resultData?.mode === "training" ? "/candidate/training" : "/"}
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition-all hover:shadow-lg hover:shadow-blue-600/30 active:scale-[0.98]"
            >
              {resultData?.mode === "training"
                ? "Retour à l’entraînement"
                : "Retour aux sujets"}
            </Link>
          </div>

          {resultLoading && (
            <div className="relative mt-8 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm font-semibold text-slate-700">
              <Loader2 size={18} className="animate-spin text-blue-600" />
              Chargement du résultat final...
            </div>
          )}

          {resultError && (
            <div className="relative mt-8">
              <Alert type="error">{resultError}</Alert>
            </div>
          )}

          {resultData && !resultData.result_available && (
            <div className="relative mt-8">
              <Alert type="warning">
                {resultData.message || "Le résultat final n’est pas encore disponible."}
              </Alert>
            </div>
          )}

          {resultData && resultData.result_available && (
            <div className="mt-8 space-y-6">
              <div className="grid gap-4 md:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <Layers size={17} />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-500">
                    Mode
                  </p>
                  <p className="font-display mt-1 text-xl font-bold capitalize text-slate-900">
                    {resultData.mode}
                  </p>
                </div>

                <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5 shadow-sm">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-600/30">
                    <Target size={17} />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-blue-600">
                    Score matching
                  </p>
                  <p className="font-display mt-1 text-3xl font-bold text-blue-700">
                    {resultData.matching?.score ?? 0}%
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 shadow-sm">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm shadow-emerald-600/30">
                    <Award size={17} />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-emerald-600">
                    Note finale
                  </p>
                  <p className="font-display mt-1 text-3xl font-bold text-emerald-700">
                    {evaluation?.final_score ?? "N/A"}
                    {evaluation?.final_score !== null &&
                      evaluation?.final_score !== undefined &&
                      "/100"}
                  </p>
                </div>

                <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-5 shadow-sm">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-600 text-white shadow-sm shadow-purple-600/30">
                    <TrendingUp size={17} />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-purple-600">
                    Niveau
                  </p>
                  <p className="font-display mt-1 text-xl font-bold text-purple-700">
                    {evaluation?.level || "Non spécifié"}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-semibold text-slate-500">
                  Session #{resultData.session_id} · Application #
                  {resultData.application_id}
                </p>

                <p className="mt-2 text-sm text-slate-600">
                  Commencé le : {formatDateTime(resultData.started_at)}
                </p>

                <p className="mt-1 text-sm text-slate-600">
                  Terminé le : {formatDateTime(resultData.finished_at)}
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-800">
                    <CheckCircle2 size={19} />
                    Points forts
                  </h2>

                  <ul className="mt-4 space-y-3 text-sm leading-6 text-emerald-700">
                    {evaluation?.strengths?.length > 0 ? (
                      evaluation.strengths.map((item: string, index: number) => (
                        <li
                          key={index}
                          className="rounded-xl border border-emerald-100 bg-white/70 p-3"
                        >
                          {item}
                        </li>
                      ))
                    ) : (
                      <li>Non spécifié</li>
                    )}
                  </ul>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-amber-800">
                    <AlertTriangle size={19} />
                    Points à améliorer
                  </h2>

                  <ul className="mt-4 space-y-3 text-sm leading-6 text-amber-700">
                    {evaluation?.weaknesses?.length > 0 ? (
                      evaluation.weaknesses.map((item: string, index: number) => (
                        <li
                          key={index}
                          className="rounded-xl border border-amber-100 bg-white/70 p-3"
                        >
                          {item}
                        </li>
                      ))
                    ) : (
                      <li>Non spécifié</li>
                    )}
                  </ul>
                </div>
              </div>

              <div className="rounded-2xl border border-blue-200 bg-blue-50 p-6">
                <h2 className="flex items-center gap-2 text-lg font-bold text-blue-800">
                  <Sparkles size={19} />
                  Feedback final
                </h2>

                <p className="mt-4 leading-7 text-slate-700">
                  {evaluation?.feedback || "Aucun feedback disponible."}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <ClipboardList size={19} className="text-blue-600" />
                  Recommandation
                </h2>

                <p className="mt-4 leading-7 text-slate-700">
                  {evaluation?.recommendation || "Aucune recommandation disponible."}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <BookOpen size={19} className="text-blue-600" />
                  Vos réponses
                </h2>

                <div className="mt-5 space-y-4">
                  {answers.length > 0 ? (
                    answers.map((answer: any, index: number) => (
                      <div
                        key={answer.id || index}
                        className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                      >
                        <p className="text-sm font-bold text-blue-600">
                          Question {answer.question_index + 1}
                        </p>

                        <p className="mt-2 font-semibold leading-7 text-slate-900">
                          {answer.question_text}
                        </p>

                        <p className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm leading-7 text-slate-700">
                          {answer.answer_text}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-600">
                      Aucune réponse sauvegardée.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    )
  }

  const questionIndex = getQuestionIndex(questionData)
  const totalQuestions = questionData?.total_questions ?? "?"
  const questionText = getQuestionText(questionData)
  const category = getQuestionCategory(questionData)

  return (
    <main className="mx-auto max-w-7xl px-6 py-8">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white shadow-md shadow-blue-900/30 sm:flex">
            <ShieldCheck size={22} />
          </div>

          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900">
              Entretien sécurisé en ligne
            </h1>

            <p className="mt-1.5 text-slate-600">
              L’IA pose chaque question à haute voix. Vous avez 5 minutes pour
              répondre oralement.
            </p>
          </div>
        </div>

        <div
          className={`flex items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold transition-colors ${
            timeLeft <= 30
              ? "animate-pulse bg-red-100 text-red-700"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          <Clock size={16} />
          Temps restant : {formatTime(timeLeft)}
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {securityWarnings.length > 0 && (
        <Alert type="warning" title={`Avertissements sécurité : ${securityWarnings.length}`}>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
            {securityWarnings.slice(-3).map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-display flex items-center gap-2 text-xl font-bold text-slate-900">
            <ScanEye size={20} className="text-blue-600" />
            Surveillance entretien
          </h2>

          <div className="relative mt-5 overflow-hidden rounded-2xl bg-slate-950 ring-1 ring-slate-900/10">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-72 w-full object-cover"
            />

            {secureModeStarted && (
              <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                <CircleDot size={13} className="animate-pulse text-red-500" />
                EN DIRECT
              </div>
            )}

            {secureModeStarted && (
              <div
                role="status"
                aria-label={
                  gazeAway
                    ? "Statut du regard : détourné"
                    : "Statut du regard : centré"
                }
                title={gazeAway ? "Restez face à la caméra" : undefined}
                className={`absolute right-3 top-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-white backdrop-blur transition-colors ${
                  !gazeAway
                    ? "bg-emerald-600/80"
                    : gazeConfirmed
                      ? "animate-pulse bg-red-600/90"
                      : "animate-pulse bg-amber-500/85"
                }`}
              >
                {gazeAway ? <EyeOff size={13} /> : <Eye size={13} />}
                {gazeAway ? "Regard détourné" : "Regard centré"}
              </div>
            )}
          </div>

          <div className="mt-5 grid gap-3">
            <div
              className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-bold ${
                mediaReady
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              <Mic size={16} />
              Caméra / Micro : {mediaReady ? "actifs" : "non activés"}
            </div>

            <div
              className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-bold ${
                secureModeStarted
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-orange-50 text-orange-700"
              }`}
            >
              <ShieldCheck size={16} />
              Mode sécurisé : {secureModeStarted ? "activé" : "non activé"}
            </div>
          </div>

          {secureModeStarted && yoloSummary && (
            <div className="mt-5">
              <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ScanEye size={15} className="text-blue-600" />
                Analyse vidéo (IA)
              </p>

              <div className="mt-2.5 grid gap-1.5">
                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5 text-sm">
                  <span className="flex items-center gap-2 font-semibold text-slate-600">
                    <Smartphone size={15} />
                    Téléphone
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      yoloSummary.phones > 0
                        ? "bg-red-100 text-red-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {yoloSummary.phones > 0 ? "Détecté" : "Non détecté"}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5 text-sm">
                  <span className="flex items-center gap-2 font-semibold text-slate-600">
                    <Users size={15} />
                    Personnes
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                    {yoloSummary.persons}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5 text-sm">
                  <span className="flex items-center gap-2 font-semibold text-slate-600">
                    <Laptop size={15} />
                    Laptop
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      yoloSummary.laptops > 0
                        ? "bg-orange-100 text-orange-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {yoloSummary.laptops > 0 ? "Détecté" : "Non détecté"}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5 text-sm">
                  <span className="flex items-center gap-2 font-semibold text-slate-600">
                    <BookOpen size={15} />
                    Livre
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      yoloSummary.books > 0
                        ? "bg-orange-100 text-orange-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {yoloSummary.books > 0 ? "Détecté" : "Non détecté"}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
                  <span className="font-semibold text-slate-500">
                    Détections totales
                  </span>
                  <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                    {yoloSummary.persons +
                      yoloSummary.phones +
                      yoloSummary.laptops +
                      yoloSummary.books}
                  </span>
                </div>
              </div>
            </div>
          )}

          {!secureModeStarted && (
            <button
              onClick={startSecureMode}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 px-5 py-4 font-bold text-white shadow-md shadow-slate-900/25 transition-all hover:shadow-lg hover:shadow-slate-900/30 active:scale-[0.98]"
            >
              <Camera size={17} />
              Activer caméra, micro et mode sécurisé
            </button>
          )}

          {secureModeStarted && (
            <button
              onClick={readQuestionAloud}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-4 font-bold text-white shadow-md shadow-blue-600/25 transition-all hover:shadow-lg hover:shadow-blue-600/30 active:scale-[0.98]"
            >
              <Volume2 size={17} />
              Relire la question plus lentement
            </button>
          )}

          {timeExpired && (
            <div className="mt-5">
              <Alert type="error">
                Temps terminé. Vous pouvez envoyer la réponse déjà transcrite.
              </Alert>
            </div>
          )}

          {secureModeStarted && (
            <p className="mt-5 rounded-xl bg-blue-50 p-4 text-sm font-semibold text-blue-700">
              Restez sur cette page jusqu’à la fin de l’entretien. Tout
              changement d’onglet est considéré comme un avertissement sécurité.
            </p>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-blue-700">
                <Layers size={13} />
                Question {questionIndex + 1} / {totalQuestions}
              </div>

              <p className="mt-2.5 text-sm text-slate-500">
                Catégorie : <span className="font-semibold text-slate-700">{category}</span>
              </p>
            </div>

            <div className="flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
              <Hash size={14} />
              Session {questionData?.session_id || sessionId}
            </div>
          </div>

          <div className="relative rounded-2xl border border-slate-200 bg-slate-50 py-6 pl-6 pr-6">
            <div className="absolute inset-y-0 left-0 w-1.5 rounded-l-2xl bg-gradient-to-b from-blue-600 to-indigo-600" />
            <h2 className="text-xl font-bold leading-8 text-slate-900">
              {questionText}
            </h2>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-sm font-semibold text-slate-700">
                Réponse vocale transcrite
              </label>

              {isRecording && (
                <span className="flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600">
                  <CircleDot size={12} className="animate-pulse" />
                  Enregistrement...
                </span>
              )}
            </div>

            <textarea
              value={answerText}
              readOnly
              rows={8}
              placeholder="La transcription de votre réponse vocale apparaîtra ici..."
              className={`w-full cursor-not-allowed rounded-2xl border bg-slate-50 p-4 text-sm text-slate-800 outline-none transition-colors ${
                isRecording ? "border-red-300 ring-2 ring-red-100" : "border-slate-300"
              }`}
            />

            <p className="mt-2 text-xs font-semibold text-slate-500">
              La saisie manuelle est désactivée. La réponse doit venir de la
              voix du candidat.
            </p>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {!isRecording ? (
              <button
                onClick={startVoiceAnswer}
                disabled={!secureModeStarted || !mediaReady || timeExpired}
                className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-5 py-4 font-bold text-white shadow-md shadow-emerald-600/25 transition-all hover:shadow-lg hover:shadow-emerald-600/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:from-slate-400 disabled:to-slate-400 disabled:shadow-none disabled:active:scale-100"
              >
                <Mic size={18} />
                Démarrer réponse vocale
              </button>
            ) : (
              <button
                onClick={stopVoiceAnswer}
                className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-red-600 to-red-500 px-5 py-4 font-bold text-white shadow-md shadow-red-600/25 transition-all hover:shadow-lg hover:shadow-red-600/30 active:scale-[0.98]"
              >
                <Square size={16} className="fill-current" />
                Arrêter l’enregistrement
              </button>
            )}

            <button
              onClick={submitAnswer}
              disabled={submitting || !secureModeStarted || !mediaReady}
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-4 font-bold text-white shadow-md shadow-blue-600/25 transition-all hover:shadow-lg hover:shadow-blue-600/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:from-slate-400 disabled:to-slate-400 disabled:shadow-none disabled:active:scale-100"
            >
              {submitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
              {submitting
                ? "Enregistrement..."
                : "Envoyer et passer à la question suivante"}
            </button>
          </div>

          {!speechSupported && (
            <div className="mt-4">
              <Alert type="warning">
                La reconnaissance vocale n’est pas disponible sur ce navigateur.
                Utilisez Chrome pour l’entretien vocal.
              </Alert>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default InterviewSessionPage