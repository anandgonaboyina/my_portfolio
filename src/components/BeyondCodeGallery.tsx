"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Pin, Play, X } from "lucide-react";
import { GALLERY_CATEGORIES, type GalleryItemDTO } from "@/lib/types";

export default function BeyondCodeGallery({
    items,
    compact = false,
}: {
    items: GalleryItemDTO[];
    compact?: boolean;
}) {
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
            <p className="text-center w-full text-slate-400 py-10 text-sm">
                No moments uploaded yet.
            </p>
        );
    }

    const activeItem = lightboxIdx !== null ? filtered[lightboxIdx] : null;

    const lightboxNode =
        activeItem && lightboxIdx !== null && typeof document !== "undefined"
            ? createPortal(
                  <div
                      className="fixed inset-0 z-[9999] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
                      role="dialog"
                      aria-modal="true"
                      onClick={closeLightbox}
                  >
                      <button
                          type="button"
                          onClick={(e) => {
                              e.stopPropagation();
                              closeLightbox();
                          }}
                          aria-label="Close lightbox"
                          className="fixed top-4 right-4 z-[10000] p-2.5 sm:p-3 rounded-full bg-white/15 text-white hover:bg-white/25 border border-white/20 transition cursor-pointer shadow-lg"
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
                                  className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-[10000] p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25 border border-white/20 transition cursor-pointer"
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
                                  className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-[10000] p-2.5 rounded-full bg-white/15 text-white hover:bg-white/25 border border-white/20 transition cursor-pointer"
                              >
                                  <ChevronRight className="w-6 h-6" />
                              </button>
                          </>
                      )}

                      <div
                          className="max-w-5xl w-full max-h-[88vh] flex flex-col items-center gap-4 pt-10 sm:pt-4"
                          onClick={(e) => e.stopPropagation()}
                      >
                          <div className="relative w-full flex items-center justify-center max-h-[70vh] overflow-hidden rounded-2xl bg-slate-900 border border-slate-800">
                              {activeItem.media.resourceType === "video" ? (
                                  <video
                                      src={activeItem.media.url}
                                      controls
                                      autoPlay
                                      playsInline
                                      className="max-h-[70vh] w-auto max-w-full rounded-2xl"
                                  />
                              ) : (
                                  <img
                                      src={activeItem.media.url}
                                      alt={activeItem.title}
                                      className="max-h-[70vh] w-auto max-w-full object-contain rounded-2xl"
                                  />
                              )}
                          </div>
                          <div className="text-center max-w-2xl px-2">
                              <span className="inline-block px-3 py-0.5 rounded-full bg-sky-500/20 text-sky-200 border border-sky-400/30 text-xs font-semibold mb-2">
                                  {activeItem.category} • {lightboxIdx + 1} / {filtered.length}
                              </span>
                              <h3 className="text-white font-bold text-base sm:text-xl">
                                  {activeItem.title}
                              </h3>
                              {activeItem.caption && (
                                  <p className="text-slate-300 text-xs sm:text-sm mt-1 leading-relaxed">
                                      {activeItem.caption}
                                  </p>
                              )}
                          </div>
                      </div>
                  </div>,
                  document.body
              )
            : null;

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* Category Filter Pills */}
            {availableCategories.length > 1 && (
                <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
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
                                className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                                    active
                                        ? "bg-sky-500 text-white border-sky-400 shadow-sm shadow-sky-500/25"
                                        : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white"
                                }`}
                            >
                                {tab}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* True Snake / Masonry Grid with crisp dark borders */}
            <div
                className={`masonry-grid ${
                    compact ? "columns-2" : "columns-2 sm:columns-3 lg:columns-4"
                }`}
            >
                {filtered.map((item, idx) => (
                    <button
                        key={item.id || idx}
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="gallery-card break-inside-avoid mb-2.5 sm:mb-3.5 w-full block text-left relative rounded-xl sm:rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/60 hover:border-slate-600/80 shadow-sm hover:shadow-xl transition-all duration-300 group cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500"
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
                                <span className="absolute top-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-950/75 text-white flex items-center justify-center backdrop-blur-sm border border-white/20">
                                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                                </span>
                            </div>
                        ) : (
                            <img
                                src={item.media.url}
                                alt={item.title}
                                loading="lazy"
                                className="w-full h-auto block transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                        )}

                        {/* Top badges: Category + optional Pin */}
                        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
                            <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-slate-950/75 text-slate-100 text-[9px] sm:text-[10px] font-semibold backdrop-blur-sm border border-white/15 truncate">
                                {item.category}
                            </span>
                            {item.pinned && (
                                <span className="p-1 sm:px-1.5 sm:py-0.5 rounded-full bg-amber-400/95 text-slate-950 text-[9px] font-bold inline-flex items-center gap-0.5 flex-shrink-0">
                                    <Pin className="w-2.5 h-2.5 fill-current" />
                                    <span className="hidden sm:inline">Pin</span>
                                </span>
                            )}
                        </div>

                        {/* Always-visible clean bottom gradient caption bar */}
                        <div className="gallery-card-overlay absolute inset-x-0 bottom-0 pt-7 pb-2 px-2 sm:pt-9 sm:pb-2.5 sm:px-3 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent text-white">
                            <div className="gallery-card-caption">
                                <h3 className="text-[11px] sm:text-xs font-bold leading-snug line-clamp-2">
                                    {item.title}
                                </h3>
                                {item.caption && (
                                    <p className="hidden sm:block text-[10px] text-slate-200 mt-0.5 line-clamp-2 leading-relaxed">
                                        {item.caption}
                                    </p>
                                )}
                            </div>
                        </div>
                    </button>
                ))}
            </div>

            {lightboxNode}
        </div>
    );
}
