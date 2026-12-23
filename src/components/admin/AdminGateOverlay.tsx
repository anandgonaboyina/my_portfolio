"use client";

import Link from "next/link";
import { SignInButton, SignOutButton } from "@clerk/nextjs";
import {
    ArrowRight,
    BookOpen,
    Briefcase,
    Cloud,
    Cpu,
    Database,
    ExternalLink,
    FolderKanban,
    Images,
    LayoutDashboard,
    Lock,
    LogOut,
    ShieldAlert,
    Star,
    UserCircle2,
} from "lucide-react";

const SIDEBAR_ITEMS = [
    { label: "Overview", icon: LayoutDashboard, active: true },
    { label: "Projects", icon: FolderKanban, active: false },
    { label: "Tech Stack", icon: Cpu, active: false },
    { label: "Beyond Code", icon: Images, active: false },
    { label: "Site Content", icon: UserCircle2, active: false },
    { label: "Resources Hub", icon: BookOpen, active: false },
];

const METRIC_CARDS = [
    { label: "Projects", value: "—", icon: FolderKanban, color: "bg-blue-50 text-blue-600" },
    { label: "Featured", value: "—", icon: Star, color: "bg-amber-50 text-amber-600" },
    { label: "Tech Skills", value: "—", icon: Cpu, color: "bg-emerald-50 text-emerald-600" },
    { label: "Beyond Code", value: "—", icon: Images, color: "bg-purple-50 text-purple-600" },
];

const SHORTCUT_CARDS = [
    {
        title: "Manage Projects",
        desc: "Case studies, multi-photo/video galleries, JSON import & reordering.",
        icon: FolderKanban,
        badge: "bg-blue-50 text-blue-600",
    },
    {
        title: "Tech Stack & Skills",
        desc: "Compact categorized skill chips with icon keys & JSON import.",
        icon: Cpu,
        badge: "bg-emerald-50 text-emerald-600",
    },
    {
        title: "Beyond Code Gallery",
        desc: "Hardware builds, desk setup, edits & videos with natural aspect ratios.",
        icon: Images,
        badge: "bg-purple-50 text-purple-600",
    },
    {
        title: "Site Content & Profile",
        desc: "Edit hero bio, badges, section headings, Beyond Code copy, footer & links.",
        icon: UserCircle2,
        badge: "bg-indigo-50 text-indigo-600",
    },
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
        <div className="relative min-h-screen w-full overflow-hidden bg-slate-50 text-slate-900">
            {/* Real Command Center Overview UI preview (purely static, zero email, zero DB/API calls) */}
            <div
                aria-hidden="true"
                className="min-h-screen flex flex-col lg:flex-row blur-[0px] select-none pointer-events-none"
            >
                {/* Mobile Top Bar */}
                <div className="lg:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800">
                    <div className="font-bold text-base flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-blue-600 inline-flex items-center justify-center text-xs font-extrabold">
                            A
                        </span>
                        Command Center
                    </div>
                    <span className="text-[11px] font-medium text-slate-400">Owner Only</span>
                </div>

                {/* Desktop Dark Left Sidebar */}
                <aside className="hidden lg:flex w-64 flex-shrink-0 bg-slate-900 min-h-screen flex-col border-r border-slate-800">
                    <div className="p-5 border-b border-slate-800">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-extrabold flex items-center justify-center shadow-lg shadow-blue-500/20">
                                A
                            </div>
                            <div>
                                <div className="font-bold text-white text-sm leading-tight">
                                    Command Center
                                </div>
                                <div className="text-[11px] text-slate-400">Owner Only</div>
                            </div>
                        </div>
                    </div>

                    <nav className="flex-1 p-3 space-y-1">
                        {SIDEBAR_ITEMS.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.label}
                                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                                        item.active
                                            ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                                            : "text-slate-300"
                                    }`}
                                >
                                    <Icon className="w-4 h-4 flex-shrink-0" />
                                    {item.label}
                                </div>
                            );
                        })}
                    </nav>

                    <div className="p-3 border-t border-slate-800 space-y-1.5">
                        <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300">
                            <ExternalLink className="w-4 h-4" />
                            Live Portfolio
                        </div>
                        <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300">
                            <LogOut className="w-4 h-4" />
                            Sign Out
                        </div>
                    </div>
                </aside>

                {/* Main Overview Content */}
                <main className="flex-1 min-w-0 p-3 sm:p-5 lg:p-7 max-w-6xl w-full mx-auto">
                    {/* Top Pill Switcher */}
                    <div className="mb-5 flex justify-center">
                        <div className="inline-flex items-center p-1 rounded-full bg-slate-200/85 border border-slate-300/70 shadow-inner">
                            <span className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-bold bg-white text-slate-900 shadow-sm">
                                <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                                Portfolio Admin
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-bold text-slate-600">
                                <BookOpen className="w-3.5 h-3.5" />
                                Resources Admin
                            </span>
                        </div>
                    </div>

                    <div className="space-y-8">
                        {/* Heading & Status Badges */}
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                            <div>
                                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                                    Dashboard Overview
                                </h2>
                                <p className="text-sm text-slate-500 mt-1">
                                    Manage your MongoDB Atlas content, Cloudinary media lifecycle, and case studies.
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border bg-emerald-50 text-emerald-700 border-emerald-200">
                                    <Database className="w-3.5 h-3.5" />
                                    MongoDB: Protected
                                </span>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border bg-emerald-50 text-emerald-700 border-emerald-200">
                                    <Cloud className="w-3.5 h-3.5" />
                                    Cloudinary: Protected
                                </span>
                            </div>
                        </div>

                        {/* 4 Metric Cards */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            {METRIC_CARDS.map((s) => {
                                const Icon = s.icon;
                                return (
                                    <div
                                        key={s.label}
                                        className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4 shadow-sm"
                                    >
                                        <div
                                            className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${s.color}`}
                                        >
                                            <Icon className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <div className="text-2xl font-extrabold text-slate-900 leading-none">
                                                {s.value}
                                            </div>
                                            <div className="text-xs font-semibold text-slate-500 mt-1">
                                                {s.label}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* 4 Quick Section Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {SHORTCUT_CARDS.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <div
                                        key={item.title}
                                        className="bg-white border border-slate-200 rounded-2xl p-5 flex items-start gap-4 shadow-sm"
                                    >
                                        <div
                                            className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${item.badge}`}
                                        >
                                            <Icon className="w-6 h-6" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="font-bold text-slate-900 text-lg">
                                                    {item.title}
                                                </div>
                                                <ArrowRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                            </div>
                                            <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                                                {item.desc}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </main>
            </div>

            {/* Light Translucent Backdrop + Crisp Compact Sign-In Modal */}
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/15 backdrop-blur-[0.75px] p-4">
                <div className="w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white shadow-2xl border border-slate-200/80 p-5 sm:p-6 text-center space-y-4">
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
                                : "Owner sign-in required to edit content. Feel free to explore the portfolio!"}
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
