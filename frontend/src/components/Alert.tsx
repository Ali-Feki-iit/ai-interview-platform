import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react"

type AlertProps = {
  type: "error" | "success" | "warning"
  title?: string
  children: React.ReactNode
}

const STYLES = {
  error: {
    wrap: "border-red-200 bg-red-50 text-red-700",
    icon: AlertCircle,
  },
  success: {
    wrap: "border-green-200 bg-green-50 text-green-700",
    icon: CheckCircle2,
  },
  warning: {
    wrap: "border-amber-200 bg-amber-50 text-amber-700",
    icon: AlertTriangle,
  },
}

function Alert({ type, title, children }: AlertProps) {
  const { wrap, icon: Icon } = STYLES[type]

  return (
    <div
      className={`animate-fade-in-up mb-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${wrap}`}
    >
      <Icon size={17} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-bold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  )
}

export default Alert
