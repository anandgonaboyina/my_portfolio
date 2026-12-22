"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import { useState } from "react";
import {
    LayoutDashboard,
    FolderKanban,
    Cpu,
    Images,
    UserCircle2,
    BookOpen,
    ExternalLink,
    LogOut,
    Menu,
    X,
} from "lucide-react";

const NAV_ITEMS = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/admin/project", label: "Projects", icon: FolderKanban },
    { href: "/admin/skill", label: "Tech Stack", icon: Cpu },
    { href: "/admin/gallery", label: "Beyond Code", icon: Images },
    { href: "/admin/profile", label: "Site Content", icon: UserCircle2 },
    { href: "/admin/resources", label: "Resources Hub", icon: BookOpen },
];

export default function AdminSideBar({ userEmail }: { userEmail: string }) {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);

    const renderNavContent = () => (
        <div className="flex flex-col h-full">
            <div className="p-5 border-b border-slate-800">
                <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5"
                >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-extrabold flex items-center justify-center shadow-lg shadow-blue-500/20">
                        A
                    </div>
                    <div>
                        <div className="font-bold text-white text-sm leading-tight">Command Center</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[160px]">{userEmail}</div>
                    </div>
                </Link>
            </div>

            <nav className="flex-1 p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                    const isActive = item.exact
                        ? pathname === item.href
                        : pathname.startsWith(item.href);
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                                isActive
                                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                                    : "text-slate-300 hover:text-white hover:bg-slate-800/80"
                            }`}
                        >
                            <Icon className="w-4 h-4 flex-shrink-0" />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-3 border-t border-slate-800 space-y-1.5">
                <Link
                    href="/"
                    className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition"
                >
                    <ExternalLink className="w-4 h-4" />
                    Live Portfolio
                </Link>
                <SignOutButton>
                    <button
                        type="button"
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:text-rose-100 hover:bg-rose-500/20 transition cursor-pointer"
                    >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                    </button>
                </SignOutButton>
            </div>
        </div>
    );

    return (
        <>
            {/* Mobile top bar */}
            <header className="lg:hidden sticky top-0 z-40 bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 shadow-sm">
                <Link href="/admin" className="font-bold text-base flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-blue-600 inline-flex items-center justify-center text-xs font-extrabold">
                        A
                    </span>
                    Command Center
                </Link>
                <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition"
                    aria-label="Open admin menu"
                >
                    <Menu className="w-5 h-5" />
                </button>
            </header>

            {/* Mobile drawer */}
            {mobileOpen && (
                <div className="lg:hidden fixed inset-0 z-50 flex">
                    <div
                        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
                        onClick={() => setMobileOpen(false)}
                    />
                    <aside className="relative w-64 max-w-[80vw] bg-slate-900 h-full shadow-2xl">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(false)}
                            className="absolute top-3.5 right-3.5 p-1.5 text-slate-400 hover:text-white rounded-lg"
                            aria-label="Close admin menu"
                        >
                            <X className="w-5 h-5" />
                        </button>
                        {renderNavContent()}
                    </aside>
                </div>
            )}

            {/* Desktop sidebar */}
            <aside className="hidden lg:block w-64 flex-shrink-0 bg-slate-900 min-h-screen sticky top-0 h-screen border-r border-slate-800">
                {renderNavContent()}
            </aside>
        </>
    );
}
