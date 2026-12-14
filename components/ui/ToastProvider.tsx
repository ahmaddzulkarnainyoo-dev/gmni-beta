"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

type Toast = {
  id: number;
  pesan: string;
  jenis: "sukses" | "error";
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
};
type ToastContextValue = {
  tampilkan: (
    pesan: string,
    jenis?: Toast["jenis"],
    aksi?: Pick<Toast, "actionLabel" | "actionHref" | "onAction">
  ) => void;
};
const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const tampilkan = useCallback((
    pesan: string,
    jenis: Toast["jenis"] = "sukses",
    aksi?: Pick<Toast, "actionLabel" | "actionHref" | "onAction">
  ) => {
    const id = Date.now() + Math.random();
    setToasts((lama) => [...lama, { id, pesan, jenis, ...aksi }]);
    window.setTimeout(() => setToasts((lama) => lama.filter((toast) => toast.id !== id)), 4000);
  }, []);
  const value = useMemo(() => ({ tampilkan }), [tampilkan]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] grid max-w-sm gap-2" aria-live="polite" aria-label="Notifikasi">
        {toasts.map((toast) => (
          <div key={toast.id} role="status" className={`flex items-center gap-4 border-2 border-hitam-900 px-4 py-3 text-sm font-semibold shadow-[4px_4px_0_#141414] ${toast.jenis === "error" ? "bg-gmnimerah-50 text-gmnimerah-700" : "bg-kertas-100 text-hitam-900"}`}>
            <span className="min-w-0 flex-1">{toast.pesan}</span>
            {toast.actionLabel && toast.actionHref && (
              <a href={toast.actionHref} className="shrink-0 underline underline-offset-2">{toast.actionLabel}</a>
            )}
            {toast.actionLabel && toast.onAction && (
              <button type="button" onClick={toast.onAction} className="shrink-0 underline underline-offset-2">{toast.actionLabel}</button>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast harus dipakai di dalam ToastProvider.");
  return context;
}
