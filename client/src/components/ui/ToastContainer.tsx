import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const VARIANT_ICON = {
  success: <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-300 shrink-0" />,
  info: <Info className="h-4 w-4 text-brand shrink-0" />,
  warning: <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0" />,
  error: <XCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />,
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="bg-surface border border-line rounded-xl shadow-lg px-4 py-3.5 flex items-start gap-3 transition-all"
        >
          <div className="mt-0.5">{VARIANT_ICON[toast.variant || 'success']}</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-ink leading-snug">{toast.title}</p>
            {toast.description && (
              <p className="text-xs text-muted mt-0.5 leading-relaxed">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-faint hover:text-ink p-0.5 shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
