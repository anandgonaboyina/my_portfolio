"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { SocialLinkDTO } from "@/lib/types";
import { SocialIcon } from "./SocialIcons";

interface SocialGroup {
    platform: SocialLinkDTO["platform"];
    links: SocialLinkDTO[];
}

export default function GroupedSocialLinks({
    links,
    buttonClassName,
    menuAlign = "center",
}: {
    links: SocialLinkDTO[];
    buttonClassName: string;
    menuAlign?: "left" | "center" | "right";
}) {
    const [openPlatform, setOpenPlatform] = useState<string | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearCloseTimer = () => {
        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    };

    const handleMouseEnter = (platform: string) => {
        clearCloseTimer();
        setOpenPlatform(platform);
    };

    const handleMouseLeave = () => {
        clearCloseTimer();
        closeTimerRef.current = setTimeout(() => {
            setOpenPlatform(null);
        }, 180);
    };

    useEffect(() => {
        return () => clearCloseTimer();
    }, []);

    const groups = useMemo<SocialGroup[]>(() => {
        const sorted = [...links].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        const map = new Map<SocialLinkDTO["platform"], SocialLinkDTO[]>();
        for (const link of sorted) {
            const existing = map.get(link.platform);
            if (existing) existing.push(link);
            else map.set(link.platform, [link]);
        }
        return Array.from(map.entries()).map(([platform, items]) => ({
            platform,
            links: items,
        }));
    }, [links]);

    useEffect(() => {
        if (!openPlatform) return;
        const onClickOutside = (e: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(e.target as Node)
            ) {
                clearCloseTimer();
                setOpenPlatform(null);
            }
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                clearCloseTimer();
                setOpenPlatform(null);
            }
        };
        document.addEventListener("mousedown", onClickOutside);
        window.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onClickOutside);
            window.removeEventListener("keydown", onKey);
        };
    }, [openPlatform]);

    if (groups.length === 0) return null;

    const alignClass =
        menuAlign === "left"
            ? "left-0"
            : menuAlign === "right"
            ? "right-0"
            : "left-1/2 -translate-x-1/2";

    return (
        <div ref={containerRef} className="flex items-center gap-2 flex-wrap">
            {groups.map((group) => {
                if (group.links.length === 1) {
                    const link = group.links[0];
                    return (
                        <a
                            key={`${group.platform}-${link.id || link.url}`}
                            href={link.url}
                            target={link.url.startsWith("mailto:") ? undefined : "_blank"}
                            rel={
                                link.url.startsWith("mailto:")
                                    ? undefined
                                    : "noopener noreferrer"
                            }
                            title={link.label}
                            aria-label={link.label}
                            className={buttonClassName}
                        >
                            <SocialIcon platform={group.platform} />
                        </a>
                    );
                }

                const isOpen = openPlatform === group.platform;
                return (
                    <div
                        key={group.platform}
                        className="relative"
                        onMouseEnter={() => handleMouseEnter(group.platform)}
                        onMouseLeave={handleMouseLeave}
                    >
                        <button
                            type="button"
                            onClick={() => {
                                clearCloseTimer();
                                setOpenPlatform((prev) =>
                                    prev === group.platform ? null : group.platform
                                );
                            }}
                            aria-expanded={isOpen}
                            aria-label={`${group.platform} (${group.links.length} links)`}
                            className={`relative cursor-pointer ${buttonClassName}`}
                        >
                            <SocialIcon platform={group.platform} />
                            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[9px] font-extrabold flex items-center justify-center shadow ring-2 ring-white">
                                {group.links.length}
                            </span>
                        </button>

                        {isOpen && (
                            <div
                                className={`absolute bottom-full pb-2 z-50 min-w-[190px] ${alignClass}`}
                                role="menu"
                            >
                                <div className="rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 text-left">
                                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                                        {group.platform}
                                    </div>
                                    {group.links.map((link) => (
                                        <a
                                            key={`${link.id || link.url}-${link.label}`}
                                            href={link.url}
                                            target={
                                                link.url.startsWith("mailto:") ? undefined : "_blank"
                                            }
                                            rel={
                                                link.url.startsWith("mailto:")
                                                    ? undefined
                                                    : "noopener noreferrer"
                                            }
                                            onClick={() => {
                                                clearCloseTimer();
                                                setOpenPlatform(null);
                                            }}
                                            className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition"
                                            role="menuitem"
                                        >
                                            <span className="truncate">{link.label}</span>
                                            <ExternalLink className="w-3 h-3 opacity-60 flex-shrink-0" />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
