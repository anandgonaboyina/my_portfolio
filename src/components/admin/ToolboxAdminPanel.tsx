"use client";

import { useCallback, useEffect, useState } from "react";
import {
    Loader2,
    Pencil,
    Pin,
    Plus,
    Save,
    Trash2,
    Wrench,
    X,
} from "lucide-react";
import {
    TOOLBOX_CATEGORIES,
    TOOLBOX_ORIGINS,
    type ToolboxCategory,
    type ToolboxItemDTO,
    type ToolboxOrigin,
} from "@/lib/types";
import { slugify } from "@/lib/validation";
import ConfirmModal from "./ConfirmModal";
import { useToast } from "./Toast";

type ToolboxForm = {
    title: string;
    slug: string;
    category: ToolboxCategory;
    origin: ToolboxOrigin;
    summary: string;
    codeSnippet: string;
    repoUrl: string;
    downloadUrl: string;
    externalUrl: string;
    tagsText: string;
    pinned: boolean;
    order: number;
};

const EMPTY_FORM: ToolboxForm = {
    title: "",
    slug: "",
    category: "AutoHotkey Scripts",
    origin: "Built by Me",
    summary: "",
    codeSnippet: "",
    repoUrl: "",
    downloadUrl: "",
    externalUrl: "",
    tagsText: "",
    pinned: false,
    order: 0,
};

export default function ToolboxAdminPanel() {
    const toast = useToast();
    const [items, setItems] = useState<ToolboxItemDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<ToolboxForm>(EMPTY_FORM);
    const [deleteTarget, setDeleteTarget] = useState<ToolboxItemDTO | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const refresh = useCallback(async () => {
        const res = await fetch("/api/toolbox", { cache: "no-store" });
        if (res.ok) setItems(await res.json());
    }, []);

    useEffect(() => {
        let active = true;
        fetch("/api/toolbox", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : []))
            .then((data) => {
                if (active) setItems(Array.isArray(data) ? data : []);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const resetForm = () => {
        setEditingId(null);
        setForm({ ...EMPTY_FORM, order: items.length + 1 });
    };

    const handleEdit = (item: ToolboxItemDTO) => {
        setEditingId(item.id);
        setForm({
            title: item.title,
            slug: item.slug,
            category: item.category,
            origin: item.origin,
            summary: item.summary,
            codeSnippet: item.codeSnippet || "",
            repoUrl: item.repoUrl || "",
            downloadUrl: item.downloadUrl || "",
            externalUrl: item.externalUrl || "",
            tagsText: (item.tags || []).join(", "),
            pinned: Boolean(item.pinned),
            order: item.order ?? 0,
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                title: form.title.trim(),
                slug: slugify(form.slug || form.title),
                category: form.category,
                origin: form.origin,
                summary: form.summary.trim(),
                codeSnippet: form.codeSnippet,
                repoUrl: form.repoUrl.trim(),
                downloadUrl: form.downloadUrl.trim(),
                externalUrl: form.externalUrl.trim(),
                tags: form.tagsText
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                pinned: form.pinned,
                order: Number(form.order) || 0,
            };

            const url = editingId ? `/api/toolbox/${editingId}` : "/api/toolbox";
            const method = editingId ? "PUT" : "POST";
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = (await res.json()) as Record<string, unknown>;
            if (!res.ok) throw new Error(String(data.error || "Failed to save toolbox item."));
            toast.success(editingId ? "Toolbox item updated!" : "Toolbox item added!");
            resetForm();
            await refresh();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Save failed.");
        } finally {
            setSaving(false);
        }
    };

    const handleTogglePin = async (item: ToolboxItemDTO) => {
        const res = await fetch(`/api/toolbox/${item.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pinned: !item.pinned }),
        });
        if (res.ok) {
            toast.success(!item.pinned ? "Pinned!" : "Unpinned.");
            await refresh();
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/toolbox/${deleteTarget.id}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Delete failed.");
            toast.success("Toolbox item deleted.");
            if (editingId === deleteTarget.id) resetForm();
            setDeleteTarget(null);
            await refresh();
        } catch {
            toast.error("Failed to delete toolbox item.");
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div className="space-y-5">
            <form
                onSubmit={handleSubmit}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3"
            >
                <div className="flex items-center justify-between gap-2">
                    <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <Wrench className="w-4 h-4 text-emerald-600" />
                        {editingId ? "Edit Toolbox Item" : "Add Public Toolbox Item"}
                    </h2>
                    {editingId && (
                        <button
                            type="button"
                            onClick={resetForm}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" /> Cancel
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                        required
                        type="text"
                        value={form.title}
                        onChange={(e) =>
                            setForm({
                                ...form,
                                title: e.target.value,
                                slug: editingId ? form.slug : slugify(e.target.value),
                            })
                        }
                        placeholder="Tool / Script Title *"
                        className="p-2.5 border border-slate-300 rounded-xl text-sm"
                    />
                    <input
                        type="text"
                        value={form.slug}
                        onChange={(e) => setForm({ ...form, slug: e.target.value })}
                        placeholder="slug (auto-generated)"
                        className="p-2.5 border border-slate-300 rounded-xl text-sm font-mono"
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                        value={form.category}
                        onChange={(e) =>
                            setForm({ ...form, category: e.target.value as ToolboxCategory })
                        }
                        className="p-2.5 border border-slate-300 rounded-xl text-sm bg-white"
                    >
                        {TOOLBOX_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                    <select
                        value={form.origin}
                        onChange={(e) =>
                            setForm({ ...form, origin: e.target.value as ToolboxOrigin })
                        }
                        className="p-2.5 border border-slate-300 rounded-xl text-sm bg-white"
                    >
                        {TOOLBOX_ORIGINS.map((o) => (
                            <option key={o} value={o}>
                                {o}
                            </option>
                        ))}
                    </select>
                    <input
                        type="number"
                        value={form.order}
                        onChange={(e) => setForm({ ...form, order: Number(e.target.value) || 0 })}
                        placeholder="Order"
                        className="p-2.5 border border-slate-300 rounded-xl text-sm"
                    />
                </div>

                <textarea
                    required
                    rows={2}
                    value={form.summary}
                    onChange={(e) => setForm({ ...form, summary: e.target.value })}
                    placeholder="Short description of what this script/tool does *"
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                />

                <textarea
                    rows={4}
                    value={form.codeSnippet}
                    onChange={(e) => setForm({ ...form, codeSnippet: e.target.value })}
                    placeholder="Optional copy-ready code snippet (AutoHotkey, bash, ESP32, JS)..."
                    className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-mono"
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                        type="text"
                        value={form.repoUrl}
                        onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
                        placeholder="GitHub / Repo URL"
                        className="p-2.5 border border-slate-300 rounded-xl text-xs"
                    />
                    <input
                        type="text"
                        value={form.downloadUrl}
                        onChange={(e) => setForm({ ...form, downloadUrl: e.target.value })}
                        placeholder="Direct Download URL"
                        className="p-2.5 border border-slate-300 rounded-xl text-xs"
                    />
                    <input
                        type="text"
                        value={form.externalUrl}
                        onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
                        placeholder="External Link / Store URL"
                        className="p-2.5 border border-slate-300 rounded-xl text-xs"
                    />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[200px]">
                        <input
                            type="text"
                            value={form.tagsText}
                            onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                            placeholder="Tags (comma-separated)"
                            className="flex-1 p-2 border border-slate-300 rounded-xl text-xs"
                        />
                        <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.pinned}
                                onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
                                className="w-4 h-4 accent-amber-500"
                            />
                            <Pin className="w-3.5 h-3.5 text-amber-500" /> Pinned
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-bold hover:bg-emerald-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                        {saving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : editingId ? (
                            <Save className="w-4 h-4" />
                        ) : (
                            <Plus className="w-4 h-4" />
                        )}
                        {editingId ? "Update Item" : "Add to Toolbox"}
                    </button>
                </div>
            </form>

            {loading ? (
                <div className="py-10 text-center text-sm text-slate-500">
                    Loading toolbox items...
                </div>
            ) : items.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-sm text-slate-500">
                    No toolbox items added yet.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {items.map((item) => (
                        <div
                            key={item.id}
                            className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm flex items-start justify-between gap-3"
                        >
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-bold text-slate-900 text-sm truncate">
                                        {item.title}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                                        {item.category}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                        {item.origin === "Built by Me" ? "Built" : "Explored"}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                    {item.summary}
                                </p>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                                <button
                                    type="button"
                                    onClick={() => void handleTogglePin(item)}
                                    className={`p-1.5 rounded-lg cursor-pointer ${
                                        item.pinned
                                            ? "bg-amber-100 text-amber-700"
                                            : "bg-slate-100 text-slate-400 hover:text-amber-600"
                                    }`}
                                    title="Pin / Unpin"
                                >
                                    <Pin className={`w-3.5 h-3.5 ${item.pinned ? "fill-current" : ""}`} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleEdit(item)}
                                    className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                                    title="Edit"
                                >
                                    <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDeleteTarget(item)}
                                    className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                    title="Delete"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Toolbox Item?"
                description={`Remove "${deleteTarget?.title}" from the public Toolbox?`}
                isLoading={isDeleting}
                onConfirm={() => void handleDelete()}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    );
}
