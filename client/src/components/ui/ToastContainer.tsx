import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { toastBus, type ToastItem } from '../../lib/toastBus';

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    return toastBus.subscribe((item) => {
      setToasts((prev) => [...prev.slice(-3), item]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 4200);
    });
  }, []);

  if (toasts.length === 0) return null;

  const icons = {
    success: <CheckCircle2 className="h-4 w-4 text-success" />,
    error: <AlertCircle className="h-4 w-4 text-danger" />,
    info: <Info className="h-4 w-4 text-accent" />,
    warning: <AlertTriangle className="h-4 w-4 text-warning" />,
  };

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-enter flex items-start gap-3 rounded-2xl border border-border bg-white p-3.5 shadow-elevated"
        >
          <div className="mt-0.5 shrink-0">{icons[t.type]}</div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-charcoal">{t.title}</p>
            {t.description && <p className="mt-0.5 text-xs text-muted">{t.description}</p>}
          </div>
          <button
            onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
            className="rounded-md p-1 text-muted hover:bg-sand hover:text-charcoal"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
