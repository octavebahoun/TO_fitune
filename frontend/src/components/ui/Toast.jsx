import { useAppStore } from '../../store'
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react'
import './Toast.css'

const icons = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
}

export default function ToastContainer() {
  const { toasts, removeToast } = useAppStore()

  return (
    <div className="toast-container">
      {toasts.map(t => {
        const Icon = icons[t.type] || Info
        return (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <Icon size={13} strokeWidth={1.5} />
            <span>{t.msg}</span>
            <button onClick={() => removeToast(t.id)}>
              <X size={12} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
