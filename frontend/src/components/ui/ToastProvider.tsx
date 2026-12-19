import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Bell, CheckCircle2, Sparkles, X, Zap } from 'lucide-react';
import type { NotificationItem } from '../../types/ui';

interface ToastContextValue {
  notify: (
    message: string,
    options?: {
      subtext?: string;
      tone?: NotificationItem['tone'];
      persistent?: boolean;
      durationMs?: number;
    }
  ) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_STYLES: Record<NotificationItem['tone'], { bg: string; border: string; icon: React.ReactNode }> = {
  match: {
    bg: 'bg-[#1D2B38]/95 text-[#FFF8EB]',
    border: 'border-[#4CC9D6]',
    icon: <Sparkles className="w-4 h-4 text-[#4CC9D6]" />,
  },
  clue: {
    bg: 'bg-[#29201C]/95 text-[#FFF8EB]',
    border: 'border-[#F4A261]',
    icon: <Bell className="w-4 h-4 text-[#F4A261]" />,
  },
  alert: {
    bg: 'bg-[#361520]/95 text-[#FFF1F2]',
    border: 'border-[#E63956]',
    icon: <AlertTriangle className="w-4 h-4 text-[#E63956]" />,
  },
  heal: {
    bg: 'bg-[#2E2414]/95 text-[#FFFBEB]',
    border: 'border-[#E9C46A]',
    icon: <Zap className="w-4 h-4 text-[#E9C46A]" />,
  },
  info: {
    bg: 'bg-[#1B2230]/95 text-[#F1F5F9]',
    border: 'border-[#94A3B8]/50',
    icon: <CheckCircle2 className="w-4 h-4 text-[#34D399]" />,
  },
  error: {
    bg: 'bg-[#3B131D]/98 text-[#FFE4E6]',
    border: 'border-[#FB7185]',
    icon: <AlertTriangle className="w-4 h-4 text-[#FB7185]" />,
  },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<NotificationItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (
      message: string,
      options?: {
        subtext?: string;
        tone?: NotificationItem['tone'];
        persistent?: boolean;
        durationMs?: number;
      }
    ) => {
      const tone = options?.tone || 'match';
      const persistent = options?.persistent ?? tone === 'error';
      const durationMs = options?.durationMs ?? 6500;
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      setItems((prev) => [{ id, message, subtext: options?.subtext, tone, persistent, createdAt: Date.now() }, ...prev].slice(0, 2));

      if (!persistent) {
        window.setTimeout(() => {
          setItems((prev) => prev.filter((item) => item.id !== id));
        }, durationMs);
      }
    },
    []
  );

  return (
    <ToastContext.Provider value={{ notify, dismiss }}>
      {children}
      <div
        aria-live="polite"
        className="fixed top-[72px] left-1/2 -translate-x-1/2 z-[65] w-[92%] max-w-md flex flex-col gap-2 pointer-events-none"
      >
        <AnimatePresence>
          {items.map((item) => {
            const style = TONE_STYLES[item.tone];
            return (
              <motion.div
                key={item.id}
                initial={{ y: -22, opacity: 0, scale: 0.96 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -16, opacity: 0, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                className={`pointer-events-auto rounded-2xl border-l-4 border px-3.5 py-2.5 shadow-2xl backdrop-blur-md flex items-start gap-2.5 ${style.bg} ${style.border}`}
              >
                <span className="mt-0.5 shrink-0">{style.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-display font-bold leading-snug">{item.message}</p>
                  {item.subtext && (
                    <p className="text-[11px] font-mono opacity-80 mt-0.5 leading-tight">{item.subtext}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  className="p-0.5 opacity-70 hover:opacity-100 shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
