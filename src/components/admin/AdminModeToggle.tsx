"use client";

import { useState } from "react";
import Link from "next/link";
import { Briefcase, BookOpen, Sparkles } from "lucide-react";

export default function AdminModeToggle() {
    const [showPlaceholder, setShowPlaceholder] = useState(false);

    return (
        <div className="mb-5 sm:mb-6 flex flex-col items-center gap-2">
            <div
                role="tablist"
                aria-label="Admin Workspace Switcher"
                className="inline-flex items-center p-1 rounded-full bg-slate-200/80 border border-slate-300/70 shadow-inner max-w-full"
            >
                <Link
                    href="/admin"
                    role="tab"
                    aria-selected="true"
                    onClick={() => setShowPlaceholder(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-bold bg-white text-slate-900 shadow-sm transition whitespace-nowrap"
                >
                    <Briefcase className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                    Profile / Portfolio
                </Link>

                <button
                    type="button"
                    role="tab"
                    aria-selected="false"
                    onClick={() => setShowPlaceholder((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition whitespace-nowrap cursor-pointer ${
                        showPlaceholder
                            ? "bg-slate-900 text-white shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                    }`}
                >
                    <BookOpen className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Resources &amp; Notes</span>
                    <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold">
                        Phase 2
                    </span>
                </button>
            </div>

            {showPlaceholder && (
                <div className="w-full max-w-lg px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-center justify-center gap-2 text-center">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                    <span>
                        <strong>Resources &amp; Notes</strong> workspace slot is reserved for Phase 2.
                    </span>
                </div>
            )}
        </div>
    );
}
