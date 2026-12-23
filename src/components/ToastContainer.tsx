import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 lg:bottom-5 right-4 left-4 sm:left-auto z-[70] flex flex-col gap-2 sm:w-[360px] pointer-events-none no-print"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styleMap = {
          success: {
            border: 'border-emerald-200 bg-white',
            icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />,
          },
          warning: {
            border: 'border-amber-200 bg-white',
            icon: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />,
          },
          error: {
            border: 'border-red-200 bg-white',
            icon: <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />,
          },
          info: {
            border: 'border-blue-200 bg-white',
            icon: <Info className="w-4 h-4 accent-text shrink-0 mt-0.5" />,
          },
        }[toast.variant];

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-toast-in flex items-start gap-2.5 rounded-xl border ${styleMap.border} shadow-lg shadow-slate-900/10 p-3.5`}
          >
            {styleMap.icon}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
              aria-label="Cerrar aviso"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
