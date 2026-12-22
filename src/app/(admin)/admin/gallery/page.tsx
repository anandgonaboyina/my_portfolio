"use client";

import { useCallback, useEffect, useState } from "react";
import {
    ArrowDown,
    ArrowUp,
    FileJson,
    Film,
    Loader2,
    Pencil,
    Pin,
    Plus,
    Trash2,
    X,
} from "lucide-react";
import {
    GALLERY_CATEGORIES,
    type GalleryCategory,
    type GalleryItemDTO,
    type ProjectMediaDTO,
} from "@/lib/types";
import { galleryImportSchema, SCHEMA_TEMPLATES } from "@/lib/validation";
import MediaUploader from "@/components/admin/MediaUploader";
import JsonImportModal from "@/components/admin/JsonImportModal";
import ConfirmModal from "@/components/admin/ConfirmModal";
import { useToast } from "@/components/admin/Toast";

type GalleryForm = {
    title: string;
    caption: string;
    category: GalleryCategory;
    pinned: boolean;
    order: number;
    media: ProjectMediaDTO[];
};

const EMPTY_GALLERY: GalleryForm = {
    title: "",
    caption: "",
    category: "Hardware/IoT",
    pinned: false,
    order: 0,
    media: [],
};

export default function AdminGalleryPage() {
    const toast = useToast();
    const [items, setItems] = useState<GalleryItemDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<GalleryForm>(EMPTY_GALLERY);
    const [savedPublicIds, setSavedPublicIds] = useState<Set<string>>(new Set());
    const [sessionUploads, setSessionUploads] = useState<
        Array<{ publicId: string; resourceType: "image" | "video" }>
    >([]);
    const [showImport, setShowImport] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<GalleryItemDTO | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const fetchGallery = useCallback(async () => {
        try {
            const res = await fetch("/api/gallery");
            if (!res.ok) throw new Error("Failed to load gallery items.");
            const data: GalleryItemDTO[] = await res.json();
            setItems(data);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to load gallery.");
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        let active = true;
        fetch("/api/gallery")
            .then(async (res) => {
                if (!res.ok) throw new Error("Failed to load gallery items.");
                const data: GalleryItemDTO[] = await res.json();
                if (active) setItems(data);
            })
            .catch((err) => {
                if (active) toast.error(err instanceof Error ? err.message : "Failed to load gallery.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [toast]);

    const deleteUncommittedUploads = async () => {
        const toPurge = sessionUploads.filter((u) => !savedPublicIds.has(u.publicId));
        if (toPurge.length === 0) return;
        await Promise.allSettled(
            toPurge.map((u) =>
                fetch("/api/upload", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(u),
                })
            )
        );
    };

    const handleImmediateRemoveSessionUpload = async (
        publicId: string,
        resourceType: "image" | "video"
    ) => {
        setSessionUploads((prev) => prev.filter((item) => item.publicId !== publicId));
        await fetch("/api/upload", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ publicId, resourceType }),
        }).catch(() => {});
    };

    const resetForm = async (purgeOrphans = false) => {
        if (purgeOrphans) await deleteUncommittedUploads();
        setEditingId(null);
        setForm({ ...EMPTY_GALLERY, order: items.length + 1 });
        setSavedPublicIds(new Set());
        setSessionUploads([]);
    };

    const handleEdit = (item: GalleryItemDTO) => {
        setEditingId(item.id);
        setForm({
            title: item.title,
            caption: item.caption || "",
            category: item.category,
            pinned: Boolean(item.pinned),
            order: item.order ?? 0,
            media: item.media?.url
                ? [
                      {
                          url: item.media.url,
                          publicId: item.media.publicId,
                          resourceType: item.media.resourceType,
                          caption: item.caption || "",
                          isCover: true,
                          width: item.media.width,
                          height: item.media.height,
                          aspectRatio: item.media.aspectRatio,
                      },
                  ]
                : [],
        });
        setSavedPublicIds(new Set(item.media?.publicId ? [item.media.publicId] : []));
        setSessionUploads([]);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (form.media.length === 0) {
            toast.error("Please upload a photo or video first.");
            return;
        }
        const m = form.media[0];
        setSaving(true);
        try {
            const payload = {
                title: form.title.trim(),
                caption: form.caption.trim(),
                category: form.category,
                pinned: form.pinned,
                order: Number(form.order) || 0,
                media: {
                    url: m.url,
                    publicId: m.publicId || "",
                    resourceType: m.resourceType || "image",
                    width: m.width || 0,
                    height: m.height || 0,
                    aspectRatio: m.aspectRatio || "4 / 3",
                },
            };

            const url = editingId ? `/api/gallery/${editingId}` : "/api/gallery";
            const method = editingId ? "PUT" : "POST";
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to save gallery item.");

            toast.success(editingId ? "Gallery item updated!" : "Added to Beyond Code!");
            await resetForm(false);
            await fetchGallery();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Save failed.");
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/gallery/${deleteTarget.id}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Failed to delete gallery item.");
            toast.success("Gallery item and Cloudinary asset deleted.");
            if (editingId === deleteTarget.id) await resetForm(false);
            setDeleteTarget(null);
            await fetchGallery();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Delete failed.");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleTogglePinned = async (item: GalleryItemDTO) => {
        try {
            const res = await fetch(`/api/gallery/${item.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ pinned: !item.pinned }),
            });
            if (!res.ok) throw new Error("Update failed");
            toast.success(item.pinned ? "Unpinned from Home." : "Pinned to Home!");
            await fetchGallery();
        } catch {
            toast.error("Failed to update pinned flag.");
        }
    };

    const handleReorder = async (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= items.length) return;
        const copy = [...items];
        const [moved] = copy.splice(index, 1);
        copy.splice(targetIndex, 0, moved);
        const reordered = copy.map((item, idx) => ({ ...item, order: idx + 1 }));
        setItems(reordered);

        try {
            const res = await fetch("/api/gallery/reorder", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    items: reordered.map((g) => ({ id: g.id, order: g.order })),
                }),
            });
            if (!res.ok) throw new Error("Reorder failed");
            toast.success("Gallery order saved.");
        } catch {
            toast.error("Failed to reorder gallery.");
            void fetchGallery();
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                        Beyond Code Gallery
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Photos & videos preserve their natural aspect ratio in the responsive masonry grid.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowImport(true)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 transition cursor-pointer"
                >
                    <FileJson className="w-4 h-4 text-purple-400" />
                    Import from JSON
                </button>
            </div>

            <form
                onSubmit={handleSubmit}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5"
            >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="font-bold text-slate-900 flex items-center gap-2">
                        {editingId ? <Pencil className="w-4 h-4 text-purple-600" /> : <Plus className="w-4 h-4 text-purple-600" />}
                        {editingId ? "Edit Gallery Item" : "Add Gallery Item"}
                    </h2>
                    {editingId && (
                        <button
                            type="button"
                            onClick={() => void resetForm(true)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" /> Cancel
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-6">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                            Title *
                        </label>
                        <input
                            required
                            type="text"
                            value={form.title}
                            onChange={(e) => setForm({ ...form, title: e.target.value })}
                            placeholder="Modding micro-USB to Type-C"
                            className="w-full p-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                    <div className="md:col-span-4">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                            Category *
                        </label>
                        <select
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value as GalleryCategory })}
                            className="w-full p-3 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        >
                            {GALLERY_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                            Order
                        </label>
                        <input
                            type="number"
                            value={form.order}
                            onChange={(e) => setForm({ ...form, order: parseInt(e.target.value || "0", 10) })}
                            className="w-full p-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Caption / Description (always visible on mobile!)
                    </label>
                    <textarea
                        rows={2}
                        value={form.caption}
                        onChange={(e) => setForm({ ...form, caption: e.target.value })}
                        placeholder="Short story behind this build, setup, edit, or moment..."
                        className="w-full p-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                    />
                </div>

                <label className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer w-full sm:w-fit">
                    <input
                        type="checkbox"
                        checked={form.pinned}
                        onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
                        className="w-4 h-4 accent-amber-500"
                    />
                    <span className="text-sm font-bold text-slate-800 inline-flex items-center gap-1.5">
                        <Pin className="w-4 h-4 text-amber-500" /> Pin to Home Beyond Code
                    </span>
                </label>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                        Photo or Video * (stored in portfolio/gallery/ or portfolio/videos/)
                    </label>
                    <MediaUploader
                        items={form.media}
                        onChange={(media) => setForm({ ...form, media })}
                        target="gallery"
                        multiple={false}
                        allowVideo
                        savedPublicIds={savedPublicIds}
                        onTrackSessionUpload={(asset) => setSessionUploads((prev) => [...prev, asset])}
                        onImmediateRemoveSessionUpload={handleImmediateRemoveSessionUpload}
                    />
                </div>

                <div className="sticky bottom-3 z-20 flex items-center justify-end gap-2 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-2.5 shadow-md">
                    {editingId && (
                        <button
                            type="button"
                            onClick={() => void resetForm(true)}
                            className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm hover:bg-slate-200 transition cursor-pointer"
                        >
                            Cancel
                        </button>
                    )}
                    <button
                        disabled={saving}
                        type="submit"
                        className="px-5 py-2 rounded-lg bg-blue-600 text-white font-bold text-xs sm:text-sm hover:bg-blue-700 transition inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                        {editingId ? "Update Item" : "Publish to Gallery"}
                    </button>
                </div>
            </form>

            {/* Gallery List */}
            <section className="space-y-4">
                <h2 className="text-xl font-extrabold text-slate-900">
                    Gallery Items ({items.length})
                </h2>

                {loading ? (
                    <div className="py-12 flex items-center justify-center text-slate-500 gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" /> Loading gallery...
                    </div>
                ) : items.length === 0 ? (
                    <div className="p-10 text-center bg-white border border-dashed border-slate-300 rounded-2xl text-slate-500">
                        No gallery items yet. Upload a photo or video above.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {items.map((item, idx) => (
                            <div
                                key={item.id}
                                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col"
                            >
                                <div className="relative h-48 bg-slate-900 flex items-center justify-center overflow-hidden">
                                    {item.media.resourceType === "video" ? (
                                        <video
                                            src={item.media.url}
                                            className="w-full h-full object-cover"
                                            muted
                                            preload="metadata"
                                        />
                                    ) : (
                                        <img
                                            src={item.media.url}
                                            alt={item.title}
                                            className="w-full h-full object-cover"
                                        />
                                    )}
                                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-slate-950/75 text-white text-[10px] font-bold backdrop-blur-sm">
                                        {item.category}
                                    </span>
                                    {item.pinned && (
                                        <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold inline-flex items-center gap-1 shadow">
                                            <Pin className="w-3 h-3 fill-current" /> Pinned
                                        </span>
                                    )}
                                    {item.media.resourceType === "video" && (
                                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-bold inline-flex items-center gap-1">
                                            <Film className="w-3 h-3" /> Video
                                        </span>
                                    )}
                                </div>

                                <div className="p-4 flex flex-col flex-1 gap-2">
                                    <h3 className="font-bold text-slate-900 leading-snug">{item.title}</h3>
                                    {item.caption && (
                                        <p className="text-xs text-slate-500 line-clamp-2">{item.caption}</p>
                                    )}
                                    <div className="text-[11px] font-mono text-slate-400">
                                        ratio: {item.media.aspectRatio || "auto"}
                                    </div>

                                    <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() => void handleReorder(idx, -1)}
                                                disabled={idx === 0}
                                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                                                title="Move up"
                                            >
                                                <ArrowUp className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void handleReorder(idx, 1)}
                                                disabled={idx === items.length - 1}
                                                className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                                                title="Move down"
                                            >
                                                <ArrowDown className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => void handleTogglePinned(item)}
                                                className={`p-1.5 rounded-lg border transition cursor-pointer ${
                                                    item.pinned
                                                        ? "border-amber-300 bg-amber-50 text-amber-600"
                                                        : "border-slate-200 text-slate-400 hover:text-amber-500"
                                                }`}
                                                title={item.pinned ? "Unpin from Home" : "Pin to Home"}
                                            >
                                                <Pin className={`w-3.5 h-3.5 ${item.pinned ? "fill-current" : ""}`} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleEdit(item)}
                                                className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                <Pencil className="w-3 h-3" /> Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDeleteTarget(item)}
                                                className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                                            >
                                                <Trash2 className="w-3 h-3" /> Delete
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <JsonImportModal
                open={showImport}
                title="Import Gallery Metadata from JSON"
                description="Copy the schema template, fill title/caption/category with AI, then upload the photo or video manually inside the form."
                template={SCHEMA_TEMPLATES.gallery}
                schema={galleryImportSchema}
                existingPreview={
                    editingId
                        ? {
                              title: form.title,
                              caption: form.caption,
                              category: form.category,
                              pinned: form.pinned,
                              order: form.order,
                          }
                        : null
                }
                onClose={() => setShowImport(false)}
                onPopulate={(data) => {
                    setForm((prev) => ({
                        ...prev,
                        title: data.title,
                        caption: data.caption,
                        category: data.category,
                        pinned: Boolean(data.pinned),
                        order: data.order,
                    }));
                    toast.info("Gallery fields populated! Now upload your photo or video manually.");
                }}
            />

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Gallery Item?"
                description={`"${deleteTarget?.title}" and its Cloudinary ${deleteTarget?.media.resourceType || "media"} will be permanently deleted.`}
                isLoading={isDeleting}
                onConfirm={() => void handleConfirmDelete()}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    );
}
