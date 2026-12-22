"use client";

import { useCallback, useEffect, useState } from "react";
import {
    ArrowDown,
    ArrowUp,
    FileJson,
    Loader2,
    Pencil,
    Plus,
    Trash2,
    X,
} from "lucide-react";
import { SKILL_CATEGORIES, type SkillCategory, type SkillDTO } from "@/lib/types";
import { SCHEMA_TEMPLATES, skillImportSchema } from "@/lib/validation";
import JsonImportModal from "@/components/admin/JsonImportModal";
import ConfirmModal from "@/components/admin/ConfirmModal";
import { useToast } from "@/components/admin/Toast";

type SkillForm = {
    name: string;
    category: SkillCategory;
    iconKey: string;
    logoUrl: string;
    proficiency: number;
    order: number;
};

const EMPTY_SKILL: SkillForm = {
    name: "",
    category: "Frontend",
    iconKey: "",
    logoUrl: "",
    proficiency: 80,
    order: 0,
};

export default function AdminSkillsPage() {
    const toast = useToast();
    const [skills, setSkills] = useState<SkillDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<SkillForm>(EMPTY_SKILL);
    const [showImport, setShowImport] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<SkillDTO | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const fetchSkills = useCallback(async () => {
        try {
            const res = await fetch("/api/skills");
            if (!res.ok) throw new Error("Failed to load skills.");
            const data: SkillDTO[] = await res.json();
            setSkills(data);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to load skills.");
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        let active = true;
        fetch("/api/skills")
            .then(async (res) => {
                if (!res.ok) throw new Error("Failed to load skills.");
                const data: SkillDTO[] = await res.json();
                if (active) setSkills(data);
            })
            .catch((err) => {
                if (active) toast.error(err instanceof Error ? err.message : "Failed to load skills.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [toast]);

    const resetForm = () => {
        setEditingId(null);
        setForm({ ...EMPTY_SKILL, order: skills.length + 1 });
    };

    const handleEdit = (skill: SkillDTO) => {
        setEditingId(skill.id);
        setForm({
            name: skill.name,
            category: skill.category,
            iconKey: skill.iconKey || "",
            logoUrl: skill.logoUrl || "",
            proficiency: skill.proficiency ?? 80,
            order: skill.order ?? 0,
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const url = editingId ? `/api/skills/${editingId}` : "/api/skills";
            const method = editingId ? "PUT" : "POST";
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to save skill.");

            toast.success(editingId ? "Skill updated!" : "Skill added!");
            resetForm();
            await fetchSkills();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to save skill.");
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/skills/${deleteTarget.id}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Failed to delete skill.");
            toast.success("Skill deleted.");
            if (editingId === deleteTarget.id) resetForm();
            setDeleteTarget(null);
            await fetchSkills();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Delete failed.");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleReorder = async (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= skills.length) return;
        const copy = [...skills];
        const [moved] = copy.splice(index, 1);
        copy.splice(targetIndex, 0, moved);
        const reordered = copy.map((item, idx) => ({ ...item, order: idx + 1 }));
        setSkills(reordered);

        try {
            const res = await fetch("/api/skills/reorder", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    items: reordered.map((s) => ({ id: s.id, order: s.order })),
                }),
            });
            if (!res.ok) throw new Error("Reorder failed");
            toast.success("Skill order saved.");
        } catch {
            toast.error("Failed to reorder skills.");
            void fetchSkills();
        }
    };

    const handleDirectSaveJson = async (data: ReturnType<typeof skillImportSchema.parse>) => {
        const res = await fetch("/api/skills", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
        });
        const body = await res.json();
        if (!res.ok) {
            toast.error(body.error || "Failed to save imported skill.");
            throw new Error(body.error);
        }
        toast.success(`Skill "${data.name}" saved!`);
        await fetchSkills();
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                        Tech Stack & Skills
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Organized across Languages, Frontend, Backend & DB, Hardware & IoT, and Tools & Creative.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowImport(true)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 transition cursor-pointer"
                >
                    <FileJson className="w-4 h-4 text-emerald-400" />
                    Import from JSON
                </button>
            </div>

            <form
                onSubmit={handleSubmit}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
            >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h2 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                        {editingId ? <Pencil className="w-4 h-4 text-emerald-600" /> : <Plus className="w-4 h-4 text-emerald-600" />}
                        {editingId ? "Edit Skill" : "Add New Skill"}
                    </h2>
                    {editingId && (
                        <button
                            type="button"
                            onClick={resetForm}
                            className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" /> Cancel
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Skill Name *
                        </label>
                        <input
                            required
                            type="text"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            placeholder="React.js"
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Category *
                        </label>
                        <select
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value as SkillCategory })}
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        >
                            {SKILL_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-7">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Logo SVG / PNG URL
                        </label>
                        <input
                            type="text"
                            value={form.logoUrl}
                            onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                            placeholder="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/..."
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                    <div className="md:col-span-3">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Icon Key
                        </label>
                        <input
                            type="text"
                            value={form.iconKey}
                            onChange={(e) => setForm({ ...form, iconKey: e.target.value })}
                            placeholder="react, esp32..."
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Order
                        </label>
                        <input
                            type="number"
                            value={form.order}
                            onChange={(e) => setForm({ ...form, order: parseInt(e.target.value || "0", 10) })}
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                </div>

                {/* Sticky Save / Cancel bar */}
                <div className="sticky bottom-3 z-20 flex items-center justify-end gap-2 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-2.5 shadow-md">
                    {editingId && (
                        <button
                            type="button"
                            onClick={resetForm}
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
                        {editingId ? "Update Skill" : "Add Skill"}
                    </button>
                </div>
            </form>

            {/* Compact Skills Grid */}
            <section className="space-y-3">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                    Existing Skills ({skills.length})
                </h2>

                {loading ? (
                    <div className="py-10 flex items-center justify-center text-slate-500 gap-2 text-sm">
                        <Loader2 className="w-4 h-4 animate-spin" /> Loading skills...
                    </div>
                ) : skills.length === 0 ? (
                    <div className="p-8 text-center bg-white border border-dashed border-slate-300 rounded-2xl text-slate-500 text-sm">
                        No skills found. Add one above or import from JSON.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
                        {skills.map((skill, idx) => (
                            <div
                                key={skill.id}
                                className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex items-center gap-2.5"
                            >
                                <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center p-1.5 flex-shrink-0">
                                    {skill.logoUrl ? (
                                        <img
                                            src={skill.logoUrl}
                                            alt={skill.name}
                                            className="w-5 h-5 object-contain"
                                        />
                                    ) : (
                                        <span className="font-extrabold text-blue-600 text-xs">
                                            {skill.name.charAt(0)}
                                        </span>
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h3 className="font-bold text-slate-900 text-sm truncate leading-tight">
                                        {skill.name}
                                    </h3>
                                    <p className="text-[11px] text-slate-500 truncate">{skill.category}</p>
                                </div>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => void handleReorder(idx, -1)}
                                        disabled={idx === 0}
                                        className="p-1 rounded-md border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                                        title="Move up"
                                    >
                                        <ArrowUp className="w-3 h-3" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void handleReorder(idx, 1)}
                                        disabled={idx === skills.length - 1}
                                        className="p-1 rounded-md border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                                        title="Move down"
                                    >
                                        <ArrowDown className="w-3 h-3" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleEdit(skill)}
                                        className="p-1.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                                        title="Edit skill"
                                    >
                                        <Pencil className="w-3 h-3" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDeleteTarget(skill)}
                                        className="p-1.5 rounded-md bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                        title="Delete skill"
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <JsonImportModal
                open={showImport}
                title="Import Skill from JSON"
                template={SCHEMA_TEMPLATES.skill}
                schema={skillImportSchema}
                existingPreview={editingId ? form : null}
                allowDirectSave
                directSaveLabel="Direct Save to DB"
                onClose={() => setShowImport(false)}
                onPopulate={(data) => {
                    setForm({
                        name: data.name,
                        category: data.category,
                        iconKey: data.iconKey || "",
                        logoUrl: data.logoUrl || "",
                        proficiency: data.proficiency,
                        order: data.order,
                    });
                    toast.info("Skill form populated from JSON.");
                }}
                onDirectSave={handleDirectSaveJson}
            />

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Skill?"
                description={`Remove "${deleteTarget?.name}" from your tech stack? If it uses a Cloudinary-hosted icon, it will also be deleted.`}
                isLoading={isDeleting}
                onConfirm={() => void handleConfirmDelete()}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    );
}
