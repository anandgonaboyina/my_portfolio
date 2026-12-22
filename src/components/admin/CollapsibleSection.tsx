"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

interface CollapsibleSectionProps {
    title: string;
    subtitle?: string;
    defaultOpen?: boolean;
    badge?: string;
    children: ReactNode;
}

export default function CollapsibleSection({
    title,
    subtitle,
    defaultOpen = true,
    badge,
    children,
}: CollapsibleSectionProps) {
    const [open, setOpen] = useState(defaultOpen);

    return (
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/40">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 transition cursor-pointer"
            >
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold text-slate-800">
                            {title}
                        </span>
                        {badge && (
                            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-semibold">
                                {badge}
                            </span>
                        )}
                    </div>
                    {subtitle && (
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{subtitle}</p>
                    )}
                </div>
                <ChevronDown
                    className={`w-4 h-4 text-slate-500 flex-shrink-0 transition-transform duration-200 ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            {open && (
                <div className="p-3.5 sm:p-4 bg-white border-t border-slate-200/80 space-y-3">
                    {children}
                </div>
            )}
        </div>
    );
}
