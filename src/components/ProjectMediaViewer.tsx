"use client";

import { useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Film, Maximize2, X } from "lucide-react";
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

    if (!media || media.length === 0) return null;

    const sorted = [...media].sort((a, b) => Number(b.isCover) - Number(a.isCover));
    const current = sorted[activeIdx] || sorted[0];

    const goPrev = () => setActiveIdx((prev) => (prev - 1 + sorted.length) % sorted.length);
    const goNext = () => setActiveIdx((prev) => (prev + 1) % sorted.length);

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

                {current.resourceType === "image" && (
                    <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        aria-label="Expand image"
                        className="absolute top-3 right-3 p-2 rounded-xl bg-slate-950/70 text-white hover:bg-slate-900 transition backdrop-blur-sm cursor-pointer"
                    >
                        <Maximize2 className="w-4 h-4" />
                    </button>
                )}

                {sorted.length > 1 && (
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

            {/* Thumbnail Strip */}
            {sorted.length > 1 && (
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
                current.resourceType === "image" &&
                mounted &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[9999] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4"
                        onClick={() => setLightboxOpen(false)}
                    >
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setLightboxOpen(false);
                            }}
                            aria-label="Close fullscreen viewer"
                            className="fixed top-4 right-4 z-[10000] p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25 border border-white/20 cursor-pointer"
                        >
                            <X className="w-6 h-6" />
                        </button>
                        <img
                            src={current.url}
                            alt={current.caption || projectTitle}
                            className="max-h-[88vh] max-w-[92vw] object-contain rounded-xl"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>,
                    document.body
                )}
        </div>
    );
}
