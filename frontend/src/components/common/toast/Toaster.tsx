import React from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';
import { useToast, type ToastVariant } from './ToastContext';

const variantStyles: Record<
  ToastVariant,
  { icon: React.ReactNode; ring: string; bar: string }
> = {
  success: {
    icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
    ring: 'border-emerald-200',
    bar: 'bg-emerald-500',
  },
  error: {
    icon: <XCircle className="h-5 w-5 text-red-500" />,
    ring: 'border-red-200',
    bar: 'bg-red-500',
  },
  info: {
    icon: <Info className="h-5 w-5 text-blue-500" />,
    ring: 'border-blue-200',
    bar: 'bg-blue-500',
  },
};

export const Toaster: React.FC = () => {
  const { toasts, dismiss } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2.5 w-80 max-w-[calc(100vw-2rem)]">
      {toasts.map((toast) => {
        const style = variantStyles[toast.variant];
        return (
          <div
            key={toast.id}
            role="alert"
            className={`relative flex items-start gap-3 overflow-hidden rounded-md border ${style.ring} bg-white px-4 py-3 pr-9 shadow-lg shadow-slate-900/5 animate-[slideIn_0.2s_ease-out]`}
          >
            <span className={`absolute left-0 top-0 h-full w-1 ${style.bar}`} />
            <span className="mt-0.5 shrink-0">{style.icon}</span>
            <p className="text-sm font-medium text-slate-700 leading-snug">
              {toast.message}
            </p>
            <button
              onClick={() => dismiss(toast.id)}
              className="absolute top-2.5 right-2.5 text-slate-300 hover:text-slate-500 transition-colors cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
