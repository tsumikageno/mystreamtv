import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

type ToastVariant = 'success' | 'info' | 'warning' | 'error';

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastApi {
  success: (message: string) => void;
  info: (message: string) => void;
  warning: (message: string) => void;
  error: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const variantStyles: Record<ToastVariant, { icon: typeof CheckCircle2; classes: string }> = {
  success: { icon: CheckCircle2, classes: 'border-emerald-500/30 text-emerald-300' },
  info: { icon: Info, classes: 'border-[#06B6D4]/35 text-[#67E8F9]' },
  warning: { icon: AlertCircle, classes: 'border-amber-500/35 text-amber-300' },
  error: { icon: XCircle, classes: 'border-red-500/35 text-red-300' },
};

const ToastCard: React.FC<{ toast: ToastItem; onDismiss: (id: number) => void }> = ({
  toast,
  onDismiss,
}) => {
  const style = variantStyles[toast.variant];
  const Icon = style.icon;

  useEffect(() => {
    const timeout = window.setTimeout(() => onDismiss(toast.id), toast.variant === 'error' ? 6000 : 3200);
    return () => window.clearTimeout(timeout);
  }, [onDismiss, toast.id, toast.variant]);

  return (
    <div
      role={toast.variant === 'error' ? 'alert' : 'status'}
      aria-live={toast.variant === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
      className={`pointer-events-auto flex w-full items-start gap-3 rounded-xl border bg-[#111111]/95 px-4 py-3 text-sm text-[#FFFFFF] shadow-2xl shadow-black/40 backdrop-blur-md ${style.classes} motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 leading-relaxed">{toast.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#A1A1AA] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback((variant: ToastVariant, message: string) => {
    const trimmed = message.trim();
    if (!trimmed) return;
    const id = ++nextId.current;
    setToasts((current) => [...current, { id, message: trimmed, variant }].slice(-4));
  }, []);

  const api = useRef<ToastApi>({
    success: (message) => addToast('success', message),
    info: (message) => addToast('info', message),
    warning: (message) => addToast('warning', message),
    error: (message) => addToast('error', message),
  });
  api.current = {
    success: (message) => addToast('success', message),
    info: (message) => addToast('info', message),
    warning: (message) => addToast('warning', message),
    error: (message) => addToast('error', message),
  };

  return (
    <ToastContext.Provider value={api.current}>
      {children}
      <div
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] mx-auto flex w-full max-w-md flex-col gap-2 px-4 sm:bottom-6 sm:right-6 sm:left-auto"
      >
        {toasts.map((item) => (
          <ToastCard key={item.id} toast={item} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastApi => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
};
