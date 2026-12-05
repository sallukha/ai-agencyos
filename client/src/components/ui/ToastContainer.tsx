import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const VARIANT_ICON = {
  success: <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" />,
  info: <Info className="h-4 w-4 text-[#635BFF] shrink-0" />,
  warning: <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0" />,
  error: <XCircle className="h-4 w-4 text-[#DC2626] shrink-0" />,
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
          className="bg-white border border-[#E5E7EB] rounded-xl shadow-lg px-4 py-3.5 flex items-start gap-3 transition-all"
        >
          <div className="mt-0.5">{VARIANT_ICON[toast.variant || 'success']}</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#111827] leading-snug">{toast.title}</p>
            {toast.description && (
              <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-[#94A3B8] hover:text-[#111827] p-0.5 shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
