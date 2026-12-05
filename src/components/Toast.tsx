import { CheckCircle2, Info, AlertCircle } from 'lucide-react';

export interface ToastState {
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface ToastProps {
  toast: ToastState | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'error'
        ? AlertCircle
        : Info;

  const iconColor =
    toast.tone === 'success'
      ? 'text-[#7CC4A6]'
      : toast.tone === 'error'
        ? 'text-[#F29C8E]'
        : 'text-[#E3BE86]';

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 w-full max-w-md pointer-events-none flex justify-center"
    >
      <div className="bg-[#232B27] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-sm leading-snug pointer-events-auto">
        <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
