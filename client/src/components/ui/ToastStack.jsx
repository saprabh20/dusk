import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../../utils/classNames';
import { useTaskStore } from '../../store/useTaskStore';

const toneStyles = {
  info: {
    icon: Info,
    panel: 'border-slate-200 bg-white text-slate-700',
  },
  error: {
    icon: AlertCircle,
    panel: 'border-rose-100 bg-rose-50 text-rose-700',
  },
  success: {
    icon: CheckCircle2,
    panel: 'border-emerald-100 bg-emerald-50 text-emerald-700',
  },
};

export const ToastStack = () => {
  const toasts = useTaskStore((state) => state.toasts);
  const dismissToast = useTaskStore((state) => state.dismissToast);

  useEffect(() => {
    const timers = toasts.map((toast) =>
      window.setTimeout(() => {
        dismissToast(toast.id);
      }, 3200),
    );

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [dismissToast, toasts]);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[70] flex w-full max-w-sm flex-col gap-3">
      {toasts.map((toast) => {
        const style = toneStyles[toast.tone] || toneStyles.info;
        const Icon = style.icon;
        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto animate-floatIn rounded-2xl border px-4 py-3 shadow-soft',
              style.panel,
            )}
          >
            <div className="flex items-start gap-3">
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">{toast.title}</p>
                {toast.description ? <p className="text-xs opacity-80">{toast.description}</p> : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

