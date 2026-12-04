import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useTaskStore } from '../../store/useTaskStore';

const tones = {
  info: { icon: Info, color: '#8b7bff' },
  error: { icon: AlertCircle, color: '#ff5f7e' },
  success: { icon: CheckCircle2, color: '#4ade9b' },
};

// Each toast owns its own timer, so a new toast never resets the others.
const Toast = ({ toast, onDismiss }) => {
  const tone = tones[toast.tone] || tones.info;
  const Icon = tone.icon;

  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), toast.tone === 'error' ? 6000 : 3200);
    return () => window.clearTimeout(timer);
  }, [onDismiss, toast.id, toast.tone]);

  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      className="glass-strong pointer-events-auto relative animate-floatIn overflow-hidden rounded-2xl py-3 pl-4 pr-10 shadow-lift"
    >
      <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: tone.color }} />
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: tone.color }} />
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-medium text-white">{toast.title}</p>
          {toast.description ? <p className="break-words text-xs text-mist-400">{toast.description}</p> : null}
        </div>
      </div>
      <button
        className="absolute right-2 top-2 rounded-lg p-1 text-mist-500 transition hover:bg-white/10 hover:text-white"
        onClick={() => onDismiss(toast.id)}
        type="button"
        aria-label="Dismiss notification"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

export const ToastStack = () => {
  const toasts = useTaskStore((state) => state.toasts);
  const dismissToast = useTaskStore((state) => state.dismissToast);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5" aria-live="polite">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </div>
  );
};
