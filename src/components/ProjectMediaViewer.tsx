"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Film, Maximize2, Play, X } from "lucide-react";
import type { ProjectMediaDTO } from "@/lib/types";

export default function ProjectMediaViewer({
    media,
    projectTitle,
}: {
    media: ProjectMediaDTO[];
    projectTitle: string;
}) {
    const [activeIdx, setActiveIdx] = useState(0);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    // Hydration-safe mount check prevents mismatches when browser video-speed extensions
    // (e.g. PlayBackRatePanelYPSC) inject controls around <video> before React hydrates.
    const mounted = useSyncExternalStore(
        () => () => {},
        () => true,
        () => false
    );

    const sorted = useMemo(
        () =>
            media && media.length > 0
                ? [...media].sort((a, b) => Number(b.isCover) - Number(a.isCover))
                : [],
        [media]
    );

    const goPrev = useCallback(() => {
        setActiveIdx((prev) =>
            sorted.length > 0 ? (prev - 1 + sorted.length) % sorted.length : 0
        );
    }, [sorted.length]);

    const goNext = useCallback(() => {
        setActiveIdx((prev) => (sorted.length > 0 ? (prev + 1) % sorted.length : 0));
    }, [sorted.length]);

    useEffect(() => {
        if (!lightboxOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setLightboxOpen(false);
            } else if (e.key === "ArrowLeft" && sorted.length > 1) {
                e.preventDefault();
                goPrev();
            } else if (e.key === "ArrowRight" && sorted.length > 1) {
                e.preventDefault();
                goNext();
            }
        };
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [lightboxOpen, sorted.length, goPrev, goNext]);

    if (sorted.length === 0) return null;

    const current = sorted[activeIdx] || sorted[0];
    const hasMultiple = sorted.length > 1;

    return (
        <div className="space-y-4">
            {/* Main Stage */}
            <div className="relative rounded-2xl overflow-hidden shadow-lg border border-gray-200 bg-slate-950">
                <div
                    suppressHydrationWarning
                    className="relative aspect-[16/10] w-full flex items-center justify-center"
                >
                    {current.resourceType === "video" ? (
                        mounted ? (
                            <video
                                key={current.url}
                                src={current.url}
                                controls
                                playsInline
                                preload="metadata"
                                suppressHydrationWarning
                                className="w-full h-full object-contain"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                                <Film className="w-8 h-8" />
                            </div>
                        )
                    ) : (
                        <img
                            src={current.url}
                            alt={current.caption || projectTitle}
                            className="w-full h-full object-contain cursor-zoom-in"
                            onClick={() => setLightboxOpen(true)}
                        />
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Expand media fullscreen"
                    className="absolute top-3 right-3 p-2 rounded-xl bg-slate-950/70 text-white hover:bg-slate-900 transition backdrop-blur-sm cursor-pointer"
                >
                    <Maximize2 className="w-4 h-4" />
                </button>

                {hasMultiple && (
                    <>
                        <button
                            type="button"
                            onClick={goPrev}
                            aria-label="Previous media"
                            className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-950/70 text-white hover:bg-slate-900 transition backdrop-blur-sm cursor-pointer"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            aria-label="Next media"
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-950/70 text-white hover:bg-slate-900 transition backdrop-blur-sm cursor-pointer"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </>
                )}
            </div>

            {current.caption && (
                <p className="text-center text-sm text-gray-500 italic">{current.caption}</p>
            )}

            {/* Inline Thumbnail Strip */}
            {hasMultiple && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                    {sorted.map((item, idx) => (
                        <button
                            key={`${item.publicId || item.url}-${idx}`}
                            type="button"
                            onClick={() => setActiveIdx(idx)}
                            className={`relative aspect-[16/10] rounded-xl overflow-hidden border-2 transition cursor-pointer bg-slate-900 ${
                                idx === activeIdx
                                    ? "border-blue-600 ring-2 ring-blue-500/30"
                                    : "border-transparent opacity-70 hover:opacity-100"
                            }`}
                        >
                            {item.resourceType === "video" ? (
                                <div className="w-full h-full flex items-center justify-center text-white bg-slate-800">
                                    <Film className="w-5 h-5" />
                                </div>
                            ) : (
                                <img
                                    src={item.url}
                                    alt={item.caption || `${projectTitle} ${idx + 1}`}
                                    loading="lazy"
                                    className="w-full h-full object-cover"
                                />
                            )}
                        </button>
                    ))}
                </div>
            )}

            {/* Fullscreen Lightbox (rendered in portal above sticky navbar) */}
            {lightboxOpen &&
                mounted &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[9999] bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-6 gap-4"
                        role="dialog"
                        aria-modal="true"
                        aria-label={`${projectTitle} media viewer`}
                        onClick={() => setLightboxOpen(false)}
                    >
                        {/* Top Bar: Counter + Close */}
                        <div className="fixed top-4 right-4 z-[10000] flex items-center gap-2.5">
                            {hasMultiple && (
                                <span className="px-3 py-1.5 rounded-full bg-white/15 text-white text-xs font-bold border border-white/20 backdrop-blur-sm tabular-nums">
                                    {activeIdx + 1} / {sorted.length}
                                </span>
                            )}
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setLightboxOpen(false);
                                }}
                                aria-label="Close fullscreen viewer"
                                className="p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25 border border-white/20 transition cursor-pointer"
                            >
                                <X className="w-5 h-5 sm:w-6 sm:h-6" />
                            </button>
                        </div>

                        {/* Edge Prev / Next Arrows */}
                        {hasMultiple && (
                            <>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        goPrev();
                                    }}
                                    aria-label="Previous media"
                                    className="fixed left-3 sm:left-5 top-1/2 -translate-y-1/2 z-[10000] p-2.5 sm:p-3 rounded-full bg-white/15 text-white hover:bg-white/25 border border-white/20 backdrop-blur-sm transition cursor-pointer"
                                >
                                    <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        goNext();
                                    }}
                                    aria-label="Next media"
                                    className="fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-[10000] p-2.5 sm:p-3 rounded-full bg-white/15 text-white hover:bg-white/25 border border-white/20 backdrop-blur-sm transition cursor-pointer"
                                >
                                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                                </button>
                            </>
                        )}

                        {/* Active Media Stage */}
                        <div
                            className="flex-1 min-h-0 w-full flex flex-col items-center justify-center pt-10"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {current.resourceType === "video" ? (
                                <video
                                    key={current.url}
                                    src={current.url}
                                    controls
                                    autoPlay
                                    playsInline
                                    suppressHydrationWarning
                                    className="max-h-[72vh] max-w-[90vw] rounded-xl bg-black shadow-2xl"
                                />
                            ) : (
                                <img
                                    src={current.url}
                                    alt={current.caption || projectTitle}
                                    className="max-h-[72vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
                                />
                            )}
                            {current.caption && (
                                <p className="mt-3 text-xs sm:text-sm text-slate-300 text-center max-w-2xl px-4">
                                    {current.caption}
                                </p>
                            )}
                        </div>

                        {/* Bottom Centered Mini Thumbnail Strip */}
                        {hasMultiple && (
                            <div
                                className="w-full max-w-4xl flex items-center justify-center"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className="flex items-center gap-2 overflow-x-auto px-3 py-2 rounded-2xl bg-slate-900/75 border border-white/15 backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                    {sorted.map((item, idx) => {
                                        const isActive = idx === activeIdx;
                                        return (
                                            <button
                                                key={`lb-thumb-${item.publicId || item.url}-${idx}`}
                                                type="button"
                                                onClick={() => setActiveIdx(idx)}
                                                aria-label={`View media ${idx + 1}`}
                                                className={`relative w-14 h-10 sm:w-16 sm:h-11 rounded-lg overflow-hidden flex-shrink-0 transition cursor-pointer bg-slate-800 ${
                                                    isActive
                                                        ? "ring-2 ring-white scale-105 opacity-100"
                                                        : "opacity-55 hover:opacity-90"
                                                }`}
                                            >
                                                {item.resourceType === "video" ? (
                                                    <div className="w-full h-full flex items-center justify-center bg-slate-800 text-white">
                                                        <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                                                            <Play className="w-3 h-3 fill-current ml-0.5" />
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <img
                                                        src={item.url}
                                                        alt={
                                                            item.caption ||
                                                            `${projectTitle} thumbnail ${idx + 1}`
                                                        }
                                                        loading="lazy"
                                                        className="w-full h-full object-cover"
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>,
                    document.body
                )}
        </div>
    );
}
