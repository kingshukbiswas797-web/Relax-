"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { isAdminRoute } from "@/components/layout/MobileBottomNav";

export type ToastTone = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const isAdmin = isAdminRoute(pathname);
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const dismissToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = React.useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 5000);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ pushToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className={[
          "pointer-events-none fixed right-[max(1rem,env(safe-area-inset-right))] bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5",
          isAdmin ? "" : "max-md:bottom-[calc(5.75rem+env(safe-area-inset-bottom))]",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {toasts.map((item) => {
          const toneClasses =
            item.tone === "error"
              ? "border-[#A44A3F] bg-[#FAF6F0] text-[#2A2A2A]"
              : item.tone === "success"
              ? "border-[#7B8B6F] bg-[#FAF6F0] text-[#2A2A2A]"
              : "border-[#4A3728]/30 bg-[#FAF6F0] text-[#2A2A2A]";

          const icon =
            item.tone === "error" ? (
              <AlertCircle className="h-5 w-5 shrink-0 text-[#A44A3F]" aria-hidden="true" />
            ) : item.tone === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#7B8B6F]" aria-hidden="true" />
            ) : (
              <Info className="h-5 w-5 shrink-0 text-[#4A3728]" aria-hidden="true" />
            );

          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-lg ${toneClasses}`}
            >
              {icon}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#4A3728]">
                  {item.title}
                </p>
                {item.description ? (
                  <p className="mt-1 text-xs leading-relaxed text-[#2A2A2A]/80">
                    {item.description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Dismiss notification"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#4A3728]/70 hover:bg-[#4A3728]/10 hover:text-[#4A3728]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    return {
      pushToast: () => {},
      dismissToast: () => {},
    };
  }
  return ctx;
}
