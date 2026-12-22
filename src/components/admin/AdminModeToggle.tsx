"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, BookOpen } from "lucide-react";

export default function AdminModeToggle() {
    const pathname = usePathname();
    const isResourcesMode = pathname.startsWith("/admin/resources");

    return (
        <div className="mb-5 flex justify-center">
            <div
                role="tablist"
                aria-label="Admin Workspace Switcher"
                className="inline-flex items-center p-1 rounded-full bg-slate-200/85 border border-slate-300/70 shadow-inner max-w-full"
            >
                <Link
                    href="/admin"
                    role="tab"
                    aria-selected={!isResourcesMode}
                    className={`inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-bold transition whitespace-nowrap ${
                        !isResourcesMode
                            ? "bg-white text-slate-900 shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                    }`}
                >
                    <Briefcase className={`w-3.5 h-3.5 flex-shrink-0 ${!isResourcesMode ? "text-blue-600" : ""}`} />
                    Portfolio Admin
                </Link>

                <Link
                    href="/admin/resources"
                    role="tab"
                    aria-selected={isResourcesMode}
                    className={`inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-bold transition whitespace-nowrap ${
                        isResourcesMode
                            ? "bg-white text-slate-900 shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                    }`}
                >
                    <BookOpen className={`w-3.5 h-3.5 flex-shrink-0 ${isResourcesMode ? "text-indigo-600" : ""}`} />
                    Resources Admin
                </Link>
            </div>
        </div>
    );
}
