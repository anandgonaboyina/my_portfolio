"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { GALLERY_CATEGORIES, type GalleryItemDTO } from "@/lib/types";

export default function BeyondCodeGallery({ items }: { items: GalleryItemDTO[] }) {
    const [activeCategory, setActiveCategory] = useState<string>("All");
    const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

    const availableCategories = GALLERY_CATEGORIES.filter((cat) =>
        items.some((item) => item.category === cat)
    );
    const tabs = ["All", ...availableCategories];
    const filtered =
        activeCategory === "All"
            ? items
            : items.filter((item) => item.category === activeCategory);

    const closeLightbox = useCallback(() => setLightboxIdx(null), []);
    const showPrev = useCallback(() => {
        setLightboxIdx((prev) =>
            prev === null ? null : (prev - 1 + filtered.length) % filtered.length
        );
    }, [filtered.length]);
    const showNext = useCallback(() => {
        setLightboxIdx((prev) =>
            prev === null ? null : (prev + 1) % filtered.length
        );
    }, [filtered.length]);

    useEffect(() => {
        if (lightboxIdx === null) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") closeLightbox();
            if (e.key === "ArrowLeft") showPrev();
            if (e.key === "ArrowRight") showNext();
        };
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [lightboxIdx, closeLightbox, showPrev, showNext]);

    if (items.length === 0) {
        return (
            <p className="text-center w-full text-gray-400 py-10">
                No moments uploaded yet.
            </p>
        );
    }

    const activeItem = lightboxIdx !== null ? filtered[lightboxIdx] : null;

    return (
        <div className="space-y-5 sm:space-y-6">
            {/* Category Filter Pills */}
            {availableCategories.length > 1 && (
                <div className="flex flex-wrap justify-center gap-2">
                    {tabs.map((tab) => {
                        const active = activeCategory === tab;
                        return (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => {
                                    setActiveCategory(tab);
                                    setLightboxIdx(null);
                                }}
                                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
                                    active
                                        ? "bg-gray-900 text-white shadow-sm"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900"
                                }`}
                            >
                                {tab}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* True CSS Masonry / Snake Grid preserving natural aspect ratios */}
            <div className="masonry-grid columns-1 sm:columns-2 lg:columns-3">
                {filtered.map((item, idx) => (
                    <button
                        key={item.id || idx}
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="gallery-card break-inside-avoid mb-4 sm:mb-5 w-full block text-left relative rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-shadow duration-300 bg-slate-900 group cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        {item.media.resourceType === "video" ? (
                            <div className="relative w-full">
                                <video
                                    src={item.media.url}
                                    muted
                                    playsInline
                                    preload="metadata"
                                    className="w-full h-auto block"
                                />
                                <span className="absolute top-3 right-3 w-9 h-9 rounded-full bg-slate-950/70 text-white flex items-center justify-center backdrop-blur-sm border border-white/20">
                                    <Play className="w-4 h-4 fill-current ml-0.5" />
                                </span>
                            </div>
                        ) : (
                            <img
                                src={item.media.url}
                                alt={item.title}
                                loading="lazy"
                                className="w-full h-auto block transition-transform duration-700 group-hover:scale-[1.03]"
                            />
                        )}

                        {/* Category badge */}
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-950/65 text-white text-[11px] font-semibold backdrop-blur-sm border border-white/15">
                            {item.category}
                        </span>

                        {/* Touch-aware Caption Overlay:
                            - Desktop (hover: hover): subtle reveal on hover
                            - Mobile/Touch (hover: none): ALWAYS visible bottom gradient bar */}
                        <div className="gallery-card-overlay absolute inset-x-0 bottom-0 pt-14 pb-4 px-4 bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white">
                            <div className="gallery-card-caption">
                                <h3 className="text-sm sm:text-base font-bold leading-snug">
                                    {item.title}
                                </h3>
                                {item.caption && (
                                    <p className="text-xs text-slate-200 mt-1 line-clamp-2 leading-relaxed">
                                        {item.caption}
                                    </p>
                                )}
                            </div>
                        </div>
                    </button>
                ))}
            </div>

            {/* Click-to-expand Lightbox Viewer */}
            {activeItem && lightboxIdx !== null && (
                <div
                    className="fixed inset-0 z-[100] bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
                    role="dialog"
                    aria-modal="true"
                    onClick={closeLightbox}
                >
                    <button
                        type="button"
                        onClick={closeLightbox}
                        aria-label="Close lightbox"
                        className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                    >
                        <X className="w-6 h-6" />
                    </button>

                    {filtered.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    showPrev();
                                }}
                                aria-label="Previous item"
                                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                            >
                                <ChevronLeft className="w-6 h-6" />
                            </button>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    showNext();
                                }}
                                aria-label="Next item"
                                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                            >
                                <ChevronRight className="w-6 h-6" />
                            </button>
                        </>
                    )}

                    <div
                        className="max-w-5xl w-full max-h-[88vh] flex flex-col items-center gap-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative w-full flex items-center justify-center max-h-[72vh] overflow-hidden rounded-2xl bg-black/50">
                            {activeItem.media.resourceType === "video" ? (
                                <video
                                    src={activeItem.media.url}
                                    controls
                                    autoPlay
                                    playsInline
                                    className="max-h-[72vh] w-auto max-w-full rounded-2xl"
                                />
                            ) : (
                                <img
                                    src={activeItem.media.url}
                                    alt={activeItem.title}
                                    className="max-h-[72vh] w-auto max-w-full object-contain rounded-2xl"
                                />
                            )}
                        </div>
                        <div className="text-center max-w-2xl px-2">
                            <span className="inline-block px-3 py-0.5 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30 text-xs font-semibold mb-2">
                                {activeItem.category} • {lightboxIdx + 1} / {filtered.length}
                            </span>
                            <h3 className="text-white font-bold text-lg sm:text-xl">
                                {activeItem.title}
                            </h3>
                            {activeItem.caption && (
                                <p className="text-slate-300 text-sm mt-1 leading-relaxed">
                                    {activeItem.caption}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
