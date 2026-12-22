"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    BookOpen,
    Cpu,
    FolderKanban,
    Home,
    Images,
    ShieldCheck,
} from "lucide-react";
import type { ResourcesVisibility } from "@/lib/types";

const SECTION_LINKS = [
    { id: "hero", label: "Home", mobileLabel: "Home", icon: Home },
    { id: "tech-stack", label: "Skills", mobileLabel: "Skills", icon: Cpu },
    { id: "projects", label: "Projects", mobileLabel: "Works", icon: FolderKanban },
    { id: "beyond-code", label: "Beyond Code", mobileLabel: "Gallery", icon: Images },
] as const;

export default function TopNavbar({
    brandName = "Anand Kumar",
    avatarUrl = "/profile.jpeg",
    email = "",
    resourcesVisibility = "hidden",
}: {
    brandName?: string;
    avatarUrl?: string;
    email?: string;
    resourcesVisibility?: ResourcesVisibility;
}) {
    const pathname = usePathname();
    const router = useRouter();
    const isHome = pathname === "/";

    const [scrolled, setScrolled] = useState(false);
    const [activeSection, setActiveSection] = useState<string>("hero");

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 12);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        if (!isHome) return;
        const elements = SECTION_LINKS.map((s) => document.getElementById(s.id)).filter(
            (el): el is HTMLElement => Boolean(el)
        );
        if (elements.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((e) => e.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
                if (visible[0]?.target?.id) {
                    setActiveSection(visible[0].target.id);
                }
            },
            {
                rootMargin: "-20% 0px -55% 0px",
                threshold: [0.1, 0.35, 0.6],
            }
        );

        elements.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [isHome]);

    useEffect(() => {
        if (!isHome) return;
        const hash = window.location.hash.replace("#", "");
        if (!hash) return;
        const timer = setTimeout(() => {
            document.getElementById(hash)?.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        }, 120);
        return () => clearTimeout(timer);
    }, [isHome]);

    const handleSectionClick = (e: React.MouseEvent, id: string) => {
        if (isHome) {
            e.preventDefault();
            const target = document.getElementById(id);
            if (target) {
                target.scrollIntoView({ behavior: "smooth", block: "start" });
                setActiveSection(id);
                window.history.replaceState(null, "", id === "hero" ? "/" : `/#${id}`);
            }
        } else {
            e.preventDefault();
            router.push(id === "hero" ? "/" : `/#${id}`);
        }
    };

    return (
        <header
            className={`sticky top-0 z-50 w-full transition-all duration-300 bg-slate-950/85 backdrop-blur-md border-b ${
                scrolled
                    ? "border-slate-800/80 shadow-[0_6px_24px_rgba(2,6,23,0.5)]"
                    : "border-slate-800/50"
            }`}
        >
            {/* ── DESKTOP NAVBAR ─────────────────────────────────────────── */}
            <div className="hidden md:flex max-w-7xl mx-auto px-6 h-16 items-center justify-between gap-4">
                <Link
                    href="/"
                    onClick={(e) => handleSectionClick(e, "hero")}
                    className="flex items-center gap-2.5 min-w-0 group"
                >
                    <img
                        src={avatarUrl || "/profile.jpeg"}
                        alt={brandName}
                        className="w-8 h-8 rounded-full object-cover border-2 border-sky-400/50 shadow-sm flex-shrink-0"
                    />
                    <span className="font-extrabold text-white text-base tracking-tight truncate group-hover:text-sky-400 transition-colors">
                        {brandName}
                    </span>
                </Link>

                <nav aria-label="Primary navigation" className="flex items-center gap-1">
                    {SECTION_LINKS.map((sec) => {
                        const isActive = isHome && activeSection === sec.id;
                        return (
                            <a
                                key={sec.id}
                                href={sec.id === "hero" ? "/" : `/#${sec.id}`}
                                onClick={(e) => handleSectionClick(e, sec.id)}
                                className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-all whitespace-nowrap ${
                                    isActive
                                        ? "bg-sky-500/15 text-sky-400 border border-sky-500/30"
                                        : "text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent"
                                }`}
                            >
                                {sec.label}
                            </a>
                        );
                    })}

                    <Link
                        href="/projects"
                        className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-all whitespace-nowrap ${
                            pathname.startsWith("/projects")
                                ? "bg-sky-500/15 text-sky-400 border border-sky-500/30"
                                : "text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent"
                        }`}
                    >
                        Catalog
                    </Link>

                    {resourcesVisibility !== "hidden" && (
                        <Link
                            href="/resources"
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-all whitespace-nowrap ${
                                pathname.startsWith("/resources")
                                    ? "bg-sky-500 text-white shadow-sm"
                                    : "text-violet-300 bg-violet-500/15 border border-violet-400/30 hover:bg-violet-500/25 hover:text-white"
                            }`}
                        >
                            <BookOpen className="w-3.5 h-3.5" />
                            Resources
                            {resourcesVisibility === "coming_soon" && (
                                <span className="px-1.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[9px] font-extrabold leading-none">
                                    Soon
                                </span>
                            )}
                        </Link>
                    )}
                </nav>

                <div className="flex items-center gap-2 flex-shrink-0">
                    <Link
                        href="/management"
                        title="Owner Portal"
                        aria-label="Owner Portal"
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-full border transition ${
                            pathname.startsWith("/management")
                                ? "bg-sky-500 text-white border-sky-400"
                                : "bg-slate-900 text-slate-300 border-slate-700 hover:text-white hover:border-sky-500/50 hover:bg-slate-800"
                        }`}
                    >
                        <ShieldCheck className="w-4 h-4" />
                    </Link>
                    {email && (
                        <a
                            href={`mailto:${email}`}
                            className="px-4 py-1.5 rounded-full bg-white text-slate-950 text-sm font-bold hover:bg-slate-200 transition-colors whitespace-nowrap"
                        >
                            Hire Me
                        </a>
                    )}
                </div>
            </div>

            {/* ── MOBILE COMPACT MINI ICON + LABEL PILL BAR ──────────────── */}
            <div className="md:hidden px-2 pt-2 pb-1.5 flex justify-center">
                <nav
                    aria-label="Mobile navigation"
                    className="w-full max-w-[420px] flex items-center justify-between gap-0.5 px-1.5 py-1 rounded-full border bg-slate-900/90 backdrop-blur-lg border-slate-800 shadow-[0_6px_20px_rgba(2,6,23,0.45)]"
                >
                    {SECTION_LINKS.map((sec) => {
                        const Icon = sec.icon;
                        const isActive = isHome && activeSection === sec.id;
                        return (
                            <a
                                key={sec.id}
                                href={sec.id === "hero" ? "/" : `/#${sec.id}`}
                                onClick={(e) => handleSectionClick(e, sec.id)}
                                className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full transition-all ${
                                    isActive
                                        ? "bg-sky-500 text-white shadow-sm shadow-sky-500/30"
                                        : "text-slate-300 active:bg-slate-800"
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                                <span className="text-[9px] font-bold leading-none truncate">
                                    {sec.mobileLabel}
                                </span>
                            </a>
                        );
                    })}

                    {resourcesVisibility !== "hidden" && (
                        <Link
                            href="/resources"
                            className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full transition-all ${
                                pathname.startsWith("/resources")
                                    ? "bg-violet-600 text-white shadow-sm"
                                    : "text-violet-300 bg-violet-500/15"
                            }`}
                        >
                            <BookOpen className="w-3.5 h-3.5 flex-shrink-0" />
                            <span className="text-[9px] font-bold leading-none truncate">
                                {resourcesVisibility === "coming_soon" ? "Soon" : "Notes"}
                            </span>
                        </Link>
                    )}

                    <Link
                        href="/management"
                        aria-label="Owner Portal"
                        className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-full transition-all ${
                            pathname.startsWith("/management")
                                ? "bg-sky-500 text-white shadow-sm"
                                : "text-slate-300 active:bg-slate-800"
                        }`}
                    >
                        <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="text-[9px] font-bold leading-none truncate">Admin</span>
                    </Link>
                </nav>
            </div>
        </header>
    );
}
