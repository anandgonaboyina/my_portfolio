"use client";

import Link from "next/link";
import { SignInButton, SignOutButton } from "@clerk/nextjs";
import {
    BookOpen,
    FolderKanban,
    LayoutDashboard,
    Lock,
    ReceiptText,
    Settings,
    ShieldAlert,
} from "lucide-react";

const STATIC_NAV_LABELS = [
    { label: "Overview", icon: LayoutDashboard, active: true },
    { label: "Projects", icon: FolderKanban, active: false },
    { label: "Resources", icon: BookOpen, active: false },
    { label: "Orders", icon: ReceiptText, active: false },
    { label: "Settings", icon: Settings, active: false },
];

export default function AdminGateOverlay({
    mode,
    userEmail = "",
    missingEnv = false,
}: {
    mode: "signed_out" | "denied";
    userEmail?: string;
    missingEnv?: boolean;
}) {
    return (
        <div className="relative min-h-screen w-full overflow-hidden bg-slate-100 text-slate-900">
            {/* Purely static, hardcoded placeholder skeleton shell (zero real DB/admin data) */}
            <div
                aria-hidden="true"
                className="min-h-screen flex blur-[3px] select-none pointer-events-none"
            >
                {/* Static Sidebar */}
                <aside className="hidden md:flex w-60 flex-col bg-slate-900 text-slate-300 border-r border-slate-800 p-4 gap-5 flex-shrink-0">
                    <div className="flex items-center gap-2.5 px-2 pt-1">
                        <div className="w-8 h-8 rounded-lg bg-slate-700" />
                        <div className="space-y-1.5 flex-1">
                            <div className="h-3 w-24 rounded bg-slate-700" />
                            <div className="h-2 w-16 rounded bg-slate-800" />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        {STATIC_NAV_LABELS.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.label}
                                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                                        item.active
                                            ? "bg-blue-600/80 text-white"
                                            : "text-slate-400"
                                    }`}
                                >
                                    <Icon className="w-4 h-4" />
                                    <span>{item.label}</span>
                                </div>
                            );
                        })}
                    </div>
                </aside>

                {/* Static Main Skeleton Workspace */}
                <div className="flex-1 min-w-0 flex flex-col">
                    {/* Top Bar */}
                    <div className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
                        <div className="h-4 w-36 rounded-md bg-slate-200" />
                        <div className="flex items-center gap-2">
                            <div className="h-7 w-24 rounded-full bg-slate-200" />
                            <div className="w-7 h-7 rounded-full bg-slate-300" />
                        </div>
                    </div>

                    {/* Content Grid */}
                    <div className="p-6 space-y-5 max-w-6xl w-full mx-auto">
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            {[0, 1, 2, 3].map((i) => (
                                <div
                                    key={i}
                                    className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="h-3 w-20 rounded bg-slate-200" />
                                        <div className="w-7 h-7 rounded-lg bg-slate-100" />
                                    </div>
                                    <div className="h-7 w-14 rounded bg-slate-300" />
                                    <div className="h-2.5 w-28 rounded bg-slate-100" />
                                </div>
                            ))}
                        </div>

                        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="h-4 w-32 rounded bg-slate-200" />
                                <div className="h-8 w-28 rounded-xl bg-slate-200" />
                            </div>
                            {[0, 1, 2, 3, 4].map((row) => (
                                <div
                                    key={row}
                                    className="flex items-center justify-between gap-4 py-2.5 border-t border-slate-100"
                                >
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 rounded-xl bg-slate-200 flex-shrink-0" />
                                        <div className="space-y-1.5 flex-1">
                                            <div className="h-3 w-44 max-w-full rounded bg-slate-200" />
                                            <div className="h-2.5 w-28 max-w-full rounded bg-slate-100" />
                                        </div>
                                    </div>
                                    <div className="hidden sm:block h-6 w-16 rounded-full bg-slate-100" />
                                    <div className="h-7 w-16 rounded-lg bg-slate-200" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Soft Translucent Backdrop + Compact Centered Auth Modal */}
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/45 backdrop-blur-[2px] p-4">
                <div className="w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white/95 border border-slate-200/90 shadow-2xl p-5 sm:p-6 text-center space-y-4">
                    <div
                        className={`w-11 h-11 rounded-xl mx-auto flex items-center justify-center border ${
                            mode === "denied"
                                ? "bg-rose-50 border-rose-200 text-rose-600"
                                : "bg-slate-900 border-slate-800 text-white shadow-sm"
                        }`}
                    >
                        {mode === "denied" ? (
                            <ShieldAlert className="w-5 h-5" />
                        ) : (
                            <Lock className="w-5 h-5" />
                        )}
                    </div>

                    <div className="space-y-1">
                        <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                            {mode === "denied" ? "Access Denied" : "Admin Workspace"}
                        </h1>
                        <p className="text-xs text-slate-500 leading-relaxed">
                            {mode === "denied"
                                ? missingEnv
                                    ? "Admin authorization env vars are not configured yet."
                                    : `Signed in as ${userEmail || "unauthorized account"}. Owner access required.`
                                : "Sign in with the authorized owner account to manage content."}
                        </p>
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                        {mode === "signed_out" ? (
                            <SignInButton mode="modal">
                                <button
                                    type="button"
                                    className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition cursor-pointer shadow-sm"
                                >
                                    Sign In to Continue
                                </button>
                            </SignInButton>
                        ) : (
                            <SignOutButton>
                                <button
                                    type="button"
                                    className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition cursor-pointer shadow-sm"
                                >
                                    Switch Account
                                </button>
                            </SignOutButton>
                        )}

                        <Link
                            href="/"
                            className="w-full py-2 px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
                        >
                            Back to Portfolio
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
