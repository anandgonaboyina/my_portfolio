"use client";

import { useCallback, useEffect, useState } from "react";
import {
    ArrowDown,
    ArrowUp,
    ExternalLink,
    FileJson,
    Loader2,
    Pencil,
    Plus,
    Star,
    Trash2,
    Film,
    Images,
    X,
} from "lucide-react";
import type { ProjectDTO, ProjectMediaDTO } from "@/lib/types";
import { projectImportSchema, SCHEMA_TEMPLATES, slugify } from "@/lib/validation";
import MediaUploader from "@/components/admin/MediaUploader";
import JsonImportModal from "@/components/admin/JsonImportModal";
import ConfirmModal from "@/components/admin/ConfirmModal";
import CollapsibleSection from "@/components/admin/CollapsibleSection";
import { useToast } from "@/components/admin/Toast";

type FormState = {
    title: string;
    slug: string;
    summary: string;
    category: string;
    techStackText: string;
    liveUrl: string;
    repoUrl: string;
    featured: boolean;
    order: number;
    caseStudy: {
        problem: string;
        solution: string;
        architecture: string;
        challenges: string;
        outcomes: string;
        markdown: string;
    };
    media: ProjectMediaDTO[];
};

const EMPTY_FORM: FormState = {
    title: "",
    slug: "",
    summary: "",
    category: "Full-Stack Web",
    techStackText: "",
    liveUrl: "",
    repoUrl: "",
    featured: false,
    order: 0,
    caseStudy: {
        problem: "",
        solution: "",
        architecture: "",
        challenges: "",
        outcomes: "",
        markdown: "",
    },
    media: [],
};

export default function AdminProjectsPage() {
    const toast = useToast();
    const [projects, setProjects] = useState<ProjectDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [savedPublicIds, setSavedPublicIds] = useState<Set<string>>(new Set());
    const [sessionUploads, setSessionUploads] = useState<
        Array<{ publicId: string; resourceType: "image" | "video" }>
    >([]);
    const [showImport, setShowImport] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<ProjectDTO | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const fetchProjects = useCallback(async () => {
        try {
            const res = await fetch("/api/projects");
            if (!res.ok) throw new Error("Failed to load projects.");
            const data: ProjectDTO[] = await res.json();
            setProjects(data);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to load projects.");
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        let active = true;
        fetch("/api/projects")
            .then(async (res) => {
                if (!res.ok) throw new Error("Failed to load projects.");
                const data: ProjectDTO[] = await res.json();
                if (active) setProjects(data);
            })
            .catch((err) => {
                if (active) toast.error(err instanceof Error ? err.message : "Failed to load projects.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [toast]);

    const deleteUncommittedUploads = async () => {
        const uploadsToPurge = sessionUploads.filter((u) => !savedPublicIds.has(u.publicId));
        if (uploadsToPurge.length === 0) return;
        await Promise.allSettled(
            uploadsToPurge.map((u) =>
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
        if (purgeOrphans) {
            await deleteUncommittedUploads();
        }
        setEditingId(null);
        setForm({ ...EMPTY_FORM, order: projects.length + 1 });
        setSavedPublicIds(new Set());
        setSessionUploads([]);
    };

    const handleEdit = (project: ProjectDTO) => {
        setEditingId(project.id);
        setForm({
            title: project.title,
            slug: project.slug,
            summary: project.summary,
            category: project.category || "Full-Stack Web",
            techStackText: (project.techStack || []).join(", "),
            liveUrl: project.liveUrl || "",
            repoUrl: project.repoUrl || "",
            featured: Boolean(project.featured),
            order: project.order ?? 0,
            caseStudy: {
                problem: project.caseStudy?.problem || "",
                solution: project.caseStudy?.solution || "",
                architecture: project.caseStudy?.architecture || "",
                challenges: project.caseStudy?.challenges || "",
                outcomes: project.caseStudy?.outcomes || "",
                markdown: project.caseStudy?.markdown || "",
            },
            media: project.media || [],
        });
        setSavedPublicIds(new Set((project.media || []).map((m) => m.publicId).filter(Boolean)));
        setSessionUploads([]);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const buildPayload = (state: FormState) => ({
        title: state.title.trim(),
        slug: slugify(state.slug || state.title),
        summary: state.summary.trim(),
        category: state.category.trim() || "Full-Stack Web",
        techStack: state.techStackText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        liveUrl: state.liveUrl.trim(),
        repoUrl: state.repoUrl.trim(),
        featured: state.featured,
        order: Number(state.order) || 0,
        caseStudy: state.caseStudy,
        media: state.media,
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = buildPayload(form);
            const url = editingId ? `/api/projects/${editingId}` : "/api/projects";
            const method = editingId ? "PUT" : "POST";
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to save project.");

            toast.success(editingId ? "Project updated!" : "Project published!");
            await resetForm(false);
            await fetchProjects();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to save project.");
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/projects/${deleteTarget.id}`, { method: "DELETE" });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to delete project.");
            toast.success("Project and all Cloudinary media deleted.");
            if (editingId === deleteTarget.id) {
                await resetForm(false);
            }
            setDeleteTarget(null);
            await fetchProjects();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Delete failed.");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleReorder = async (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= projects.length) return;
        const copy = [...projects];
        const [moved] = copy.splice(index, 1);
        copy.splice(targetIndex, 0, moved);
        const reordered = copy.map((item, idx) => ({ ...item, order: idx + 1 }));
        setProjects(reordered);

        try {
            const res = await fetch("/api/projects/reorder", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    items: reordered.map((p) => ({ id: p.id, order: p.order })),
                }),
            });
            if (!res.ok) throw new Error("Reorder failed");
            toast.success("Project order saved.");
        } catch {
            toast.error("Failed to save new order.");
            void fetchProjects();
        }
    };

    const handleToggleFeatured = async (project: ProjectDTO) => {
        try {
            const res = await fetch(`/api/projects/${project.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ featured: !project.featured }),
            });
            if (!res.ok) throw new Error("Update failed");
            toast.success(project.featured ? "Removed from featured." : "Marked as featured!");
            await fetchProjects();
        } catch {
            toast.error("Failed to update featured flag.");
        }
    };

    const applyImportedJson = (data: ReturnType<typeof projectImportSchema.parse>) => {
        setForm((prev) => ({
            ...prev,
            title: data.title,
            slug: data.slug || slugify(data.title),
            summary: data.summary,
            category: data.category,
            techStackText: (data.techStack || []).join(", "),
            liveUrl: data.liveUrl || "",
            repoUrl: data.repoUrl || "",
            featured: data.featured,
            order: data.order,
            caseStudy: {
                problem: data.caseStudy.problem || "",
                solution: data.caseStudy.solution || "",
                architecture: data.caseStudy.architecture || "",
                challenges: data.caseStudy.challenges || "",
                outcomes: data.caseStudy.outcomes || "",
                markdown: data.caseStudy.markdown || "",
            },
        }));
        toast.info("Form populated from JSON! Review fields & add media manually before saving.");
    };

    const handleDirectSaveJson = async (data: ReturnType<typeof projectImportSchema.parse>) => {
        const res = await fetch("/api/projects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ...data,
                slug: data.slug || slugify(data.title),
                media: [],
            }),
        });
        const body = await res.json();
        if (!res.ok) {
            toast.error(body.error || "Failed to save imported project.");
            throw new Error(body.error);
        }
        toast.success("Imported project saved! You can now edit it to upload photos/videos.");
        await fetchProjects();
    };

    const coverOf = (project: ProjectDTO) =>
        project.media?.find((m) => m.isCover) || project.media?.[0];

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                        {editingId ? "Edit Project" : "Projects & Case Studies"}
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Upload multiple photos/videos per project. Removed assets are auto-deleted from Cloudinary.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowImport(true)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 transition cursor-pointer"
                >
                    <FileJson className="w-4 h-4 text-blue-400" />
                    Import from JSON
                </button>
            </div>

            {/* Project Editor Form */}
            <form
                onSubmit={handleSubmit}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-6"
            >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="font-bold text-slate-900 flex items-center gap-2">
                        {editingId ? <Pencil className="w-4 h-4 text-blue-600" /> : <Plus className="w-4 h-4 text-blue-600" />}
                        {editingId ? "Editing Existing Project" : "Add New Project"}
                    </h2>
                    {editingId && (
                        <button
                            type="button"
                            onClick={() => void resetForm(true)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" /> Cancel Edit
                        </button>
                    )}
                </div>

                {/* Basic Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                            Project Title *
                        </label>
                        <input
                            required
                            type="text"
                            value={form.title}
                            onChange={(e) => {
                                const title = e.target.value;
                                setForm((prev) => ({
                                    ...prev,
                                    title,
                                    slug: editingId || prev.slug ? prev.slug : slugify(title),
                                }));
                            }}
                            placeholder="GrindBoard - Live PC Wallpaper Dashboard"
                            className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                            URL Slug *
                        </label>
                        <input
                            required
                            type="text"
                            value={form.slug}
                            onChange={(e) => setForm({ ...form, slug: e.target.value })}
                            placeholder="grindboard-pwa-dashboard"
                            className="w-full p-3 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                            Category
                        </label>
                        <input
                            type="text"
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value })}
                            placeholder="Full-Stack Web"
                            className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                            Display Order
                        </label>
                        <input
                            type="number"
                            value={form.order}
                            onChange={(e) => setForm({ ...form, order: parseInt(e.target.value || "0", 10) })}
                            className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                    <div className="flex items-end pb-1">
                        <label className="flex items-center gap-2.5 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 w-full cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.featured}
                                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                                className="w-4 h-4 accent-blue-600"
                            />
                            <span className="text-sm font-bold text-slate-800 inline-flex items-center gap-1.5">
                                <Star className="w-4 h-4 text-amber-500" /> Featured on Home
                            </span>
                        </label>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Tech Stack (comma-separated)
                    </label>
                    <input
                        type="text"
                        value={form.techStackText}
                        onChange={(e) => setForm({ ...form, techStackText: e.target.value })}
                        placeholder="Next.js, TypeScript, MongoDB, Tailwind CSS"
                        className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Summary (Card Description) *
                    </label>
                    <textarea
                        required
                        rows={3}
                        value={form.summary}
                        onChange={(e) => setForm({ ...form, summary: e.target.value })}
                        placeholder="Concise summary shown on project cards and the case study header..."
                        className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                    />
                </div>

                {/* Links */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                            Live Demo URL
                        </label>
                        <input
                            type="text"
                            value={form.liveUrl}
                            onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                            placeholder="https://..."
                            className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                            GitHub Repository URL
                        </label>
                        <input
                            type="text"
                            value={form.repoUrl}
                            onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
                            placeholder="https://github.com/..."
                            className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                </div>

                {/* Media Uploader (Collapsible) */}
                <CollapsibleSection
                    title="Project Media"
                    subtitle={`Multi-photo & video • portfolio/projects/${slugify(form.slug || form.title || "unsorted")}/`}
                    badge={`${form.media.length} file${form.media.length === 1 ? "" : "s"}`}
                    defaultOpen={Boolean(editingId || form.media.length > 0)}
                >
                    <MediaUploader
                        items={form.media}
                        onChange={(media) => setForm({ ...form, media })}
                        target="project"
                        slug={slugify(form.slug || form.title || "unsorted")}
                        multiple
                        allowVideo
                        savedPublicIds={savedPublicIds}
                        onTrackSessionUpload={(asset) =>
                            setSessionUploads((prev) => [...prev, asset])
                        }
                        onImmediateRemoveSessionUpload={handleImmediateRemoveSessionUpload}
                    />
                </CollapsibleSection>

                {/* Structured Case Study (Collapsible) */}
                <CollapsibleSection
                    title="Structured Case Study"
                    subtitle="Problem, Solution, Architecture, Challenges, Outcomes & Markdown"
                    defaultOpen={false}
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {(
                            [
                                ["problem", "Problem"],
                                ["solution", "Solution"],
                                ["architecture", "Architecture"],
                                ["challenges", "Challenges"],
                            ] as const
                        ).map(([key, label]) => (
                            <div key={key}>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                    {label}
                                </label>
                                <textarea
                                    rows={3}
                                    value={form.caseStudy[key]}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            caseStudy: { ...form.caseStudy, [key]: e.target.value },
                                        })
                                    }
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                                />
                            </div>
                        ))}
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Outcomes
                        </label>
                        <textarea
                            rows={2}
                            value={form.caseStudy.outcomes}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    caseStudy: { ...form.caseStudy, outcomes: e.target.value },
                                })
                            }
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                            Additional Markdown Notes (optional)
                        </label>
                        <textarea
                            rows={4}
                            value={form.caseStudy.markdown}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    caseStudy: { ...form.caseStudy, markdown: e.target.value },
                                })
                            }
                            placeholder="## Extra Technical Details&#10;&#10;- Bullet point..."
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                </CollapsibleSection>

                {/* Sticky Save / Cancel bar */}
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
                        {saving ? "Saving..." : editingId ? "Update Project" : "Publish Project"}
                    </button>
                </div>
            </form>

            {/* Existing Projects List */}
            <section className="space-y-4">
                <h2 className="text-xl font-extrabold text-slate-900">
                    Existing Projects ({projects.length})
                </h2>

                {loading ? (
                    <div className="py-12 flex items-center justify-center text-slate-500 gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" /> Loading projects...
                    </div>
                ) : projects.length === 0 ? (
                    <div className="p-10 text-center bg-white border border-dashed border-slate-300 rounded-2xl text-slate-500">
                        No projects yet. Add one above or use <strong>Import from JSON</strong>.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {projects.map((project, idx) => {
                            const cover = coverOf(project);
                            const imgCount = project.media.filter((m) => m.resourceType === "image").length;
                            const vidCount = project.media.filter((m) => m.resourceType === "video").length;

                            return (
                                <div
                                    key={project.id}
                                    className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-4 items-start md:items-center"
                                >
                                    <div className="w-full md:w-32 h-24 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-200">
                                        {cover ? (
                                            cover.resourceType === "video" ? (
                                                <video
                                                    src={cover.url}
                                                    className="w-full h-full object-cover"
                                                    muted
                                                    preload="metadata"
                                                />
                                            ) : (
                                                <img
                                                    src={cover.url}
                                                    alt={project.title}
                                                    className="w-full h-full object-cover object-top"
                                                />
                                            )
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-medium">
                                                No Media
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0 space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="font-bold text-slate-900 truncate">{project.title}</h3>
                                            {project.featured && (
                                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold inline-flex items-center gap-1">
                                                    <Star className="w-3 h-3 fill-current" /> Featured
                                                </span>
                                            )}
                                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                                {project.category}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500 line-clamp-2">{project.summary}</p>
                                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                                            <span className="font-mono text-slate-400">/{project.slug}</span>
                                            <span className="inline-flex items-center gap-1">
                                                <Images className="w-3 h-3" /> {imgCount}
                                            </span>
                                            {vidCount > 0 && (
                                                <span className="inline-flex items-center gap-1 text-purple-600">
                                                    <Film className="w-3 h-3" /> {vidCount}
                                                </span>
                                            )}
                                            {project.liveUrl && (
                                                <a
                                                    href={project.liveUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                                                >
                                                    Live <ExternalLink className="w-3 h-3" />
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto justify-end">
                                        <button
                                            type="button"
                                            onClick={() => void handleReorder(idx, -1)}
                                            disabled={idx === 0}
                                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 transition"
                                            title="Move up"
                                        >
                                            <ArrowUp className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => void handleReorder(idx, 1)}
                                            disabled={idx === projects.length - 1}
                                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 transition"
                                            title="Move down"
                                        >
                                            <ArrowDown className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => void handleToggleFeatured(project)}
                                            className={`p-2 rounded-lg border transition ${
                                                project.featured
                                                    ? "border-amber-300 bg-amber-50 text-amber-600"
                                                    : "border-slate-200 text-slate-400 hover:text-amber-500"
                                            }`}
                                            title="Toggle featured"
                                        >
                                            <Star className={`w-4 h-4 ${project.featured ? "fill-current" : ""}`} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(project)}
                                            className="px-3 py-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                                        >
                                            <Pencil className="w-3.5 h-3.5" /> Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setDeleteTarget(project)}
                                            className="px-3 py-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 font-semibold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" /> Delete
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* JSON Import Modal */}
            <JsonImportModal
                open={showImport}
                title="Import Project from JSON"
                template={SCHEMA_TEMPLATES.project}
                schema={projectImportSchema}
                existingPreview={editingId ? buildPayload(form) : null}
                allowDirectSave
                directSaveLabel="Direct Save (Add Media Later)"
                onClose={() => setShowImport(false)}
                onPopulate={applyImportedJson}
                onDirectSave={handleDirectSaveJson}
            />

            {/* Delete Confirmation Modal */}
            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Project?"
                description={`"${deleteTarget?.title}" and all ${deleteTarget?.media.length || 0} associated Cloudinary media assets will be permanently deleted. This cannot be undone.`}
                isLoading={isDeleting}
                onConfirm={() => void handleConfirmDelete()}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    );
}
