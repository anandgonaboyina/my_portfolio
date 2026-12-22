"use client";

import { createContext, useCallback, useContext, useState, ReactNode } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";

interface ToastItem {
    id: string;
    message: string;
    type: ToastType;
}

interface ToastContextValue {
    toast: {
        success: (message: string) => void;
        error: (message: string) => void;
        info: (message: string) => void;
    };
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
    const [items, setItems] = useState<ToastItem[]>([]);

    const dismiss = useCallback((id: string) => {
        setItems((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const push = useCallback(
        (type: ToastType, message: string) => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            setItems((prev) => [...prev.slice(-3), { id, type, message }]);
            setTimeout(() => dismiss(id), 4000);
        },
        [dismiss]
    );

    const value: ToastContextValue = {
        toast: {
            success: (msg) => push("success", msg),
            error: (msg) => push("error", msg),
            info: (msg) => push("info", msg),
        },
    };

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div
                aria-live="polite"
                className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
            >
                {items.map((item) => {
                    const styles =
                        item.type === "success"
                            ? "bg-emerald-950/95 border-emerald-500/40 text-emerald-100"
                            : item.type === "error"
                            ? "bg-rose-950/95 border-rose-500/40 text-rose-100"
                            : "bg-slate-900/95 border-blue-500/40 text-blue-100";
                    const Icon =
                        item.type === "success"
                            ? CheckCircle2
                            : item.type === "error"
                            ? AlertCircle
                            : Info;

                    return (
                        <div
                            key={item.id}
                            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-xl backdrop-blur-md text-sm font-medium transition-all ${styles}`}
                        >
                            <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                            <p className="flex-1 leading-snug">{item.message}</p>
                            <button
                                type="button"
                                onClick={() => dismiss(item.id)}
                                className="opacity-70 hover:opacity-100 transition-opacity"
                                aria-label="Dismiss notification"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error("useToast must be used within ToastProvider");
    }
    return ctx.toast;
}
