"use client";

import { useRef, useState } from "react";
import {
    UploadCloud,
    Trash2,
    Star,
    ArrowLeft,
    ArrowRight,
    Loader2,
    Film,
} from "lucide-react";
import type { ProjectMediaDTO } from "@/lib/types";
import { useToast } from "./Toast";

interface MediaUploaderProps {
    items: ProjectMediaDTO[];
    onChange: (items: ProjectMediaDTO[]) => void;
    target: "project" | "gallery" | "profile" | "skill";
    slug?: string;
    multiple?: boolean;
    allowVideo?: boolean;
    onTrackSessionUpload?: (asset: { publicId: string; resourceType: "image" | "video" }) => void;
    onImmediateRemoveSessionUpload?: (publicId: string, resourceType: "image" | "video") => Promise<void>;
    savedPublicIds?: Set<string>;
}

const MAX_IMAGE_MB = 10;
const MAX_VIDEO_MB = 60;

export default function MediaUploader({
    items,
    onChange,
    target,
    slug,
    multiple = true,
    allowVideo = true,
    onTrackSessionUpload,
    onImmediateRemoveSessionUpload,
    savedPublicIds,
}: MediaUploaderProps) {
    const toast = useToast();
    const inputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [uploadStatus, setUploadStatus] = useState("");

    const accept = allowVideo
        ? "image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
        : "image/jpeg,image/png,image/webp,image/gif,image/avif";

    const processFiles = async (fileList: FileList | File[]) => {
        const files = Array.from(fileList);
        if (files.length === 0) return;

        // Validate client-side before hitting server
        for (const file of files) {
            const isVideo = file.type.startsWith("video/");
            const isImage = file.type.startsWith("image/");
            if (!isImage && (!isVideo || !allowVideo)) {
                toast.error(`Unsupported file type: ${file.name}`);
                return;
            }
            const limitMb = isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB;
            if (file.size > limitMb * 1024 * 1024) {
                toast.error(`${file.name} exceeds ${limitMb} MB limit.`);
                return;
            }
        }

        const toUpload = multiple ? files : [files[0]];
        setIsUploading(true);
        const added: ProjectMediaDTO[] = [];

        try {
            for (let i = 0; i < toUpload.length; i++) {
                const file = toUpload[i];
                setUploadStatus(`Uploading ${i + 1} of ${toUpload.length}: ${file.name}`);

                const fd = new FormData();
                fd.append("file", file);
                fd.append("target", target);
                if (slug) fd.append("slug", slug);

                const res = await fetch("/api/upload", { method: "POST", body: fd });
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data.error || `Failed to upload ${file.name}`);
                }

                const newAsset: ProjectMediaDTO = {
                    url: data.url,
                    publicId: data.publicId,
                    resourceType: data.resourceType === "video" ? "video" : "image",
                    caption: "",
                    isCover: false,
                    width: data.width,
                    height: data.height,
                    aspectRatio: data.aspectRatio,
                };
                added.push(newAsset);
                if (onTrackSessionUpload && data.publicId) {
                    onTrackSessionUpload({
                        publicId: data.publicId,
                        resourceType: newAsset.resourceType,
                    });
                }
            }

            if (multiple) {
                const next = [...items, ...added];
                if (!next.some((m) => m.isCover) && next.length > 0) {
                    next[0] = { ...next[0], isCover: true };
                }
                onChange(next);
            } else {
                // Single mode: mark the new asset as cover
                const previous = items[0];
                if (
                    previous?.publicId &&
                    savedPublicIds &&
                    !savedPublicIds.has(previous.publicId) &&
                    onImmediateRemoveSessionUpload
                ) {
                    await onImmediateRemoveSessionUpload(previous.publicId, previous.resourceType);
                }
                onChange([{ ...added[0], isCover: true }]);
            }

            toast.success(
                added.length === 1
                    ? "Media uploaded to Cloudinary!"
                    : `${added.length} files uploaded to Cloudinary!`
            );
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Upload failed.");
        } finally {
            setIsUploading(false);
            setUploadStatus("");
            if (inputRef.current) inputRef.current.value = "";
        }
    };

    const handleSetCover = (idx: number) => {
        onChange(items.map((item, i) => ({ ...item, isCover: i === idx })));
    };

    const handleCaptionChange = (idx: number, caption: string) => {
        onChange(items.map((item, i) => (i === idx ? { ...item, caption } : item)));
    };

    const handleMove = (idx: number, direction: -1 | 1) => {
        const targetIdx = idx + direction;
        if (targetIdx < 0 || targetIdx >= items.length) return;
        const copy = [...items];
        const [moved] = copy.splice(idx, 1);
        copy.splice(targetIdx, 0, moved);
        onChange(copy);
    };

    const handleRemove = async (idx: number) => {
        const removed = items[idx];
        const next = items.filter((_, i) => i !== idx);
        if (next.length > 0 && !next.some((m) => m.isCover)) {
            next[0] = { ...next[0], isCover: true };
        }
        onChange(next);

        // If this was freshly uploaded in the current session (not yet saved to DB), purge from Cloudinary immediately
        if (
            removed?.publicId &&
            savedPublicIds &&
            !savedPublicIds.has(removed.publicId) &&
            onImmediateRemoveSessionUpload
        ) {
            await onImmediateRemoveSessionUpload(removed.publicId, removed.resourceType);
        }
    };

    return (
        <div className="space-y-4">
            {/* Dropzone */}
            <div
                onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    void processFiles(e.dataTransfer.files);
                }}
                onClick={() => !isUploading && inputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition cursor-pointer ${
                    isDragging
                        ? "border-blue-500 bg-blue-50/70"
                        : "border-gray-300 hover:border-blue-400 bg-slate-50/60 hover:bg-blue-50/30"
                } ${isUploading ? "pointer-events-none opacity-80" : ""}`}
            >
                <input
                    ref={inputRef}
                    type="file"
                    accept={accept}
                    multiple={multiple}
                    onChange={(e) => e.target.files && void processFiles(e.target.files)}
                    className="hidden"
                />
                <div className="flex flex-col items-center gap-2">
                    {isUploading ? (
                        <>
                            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                            <p className="text-sm font-semibold text-blue-700">{uploadStatus || "Uploading..."}</p>
                        </>
                    ) : (
                        <>
                            <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                                <UploadCloud className="w-6 h-6" />
                            </div>
                            <p className="text-sm font-bold text-gray-800">
                                {multiple
                                    ? "Drop images or videos here, or click to browse"
                                    : "Drop an image or video here, or click to upload"}
                            </p>
                            <p className="text-xs text-gray-500">
                                Images up to {MAX_IMAGE_MB} MB (JPG, PNG, WebP, GIF, AVIF)
                                {allowVideo && ` • Videos up to ${MAX_VIDEO_MB} MB (MP4, WebM, MOV)`}
                            </p>
                        </>
                    )}
                </div>
            </div>

            {/* Uploaded Media Grid */}
            {items.length > 0 && (
                <div className={`grid gap-3 ${multiple ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
                    {items.map((item, idx) => (
                        <div
                            key={`${item.publicId || item.url}-${idx}`}
                            className={`rounded-xl border overflow-hidden bg-white shadow-sm flex flex-col ${
                                item.isCover ? "border-blue-500 ring-2 ring-blue-500/20" : "border-gray-200"
                            }`}
                        >
                            <div className="relative h-40 bg-slate-900 flex items-center justify-center overflow-hidden">
                                {item.resourceType === "video" ? (
                                    <video
                                        src={item.url}
                                        className="w-full h-full object-contain"
                                        controls
                                        preload="metadata"
                                    />
                                ) : (
                                    <img
                                        src={item.url}
                                        alt={item.caption || `Media ${idx + 1}`}
                                        className="w-full h-full object-contain"
                                    />
                                )}

                                <div className="absolute top-2 left-2 flex items-center gap-1.5">
                                    {item.isCover && multiple && (
                                        <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold inline-flex items-center gap-1 shadow">
                                            <Star className="w-3 h-3 fill-current" /> Cover
                                        </span>
                                    )}
                                    {item.resourceType === "video" && (
                                        <span className="px-2 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-bold inline-flex items-center gap-1 shadow">
                                            <Film className="w-3 h-3" /> Video
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="p-3 space-y-2.5">
                                {multiple && (
                                    <input
                                        type="text"
                                        value={item.caption}
                                        onChange={(e) => handleCaptionChange(idx, e.target.value)}
                                        placeholder="Optional caption for this photo/video..."
                                        className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                                    />
                                )}

                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1">
                                        {multiple && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => handleMove(idx, -1)}
                                                    disabled={idx === 0}
                                                    className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-30 transition"
                                                    title="Move left"
                                                >
                                                    <ArrowLeft className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleMove(idx, 1)}
                                                    disabled={idx === items.length - 1}
                                                    className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-30 transition"
                                                    title="Move right"
                                                >
                                                    <ArrowRight className="w-3.5 h-3.5" />
                                                </button>
                                                {!item.isCover && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSetCover(idx)}
                                                        className="px-2 py-1 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold inline-flex items-center gap-1 transition"
                                                    >
                                                        <Star className="w-3 h-3" /> Set Cover
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => void handleRemove(idx)}
                                        className="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-[11px] font-semibold inline-flex items-center gap-1 transition"
                                        title="Remove media (deleted from Cloudinary on save)"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" /> Remove
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
