import { useEffect } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { removeToast } from '@/store/uiSlice';

export function Toaster() {
  const toasts = useAppSelector((state) => state.ui.toasts);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((toast) =>
      setTimeout(() => dispatch(removeToast(toast.id)), 4500)
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, dispatch]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-start gap-3 rounded-xl border p-4 shadow-lg backdrop-blur-sm ${
            toast.variant === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : toast.variant === 'error'
                ? 'border-red-200 bg-red-50 text-red-950'
                : 'border-blue-200 bg-blue-50 text-blue-950'
          }`}
        >
          {toast.variant === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          ) : toast.variant === 'error' ? (
            <XCircle className="h-5 w-5 shrink-0 text-red-600" />
          ) : (
            <Info className="h-5 w-5 shrink-0 text-blue-600" />
          )}
          <div className="flex-1 text-sm">
            <p className="font-semibold">{toast.title}</p>
            {toast.description && <p className="mt-0.5 text-xs opacity-85">{toast.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dispatch(removeToast(toast.id))}
            className="opacity-60 hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
