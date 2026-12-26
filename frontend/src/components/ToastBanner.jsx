import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';

export function ToastBanner({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const isError = toast.type === 'error';
        const isInfo = toast.type === 'info';
        const Icon = isError ? AlertCircle : isInfo ? Info : CheckCircle2;
        const style = isError
          ? 'border-red-200 bg-red-50 text-red-900'
          : isInfo
            ? 'border-[#7A68A6]/25 bg-[#E8E3F5] text-[#3E3163]'
            : 'border-[#A3B18A]/40 bg-white text-[#1F2A24]';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-4 py-3 shadow-lg ${style}`}
          >
            <div className="flex items-center gap-2.5 text-sm font-medium">
              <Icon className="h-4 w-4 shrink-0 text-[#344E41]" />
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-lg p-1 opacity-60 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
