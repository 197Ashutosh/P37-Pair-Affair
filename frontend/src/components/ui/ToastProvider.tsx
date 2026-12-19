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

const TONE_STYLES: Record<NotificationItem['tone'], { bg: string; badge: string; icon: React.ReactNode }> = {
  match: { bg: 'bg-[#E6FAF9]', badge: 'bg-[#2EC4C6]', icon: <Sparkles className="w-4 h-4 text-[#2D241E]" /> },
  clue: { bg: 'bg-[#FFF3D4]', badge: 'bg-[#FFD166]', icon: <Bell className="w-4 h-4 text-[#2D241E]" /> },
  alert: { bg: 'bg-[#FFF0F1]', badge: 'bg-[#F04E5E]', icon: <AlertTriangle className="w-4 h-4 text-white" /> },
  heal: { bg: 'bg-[#FFF6D6]', badge: 'bg-[#FF9A3C]', icon: <Zap className="w-4 h-4 text-[#2D241E]" /> },
  info: { bg: 'bg-[#E8FAF2]', badge: 'bg-[#52C44D]', icon: <CheckCircle2 className="w-4 h-4 text-white" /> },
  error: { bg: 'bg-[#FFE8EC]', badge: 'bg-[#F04E5E]', icon: <AlertTriangle className="w-4 h-4 text-white" /> },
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
      const durationMs = options?.durationMs ?? 6000;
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
      <div aria-live="polite" className="fixed top-[68px] left-1/2 -translate-x-1/2 z-[65] w-[92%] max-w-md flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {items.map((item) => {
            const style = TONE_STYLES[item.tone];
            return (
              <motion.div
                key={item.id}
                initial={{ y: -22, opacity: 0, scale: 0.94 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -16, opacity: 0, scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                className={`pointer-events-auto rounded-2xl border-[2.5px] border-[#4A2C18] shadow-toy px-3 py-2 flex items-start gap-2.5 text-[#2D241E] ${style.bg}`}
              >
                <span className={`w-7 h-7 rounded-xl border-2 border-[#4A2C18] flex items-center justify-center shrink-0 mt-0.5 ${style.badge}`}>
                  {style.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold text-xs leading-snug">{item.message}</p>
                  {item.subtext && <p className="text-[11px] font-semibold text-[#6E5542] leading-tight mt-0.5">{item.subtext}</p>}
                </div>
                <button type="button" onClick={() => dismiss(item.id)} className="p-0.5 text-[#7A4B2A]" aria-label="Dismiss">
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
