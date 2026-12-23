"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ArrowDown,
    ArrowUp,
    BookOpen,
    Clock,
    ExternalLink,
    Eye,
    EyeOff,
    FileJson,
    FileText,
    Film,
    Folder,
    KeyRound,
    Loader2,
    Lock,
    Pencil,
    Pin,
    Plus,
    Save,
    Trash2,
    UploadCloud,
    Wallet,
    Wrench,
    X,
    Code2,
    StickyNote,
    Ban,
    RotateCcw,
} from "lucide-react";
import {
    PLAN_DURATION_UNITS,
    RESOURCE_TYPES,
    type AccessPlanDTO,
    type CloudinaryDeliveryType,
    type CloudinaryResourceType,
    type PaymentSettingsDTO,
    type PlanDurationUnit,
    type PurchaseDTO,
    type PurchaseScope,
    type ResourceAccess,
    type ResourceItemDTO,
    type ResourceType,
    type ResourcesVisibility,
} from "@/lib/types";
import { resourceImportSchema, SCHEMA_TEMPLATES, slugify } from "@/lib/validation";
import { computePlanDurationDays, getEffectivePlanPrice } from "@/lib/pricing";
import {
    safeJsonParse as safeJson,
    uploadFileDirectToCloudinary as uploadDirectToCloudinary,
} from "@/lib/cloudinary-client";
import CollapsibleSection from "@/components/admin/CollapsibleSection";
import ConfirmModal from "@/components/admin/ConfirmModal";
import JsonImportModal from "@/components/admin/JsonImportModal";
import ResourcesFileExplorer from "@/components/admin/ResourcesFileExplorer";
import ToolboxAdminPanel from "@/components/admin/ToolboxAdminPanel";
import { useToast } from "@/components/admin/Toast";

type ResourceForm = {
    title: string;
    slug: string;
    summary: string;
    type: ResourceType;
    category: string;
    folderPath: string;
    access: ResourceAccess;
    priceINR: number;
    allowDownload: boolean;
    tagsText: string;
    contentMarkdown: string;
    media: {
        url: string;
        publicId: string;
        resourceType: CloudinaryResourceType;
        deliveryType: CloudinaryDeliveryType;
    };
    previewUrl: string;
    previewPublicId: string;
    previewExcerpt: string;
    purchaseCount: number;
    pinned: boolean;
    published: boolean;
    order: number;
};

const EMPTY_FORM: ResourceForm = {
    title: "",
    slug: "",
    summary: "",
    type: "note",
    category: "CS Notes",
    folderPath: "",
    access: "free",
    priceINR: 0,
    allowDownload: false,
    tagsText: "",
    contentMarkdown: "",
    media: {
        url: "",
        publicId: "",
        resourceType: "raw",
        deliveryType: "upload",
    },
    previewUrl: "",
    previewPublicId: "",
    previewExcerpt: "",
    purchaseCount: 0,
    pinned: false,
    published: false,
    order: 0,
};

const TYPE_META: Record<ResourceType, { label: string; icon: typeof FileText }> = {
    note: { label: "Note", icon: StickyNote },
    pdf: { label: "PDF", icon: FileText },
    course: { label: "Course", icon: Film },
    script: { label: "Script", icon: Code2 },
};

const VISIBILITY_OPTIONS: Array<{
    value: ResourcesVisibility;
    label: string;
    hint: string;
    icon: typeof Eye;
}> = [
    { value: "hidden", label: "Hidden", hint: "Nav button hidden from visitors", icon: EyeOff },
    { value: "coming_soon", label: "Coming Soon", hint: "Shows 'Soon' teaser badge", icon: Clock },
    { value: "visible", label: "Live", hint: "Fully visible in public navbar", icon: Eye },
];

export default function AdminResourcesPage() {
    const toast = useToast();
    const mediaInputRef = useRef<HTMLInputElement>(null);
    const previewInputRef = useRef<HTMLInputElement>(null);

    const [subTab, setSubTab] = useState<"items" | "toolbox" | "access" | "payments">("items");
    const [visibility, setVisibility] = useState<ResourcesVisibility>("hidden");
    const [savingVisibility, setSavingVisibility] = useState(false);

    const [resources, setResources] = useState<ResourceItemDTO[]>([]);
    const [purchases, setPurchases] = useState<PurchaseDTO[]>([]);
    const [paymentSettings, setPaymentSettings] = useState<PaymentSettingsDTO>({
        key: "primary",
        upiId: "gonaboyinaanandkumar@ybl",
        payeeName: "Gonaboyina Anand Kumar",
        adminEmail: "anandgonaboyina@gmail.com",
        linkedinUrl: "https://www.linkedin.com/in/anand-kumar-gonaboyina-b63946378/",
        paymentInstructions: "",
        allAccessPlans: [],
    });
    const [savingPayments, setSavingPayments] = useState(false);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingMedia, setUploadingMedia] = useState(false);
    const [uploadingPreview, setUploadingPreview] = useState(false);

    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<ResourceForm>(EMPTY_FORM);
    const [savedAssetIds, setSavedAssetIds] = useState<Set<string>>(new Set());
    const [showImport, setShowImport] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<ResourceItemDTO | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    // Manual Access Grant form
    const [grantEmail, setGrantEmail] = useState("");
    const [grantClerkId, setGrantClerkId] = useState("");
    const [grantScope, setGrantScope] = useState<PurchaseScope>("single");
    const [grantResourceId, setGrantResourceId] = useState("");
    const [grantPlanId, setGrantPlanId] = useState("");
    const [grantDurationDays, setGrantDurationDays] = useState<string>("365");
    const [grantAmount, setGrantAmount] = useState(0);
    const [granting, setGranting] = useState(false);
    const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});

    // Folder Management state
    const [busyFolder, setBusyFolder] = useState(false);
    const [deleteFolderTarget, setDeleteFolderTarget] = useState<{
        path: string;
        count: number;
    } | null>(null);
    const formRef = useRef<HTMLFormElement>(null);

    const existingFolders = useMemo(() => {
        const set = new Set<string>();
        resources.forEach((r) => {
            if (r.folderPath) set.add(r.folderPath);
        });
        return Array.from(set).sort();
    }, [resources]);

    const pendingCount = useMemo(
        () => purchases.filter((p) => p.status === "pending").length,
        [purchases]
    );

    const refreshData = useCallback(async () => {
        const [resRes, purRes, profRes, payRes] = await Promise.all([
            fetch("/api/resources?all=true", { cache: "no-store" }),
            fetch("/api/purchases?all=true", { cache: "no-store" }),
            fetch("/api/profile", { cache: "no-store" }),
            fetch("/api/payment-settings", { cache: "no-store" }),
        ]);
        if (resRes.ok) {
            const list: ResourceItemDTO[] = await resRes.json();
            setResources(list);
            if (!grantResourceId) {
                const firstPaid = list.find((r) => r.access === "paid") || list[0];
                if (firstPaid) {
                    setGrantResourceId(firstPaid.id);
                    setGrantAmount(firstPaid.priceINR || 0);
                }
            }
        }
        if (purRes.ok) setPurchases(await purRes.json());
        if (profRes.ok) {
            const prof = await profRes.json();
            if (prof?.resourcesVisibility) setVisibility(prof.resourcesVisibility);
        }
        if (payRes.ok) {
            setPaymentSettings(await payRes.json());
        }
    }, [grantResourceId]);

    useEffect(() => {
        let active = true;
        Promise.all([
            fetch("/api/resources?all=true", { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])),
            fetch("/api/purchases?all=true", { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])),
            fetch("/api/profile", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
            fetch("/api/payment-settings", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
        ])
            .then(([resList, purList, prof, pay]) => {
                if (!active) return;
                setResources(resList as ResourceItemDTO[]);
                setPurchases(purList as PurchaseDTO[]);
                const firstPaid =
                    (resList as ResourceItemDTO[]).find((r) => r.access === "paid") ||
                    (resList as ResourceItemDTO[])[0];
                if (firstPaid) {
                    setGrantResourceId(firstPaid.id);
                    setGrantAmount(firstPaid.priceINR || 0);
                }
                if (prof?.resourcesVisibility) setVisibility(prof.resourcesVisibility);
                if (pay) setPaymentSettings(pay as PaymentSettingsDTO);
            })
            .catch(() => {
                if (active) toast.error("Failed to load resources workspace.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [toast]);

    const handleVisibilityChange = async (next: ResourcesVisibility) => {
        setSavingVisibility(true);
        const prev = visibility;
        setVisibility(next);
        try {
            const res = await fetch("/api/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ resourcesVisibility: next }),
            });
            const updated = await safeJson(res);
            if (!res.ok) throw new Error(String(updated.error || "Failed to update visibility."));
            setVisibility((updated.resourcesVisibility as ResourcesVisibility) || next);
            toast.success(
                next === "hidden"
                    ? "Resources button hidden from public navbar."
                    : next === "coming_soon"
                    ? "Public navbar now shows Resources as 'Coming Soon'."
                    : "Resources hub is now live in the public navbar!"
            );
        } catch (err) {
            setVisibility(prev);
            toast.error(err instanceof Error ? err.message : "Could not update visibility.");
        } finally {
            setSavingVisibility(false);
        }
    };

    const purgeIfUnsaved = async (
        publicId: string,
        resourceType: CloudinaryResourceType,
        deliveryType: CloudinaryDeliveryType
    ) => {
        if (!publicId || savedAssetIds.has(publicId)) return;
        await fetch("/api/upload", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ publicId, resourceType, deliveryType }),
        }).catch(() => {});
    };

    const resetForm = async (purgeOrphans = false) => {
        if (purgeOrphans) {
            await purgeIfUnsaved(
                form.media.publicId,
                form.media.resourceType,
                form.media.deliveryType
            );
            await purgeIfUnsaved(form.previewPublicId, "image", "upload");
        }
        setEditingId(null);
        setForm({ ...EMPTY_FORM, order: resources.length + 1 });
        setSavedAssetIds(new Set());
    };

    const handleEdit = (item: ResourceItemDTO) => {
        setSubTab("items");
        setEditingId(item.id);
        setForm({
            title: item.title,
            slug: item.slug,
            summary: item.summary,
            type: item.type,
            category: item.category,
            folderPath: item.folderPath || "",
            access: item.access,
            priceINR: item.access === "free" ? 0 : item.priceINR,
            allowDownload: Boolean(item.allowDownload),
            tagsText: (item.tags || []).join(", "),
            contentMarkdown: item.contentMarkdown || "",
            media: item.media || EMPTY_FORM.media,
            previewUrl: item.previewUrl || "",
            previewPublicId: item.previewPublicId || "",
            previewExcerpt: item.previewExcerpt || "",
            purchaseCount: item.purchaseCount ?? 0,
            pinned: Boolean(item.pinned),
            published: Boolean(item.published),
            order: item.order ?? 0,
        });
        const ids = new Set<string>();
        if (item.media?.publicId) ids.add(item.media.publicId);
        if (item.previewPublicId) ids.add(item.previewPublicId);
        setSavedAssetIds(ids);
        setTimeout(() => {
            formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 40);
    };

    const uploadResourceFile = async (file: File) => {
        setUploadingMedia(true);
        try {
            const target = form.access === "paid" ? "resource_protected" : "resource_public";
            const data = await uploadDirectToCloudinary({
                file,
                target,
                slug: slugify(form.slug || form.title || "resource"),
            });

            await purgeIfUnsaved(
                form.media.publicId,
                form.media.resourceType,
                form.media.deliveryType
            );

            setForm((prev) => ({
                ...prev,
                media: data,
            }));
            toast.success(
                data.deliveryType === "authenticated"
                    ? "Uploaded directly to protected Cloudinary storage!"
                    : "Uploaded directly to public Cloudinary storage!"
            );
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Upload failed.");
        } finally {
            setUploadingMedia(false);
            if (mediaInputRef.current) mediaInputRef.current.value = "";
        }
    };

    const uploadPreviewFile = async (file: File) => {
        setUploadingPreview(true);
        try {
            const data = await uploadDirectToCloudinary({
                file,
                target: "resource_preview",
            });

            await purgeIfUnsaved(form.previewPublicId, "image", "upload");

            setForm((prev) => ({
                ...prev,
                previewUrl: data.url,
                previewPublicId: data.publicId,
            }));
            toast.success("Preview thumbnail uploaded!");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Upload failed.");
        } finally {
            setUploadingPreview(false);
            if (previewInputRef.current) previewInputRef.current.value = "";
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                title: form.title.trim(),
                slug: slugify(form.slug || form.title),
                summary: form.summary.trim(),
                type: form.type,
                category: form.category.trim() || "CS Notes",
                folderPath: form.folderPath.trim(),
                access: form.access,
                priceINR: form.access === "free" ? 0 : Number(form.priceINR) || 0,
                allowDownload: form.allowDownload,
                tags: form.tagsText
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                contentMarkdown: form.contentMarkdown,
                media: form.media,
                previewUrl: form.previewUrl,
                previewPublicId: form.previewPublicId,
                previewExcerpt: form.previewExcerpt.trim(),
                purchaseCount: Math.max(0, Number(form.purchaseCount) || 0),
                pinned: form.pinned,
                published: form.published,
                order: Number(form.order) || 0,
            };

            const url = editingId ? `/api/resources/${editingId}` : "/api/resources";
            const method = editingId ? "PUT" : "POST";
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await safeJson(res);
            if (!res.ok) throw new Error(String(data.error || "Failed to save resource."));

            toast.success(editingId ? "Resource updated!" : "Resource created!");
            await resetForm(false);
            await refreshData();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Save failed.");
        } finally {
            setSaving(false);
        }
    };

    const handleSavePaymentSettings = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingPayments(true);
        try {
            const res = await fetch("/api/payment-settings", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(paymentSettings),
            });
            const data = await safeJson(res);
            if (!res.ok) throw new Error(String(data.error || "Failed to save settings."));
            setPaymentSettings(data as unknown as PaymentSettingsDTO);
            toast.success("UPI payment settings updated!");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Save failed.");
        } finally {
            setSavingPayments(false);
        }
    };

    const handleTogglePinned = async (item: ResourceItemDTO) => {
        try {
            const res = await fetch(`/api/resources/${item.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ pinned: !item.pinned }),
            });
            if (!res.ok) throw new Error("Failed to toggle pin.");
            toast.success(!item.pinned ? "Pinned to highlights!" : "Removed from highlights.");
            await refreshData();
        } catch {
            toast.error("Could not update pinned status.");
        }
    };

    const handleTogglePublished = async (item: ResourceItemDTO) => {
        try {
            const res = await fetch(`/api/resources/${item.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ published: !item.published }),
            });
            if (!res.ok) throw new Error("Update failed.");
            toast.success(item.published ? "Moved to draft." : "Published to /resources!");
            await refreshData();
        } catch {
            toast.error("Could not update publish status.");
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/resources/${deleteTarget.id}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Failed to delete resource.");
            toast.success("Resource and associated Cloudinary assets deleted.");
            if (editingId === deleteTarget.id) await resetForm(false);
            setDeleteTarget(null);
            await refreshData();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Delete failed.");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleGrantAccess = async (e: React.FormEvent) => {
        e.preventDefault();
        setGranting(true);
        try {
            const res = await fetch("/api/purchases", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userEmail: grantEmail.trim(),
                    clerkUserId: grantClerkId.trim(),
                    scope: grantScope,
                    resourceId: grantScope === "single" ? grantResourceId : "",
                    planId: grantScope === "all_access" ? grantPlanId : "",
                    durationDays:
                        grantScope === "all_access"
                            ? grantDurationDays.trim() === ""
                                ? null
                                : Number(grantDurationDays) || 365
                            : undefined,
                    amountINR: Number(grantAmount) || 0,
                    status: "completed",
                    grantedByAdmin: true,
                    paymentRef: "admin-grant",
                }),
            });
            const data = await safeJson(res);
            if (!res.ok) throw new Error(String(data.error || "Grant failed."));
            toast.success("Access granted!");
            setGrantEmail("");
            setGrantClerkId("");
            await refreshData();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to grant access.");
        } finally {
            setGranting(false);
        }
    };

    const handlePurchaseStatus = async (
        id: string,
        status: "completed" | "revoked" | "rejected"
    ) => {
        try {
            const note = adminNotes[id];
            const res = await fetch(`/api/purchases/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status,
                    ...(note !== undefined ? { adminNote: note } : {}),
                }),
            });
            if (!res.ok) throw new Error("Update failed.");
            toast.success(
                status === "revoked"
                    ? "Access revoked."
                    : status === "rejected"
                    ? "Request rejected."
                    : "Access approved & unlocked!"
            );
            await refreshData();
        } catch {
            toast.error("Failed to update access.");
        }
    };

    const updatePlanField = (
        idx: number,
        patch: Partial<AccessPlanDTO>
    ) => {
        setPaymentSettings((prev) => ({
            ...prev,
            allAccessPlans: (prev.allAccessPlans || []).map((plan, i) =>
                i === idx ? { ...plan, ...patch } : plan
            ),
        }));
    };

    const addAccessPlan = () => {
        setPaymentSettings((prev) => ({
            ...prev,
            allAccessPlans: [
                ...(prev.allAccessPlans || []),
                {
                    id: `plan-${Date.now().toString(36)}`,
                    name: "New Pass",
                    description: "Full access to all paid resources.",
                    durationValue: 1,
                    durationUnit: "months",
                    durationDays: 30,
                    priceINR: 299,
                    specialPriceINR: null,
                    specialPriceLabel: "",
                    specialPriceExpiresAt: null,
                    highlighted: false,
                    active: true,
                    order: (prev.allAccessPlans || []).length,
                },
            ],
        }));
    };

    const moveAccessPlan = (idx: number, direction: -1 | 1) => {
        setPaymentSettings((prev) => {
            const list = [...(prev.allAccessPlans || [])];
            const target = idx + direction;
            if (target < 0 || target >= list.length) return prev;
            const [moved] = list.splice(idx, 1);
            list.splice(target, 0, moved);
            return {
                ...prev,
                allAccessPlans: list.map((p, i) => ({ ...p, order: i })),
            };
        });
    };

    const removeAccessPlan = (idx: number) => {
        setPaymentSettings((prev) => ({
            ...prev,
            allAccessPlans: (prev.allAccessPlans || []).filter((_, i) => i !== idx),
        }));
    };

    const handleDeletePurchase = async (id: string) => {
        try {
            const res = await fetch(`/api/purchases/${id}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Delete failed.");
            toast.success("Grant record removed.");
            await refreshData();
        } catch {
            toast.error("Failed to remove grant.");
        }
    };

    const handleRenameOrMoveFolder = async (oldPath: string, targetPath: string) => {
        const target = targetPath.trim();
        if (target === oldPath) return;
        setBusyFolder(true);
        try {
            const res = await fetch("/api/resources/folders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ oldPath, newPath: target }),
            });
            const data = await safeJson(res);
            if (!res.ok) throw new Error(String(data.error || "Rename failed."));
            toast.success(String(data.message || "Folder updated!"));
            await refreshData();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to move folder.");
        } finally {
            setBusyFolder(false);
        }
    };

    const handleMoveSingleItem = async (item: ResourceItemDTO, folderPath: string) => {
        try {
            const res = await fetch(`/api/resources/${item.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ folderPath: folderPath.trim() }),
            });
            const data = await safeJson(res);
            if (!res.ok) throw new Error(String(data.error || "Move failed."));
            toast.success(`Moved "${item.title}"!`);
            await refreshData();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to move item.");
        }
    };

    const handleNewItemInFolder = (folderPath: string) => {
        setEditingId(null);
        setForm({
            ...EMPTY_FORM,
            folderPath,
            category: folderPath.split("/")[0]?.trim() || "CS Notes",
            order: resources.length + 1,
        });
        setSavedAssetIds(new Set());
        formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const handleDeleteFolder = async (mode: "uncategorize" | "delete_all") => {
        if (!deleteFolderTarget) return;
        setBusyFolder(true);
        try {
            const res = await fetch("/api/resources/folders", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ folderPath: deleteFolderTarget.path, mode }),
            });
            const data = await safeJson(res);
            if (!res.ok) throw new Error(String(data.error || "Delete failed."));
            toast.success(String(data.message || "Folder removed."));
            setDeleteFolderTarget(null);
            await refreshData();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Folder delete failed.");
        } finally {
            setBusyFolder(false);
        }
    };

    const currentHint = VISIBILITY_OPTIONS.find((v) => v.value === visibility)?.hint;

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                        Resources &amp; Courses
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Folder tree notes, protected courses, UPI QR settings &amp; buyer access grants.
                    </p>
                </div>
                {subTab === "items" && (
                    <button
                        type="button"
                        onClick={() => setShowImport(true)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs sm:text-sm hover:bg-slate-800 transition cursor-pointer"
                    >
                        <FileJson className="w-4 h-4 text-indigo-400" />
                        Import from JSON
                    </button>
                )}
            </div>

            {/* Public Navbar Visibility Toggle */}
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4 text-indigo-600" />
                            Public Navbar Button Visibility
                        </span>
                        <a
                            href="/resources"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                        >
                            Preview /resources <ExternalLink className="w-3 h-3" />
                        </a>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{currentHint}</p>
                </div>

                <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 self-start sm:self-auto">
                    {VISIBILITY_OPTIONS.map((opt) => {
                        const active = visibility === opt.value;
                        const Icon = opt.icon;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                disabled={savingVisibility}
                                onClick={() => void handleVisibilityChange(opt.value)}
                                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                                    active
                                        ? opt.value === "visible"
                                            ? "bg-emerald-600 text-white shadow-sm"
                                            : opt.value === "coming_soon"
                                            ? "bg-amber-500 text-white shadow-sm"
                                            : "bg-slate-900 text-white shadow-sm"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                {opt.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Sub-tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
                <button
                    type="button"
                    onClick={() => setSubTab("items")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                        subTab === "items"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-600 hover:bg-slate-200/70"
                    }`}
                >
                    Library Items ({resources.length})
                </button>
                <button
                    type="button"
                    onClick={() => setSubTab("toolbox")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                        subTab === "toolbox"
                            ? "bg-emerald-600 text-white"
                            : "text-slate-600 hover:bg-slate-200/70"
                    }`}
                >
                    <Wrench className="w-3.5 h-3.5" />
                    Toolkit (Public)
                </button>
                <button
                    type="button"
                    onClick={() => setSubTab("access")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                        subTab === "access"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-600 hover:bg-slate-200/70"
                    }`}
                >
                    <KeyRound className="w-3.5 h-3.5" />
                    Access Grants ({purchases.length})
                    {pendingCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold leading-none">
                            {pendingCount} pending
                        </span>
                    )}
                </button>
                <button
                    type="button"
                    onClick={() => setSubTab("payments")}
                    className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                        subTab === "payments"
                            ? "bg-indigo-600 text-white"
                            : "text-slate-600 hover:bg-slate-200/70"
                    }`}
                >
                    <Wallet className="w-3.5 h-3.5" />
                    Payment Settings
                </button>
            </div>

            {subTab === "items" && (
                <>
                    {/* Interactive Split-Pane File Explorer */}
                    {loading ? (
                        <div className="py-12 flex items-center justify-center text-slate-500 gap-2 text-sm bg-white border border-slate-200 rounded-2xl">
                            <Loader2 className="w-4 h-4 animate-spin" /> Loading file explorer...
                        </div>
                    ) : (
                        <ResourcesFileExplorer
                            resources={resources}
                            existingFolders={existingFolders}
                            onNewItemInFolder={handleNewItemInFolder}
                            onEditItem={handleEdit}
                            onDeleteItem={(item) => setDeleteTarget(item)}
                            onTogglePublished={(item) => void handleTogglePublished(item)}
                            onTogglePinned={(item) => void handleTogglePinned(item)}
                            onMoveItem={handleMoveSingleItem}
                            onRenameFolder={handleRenameOrMoveFolder}
                            onRequestDeleteFolder={(path, count) =>
                                setDeleteFolderTarget({ path, count })
                            }
                        />
                    )}

                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5 scroll-mt-20"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                            <h2 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                                {editingId ? (
                                    <Pencil className="w-4 h-4 text-indigo-600" />
                                ) : (
                                    <Plus className="w-4 h-4 text-indigo-600" />
                                )}
                                {editingId ? "Edit Resource" : "Add New Resource"}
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

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                    Title *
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
                                    placeholder="OS Exam Notes PDF"
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500/30 focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                    Slug *
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={form.slug}
                                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                                    placeholder="os-exam-notes-pdf"
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500/30 focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                    Type
                                </label>
                                <select
                                    value={form.type}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            type: e.target.value as ResourceType,
                                            allowDownload:
                                                e.target.value === "course" ? false : form.allowDownload,
                                        })
                                    }
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white"
                                >
                                    {RESOURCE_TYPES.map((t) => (
                                        <option key={t} value={t}>
                                            {TYPE_META[t].label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                    Category
                                </label>
                                <input
                                    type="text"
                                    value={form.category}
                                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                                    placeholder="CS Notes"
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                    Access
                                </label>
                                <select
                                    value={form.access}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            access: e.target.value as ResourceAccess,
                                            priceINR: e.target.value === "free" ? 0 : form.priceINR || 99,
                                        })
                                    }
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white"
                                >
                                    <option value="free">Free</option>
                                    <option value="paid">Paid</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                    Price (₹ INR)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    disabled={form.access === "free"}
                                    value={form.access === "free" ? 0 : form.priceINR}
                                    onChange={(e) =>
                                        setForm({ ...form, priceINR: Number(e.target.value) || 0 })
                                    }
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm disabled:bg-slate-100 disabled:text-slate-400"
                                />
                            </div>
                        </div>

                        {/* Folder Tree Path */}
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Folder Tree Path (use / for subfolders)
                            </label>
                            <div className="relative">
                                <Folder className="w-4 h-4 text-amber-500 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    list="resource-folder-suggestions"
                                    value={form.folderPath}
                                    onChange={(e) => setForm({ ...form, folderPath: e.target.value })}
                                    placeholder="CS Notes/DSA/Graphs  or  JEE Notes/Physics  or  Courses/NextJS"
                                    className="w-full pl-9 p-2.5 border border-slate-300 rounded-xl text-sm"
                                />
                                <datalist id="resource-folder-suggestions">
                                    {existingFolders.map((f) => (
                                        <option key={f} value={f} />
                                    ))}
                                </datalist>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Summary *
                            </label>
                            <textarea
                                required
                                rows={2}
                                value={form.summary}
                                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                                placeholder="Short description shown on the /resources card..."
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                    Tags (comma-separated)
                                </label>
                                <input
                                    type="text"
                                    value={form.tagsText}
                                    onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                                    placeholder="OS, JEE, Python, Automation"
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-4 pt-4">
                                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.pinned}
                                        onChange={(e) =>
                                            setForm({ ...form, pinned: e.target.checked })
                                        }
                                        className="w-4 h-4 accent-amber-500"
                                    />
                                    <Pin className="w-3.5 h-3.5 text-amber-500" />
                                    Pinned Highlight
                                </label>
                                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.published}
                                        onChange={(e) =>
                                            setForm({ ...form, published: e.target.checked })
                                        }
                                        className="w-4 h-4 accent-emerald-600"
                                    />
                                    Published
                                </label>
                                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.allowDownload}
                                        onChange={(e) =>
                                            setForm({ ...form, allowDownload: e.target.checked })
                                        }
                                        className="w-4 h-4 accent-indigo-600"
                                    />
                                    Allow Download
                                </label>
                            </div>
                        </div>

                        <CollapsibleSection
                            title="Preview Sample Excerpt & Social Proof"
                            subtitle="Optional free sample shown on locked paid items, plus purchase count"
                            defaultOpen={Boolean(form.previewExcerpt || form.purchaseCount > 0)}
                        >
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                        Free Preview Excerpt (shown before buying)
                                    </label>
                                    <textarea
                                        rows={3}
                                        maxLength={1500}
                                        value={form.previewExcerpt}
                                        onChange={(e) =>
                                            setForm({ ...form, previewExcerpt: e.target.value })
                                        }
                                        placeholder="Short teaser or table of contents users can inspect before unlocking..."
                                        className="w-full p-2.5 border border-slate-300 rounded-xl text-xs"
                                    />
                                </div>
                                <div className="max-w-xs">
                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                        Purchase Count (public badge shows at 5+)
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={form.purchaseCount}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                purchaseCount: Math.max(0, Number(e.target.value) || 0),
                                            })
                                        }
                                        className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                                    />
                                </div>
                            </div>
                        </CollapsibleSection>

                        <CollapsibleSection
                            title="Inline Markdown / Notes / Script"
                            subtitle="Optional body rendered safely inside the viewer modal"
                            defaultOpen={Boolean(form.contentMarkdown)}
                        >
                            <textarea
                                rows={5}
                                value={form.contentMarkdown}
                                onChange={(e) =>
                                    setForm({ ...form, contentMarkdown: e.target.value })
                                }
                                placeholder="## Section Heading&#10;&#10;Notes, formulas, or ```code``` snippets..."
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-mono"
                            />
                        </CollapsibleSection>

                        <CollapsibleSection
                            title="Resource File & Preview Thumbnail"
                            subtitle={
                                form.access === "paid"
                                    ? "Direct upload to portfolio/resources/protected/ (authenticated signed URL)"
                                    : "Direct upload to portfolio/resources/public/"
                            }
                            badge={form.media.publicId ? "File attached" : "Direct upload"}
                            defaultOpen={Boolean(editingId || form.media.publicId)}
                        >
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="border border-dashed border-slate-300 rounded-xl p-3.5 bg-slate-50/70 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                            {form.access === "paid" && (
                                                <Lock className="w-3.5 h-3.5 text-amber-600" />
                                            )}
                                            Main PDF / Video / Image
                                        </span>
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                                            {form.access === "paid" ? "authenticated" : "public"}
                                        </span>
                                    </div>
                                    <input
                                        ref={mediaInputRef}
                                        type="file"
                                        accept="application/pdf,video/mp4,video/webm,video/quicktime,image/*"
                                        onChange={(e) =>
                                            e.target.files?.[0] &&
                                            void uploadResourceFile(e.target.files[0])
                                        }
                                        className="hidden"
                                    />
                                    <button
                                        type="button"
                                        disabled={uploadingMedia}
                                        onClick={() => mediaInputRef.current?.click()}
                                        className="w-full py-2 px-3 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                    >
                                        {uploadingMedia ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                            <UploadCloud className="w-3.5 h-3.5" />
                                        )}
                                        {uploadingMedia
                                            ? "Uploading directly to Cloudinary..."
                                            : "Upload File (PDF / Video / Image)"}
                                    </button>
                                    {form.media.publicId && (
                                        <div className="flex items-center justify-between gap-2 text-[11px] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                                            <span className="truncate font-mono text-slate-600">
                                                {form.media.resourceType} • {form.media.publicId}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    void purgeIfUnsaved(
                                                        form.media.publicId,
                                                        form.media.resourceType,
                                                        form.media.deliveryType
                                                    );
                                                    setForm({ ...form, media: EMPTY_FORM.media });
                                                }}
                                                className="text-rose-600 hover:text-rose-800 flex-shrink-0"
                                                title="Remove file"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="border border-dashed border-slate-300 rounded-xl p-3.5 bg-slate-50/70 space-y-2">
                                    <span className="text-xs font-bold text-slate-800 block">
                                        Public Preview Thumbnail
                                    </span>
                                    <input
                                        ref={previewInputRef}
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) =>
                                            e.target.files?.[0] &&
                                            void uploadPreviewFile(e.target.files[0])
                                        }
                                        className="hidden"
                                    />
                                    <button
                                        type="button"
                                        disabled={uploadingPreview}
                                        onClick={() => previewInputRef.current?.click()}
                                        className="w-full py-2 px-3 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                    >
                                        {uploadingPreview ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                            <UploadCloud className="w-3.5 h-3.5" />
                                        )}
                                        {uploadingPreview ? "Uploading..." : "Upload Cover Thumbnail"}
                                    </button>
                                    {form.previewUrl && (
                                        <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg p-1.5">
                                            <img
                                                src={form.previewUrl}
                                                alt="Preview"
                                                className="w-12 h-8 object-cover rounded"
                                            />
                                            <span className="text-[11px] truncate text-slate-500 flex-1">
                                                Thumbnail ready
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    void purgeIfUnsaved(
                                                        form.previewPublicId,
                                                        "image",
                                                        "upload"
                                                    );
                                                    setForm({
                                                        ...form,
                                                        previewUrl: "",
                                                        previewPublicId: "",
                                                    });
                                                }}
                                                className="text-rose-600 hover:text-rose-800 px-1"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </CollapsibleSection>

                        <div className="sticky bottom-3 z-20 flex items-center justify-end gap-2 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-2.5 shadow-md">
                            {editingId && (
                                <button
                                    type="button"
                                    onClick={() => void resetForm(true)}
                                    className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm hover:bg-slate-200 cursor-pointer"
                                >
                                    Cancel
                                </button>
                            )}
                            <button
                                disabled={saving}
                                type="submit"
                                className="px-5 py-2 rounded-lg bg-indigo-600 text-white font-bold text-xs sm:text-sm hover:bg-indigo-700 inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                            >
                                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                                {editingId ? "Update Resource" : "Save Resource"}
                            </button>
                        </div>
                    </form>

                </>
            )}

            {subTab === "toolbox" && <ToolboxAdminPanel />}

            {subTab === "access" && (
                <div className="space-y-4">
                    <form
                        onSubmit={handleGrantAccess}
                        className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3"
                    >
                        <h2 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                            <KeyRound className="w-4 h-4 text-indigo-600" />
                            Manually Grant Paid Resource Access
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                    Buyer Email (auto-binds on Google Sign-In)
                                </label>
                                <input
                                    type="email"
                                    value={grantEmail}
                                    onChange={(e) => setGrantEmail(e.target.value)}
                                    placeholder="buyer@gmail.com"
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                    Clerk User ID (optional)
                                </label>
                                <input
                                    type="text"
                                    value={grantClerkId}
                                    onChange={(e) => setGrantClerkId(e.target.value)}
                                    placeholder="user_2xxxxxxxxxxxx"
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-mono"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                    Grant Scope
                                </label>
                                <select
                                    value={grantScope}
                                    onChange={(e) => {
                                        const next = e.target.value as PurchaseScope;
                                        setGrantScope(next);
                                        if (next === "all_access") {
                                            const firstPlan = paymentSettings.allAccessPlans?.[0];
                                            if (firstPlan) {
                                                const days = computePlanDurationDays(firstPlan);
                                                setGrantPlanId(firstPlan.id);
                                                setGrantDurationDays(
                                                    days === null ? "" : String(days)
                                                );
                                                setGrantAmount(
                                                    getEffectivePlanPrice(firstPlan).priceINR
                                                );
                                            }
                                        }
                                    }}
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white"
                                >
                                    <option value="single">Single Resource</option>
                                    <option value="all_access">All-Access Pass (All Paid)</option>
                                </select>
                            </div>
                            {grantScope === "single" ? (
                                <div>
                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                        Resource *
                                    </label>
                                    <select
                                        required
                                        value={grantResourceId}
                                        onChange={(e) => {
                                            const id = e.target.value;
                                            setGrantResourceId(id);
                                            const match = resources.find((r) => r.id === id);
                                            if (match) setGrantAmount(match.priceINR || 0);
                                        }}
                                        className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white"
                                    >
                                        {resources.map((r) => (
                                            <option key={r.id} value={r.id}>
                                                {r.title} ({r.access === "free" ? "Free" : `₹${r.priceINR}`})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                        Validity Days (blank = Lifetime)
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        value={grantDurationDays}
                                        onChange={(e) => setGrantDurationDays(e.target.value)}
                                        placeholder="Lifetime"
                                        className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                                    />
                                </div>
                            )}
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                    Amount (₹ INR)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={grantAmount}
                                    onChange={(e) => setGrantAmount(Number(e.target.value) || 0)}
                                    className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                                />
                            </div>
                        </div>
                        <button
                            type="submit"
                            disabled={granting || (grantScope === "single" && resources.length === 0)}
                            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs sm:text-sm hover:bg-indigo-700 inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                        >
                            {granting && <Loader2 className="w-4 h-4 animate-spin" />}
                            Grant Access
                        </button>
                    </form>

                    <div className="space-y-2.5">
                        {purchases.length === 0 ? (
                            <div className="p-8 text-center bg-white border border-dashed border-slate-300 rounded-2xl text-slate-500 text-sm">
                                No purchases, pending requests, or admin grants yet.
                            </div>
                        ) : (
                            purchases.map((p) => (
                                <div
                                    key={p.id}
                                    className={`bg-white border rounded-xl p-3.5 shadow-sm space-y-2 ${
                                        p.status === "pending"
                                            ? "border-amber-300 bg-amber-50/40"
                                            : "border-slate-200"
                                    }`}
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="font-bold text-slate-900 text-sm">
                                                    {p.userEmail || p.clerkUserId}
                                                </span>
                                                <span
                                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                        p.status === "completed"
                                                            ? "bg-emerald-100 text-emerald-700"
                                                            : p.status === "pending"
                                                            ? "bg-amber-200 text-amber-900"
                                                            : "bg-rose-100 text-rose-700"
                                                    }`}
                                                >
                                                    {p.status}
                                                </span>
                                                {p.scope === "all_access" && (
                                                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                                                        All-Access
                                                    </span>
                                                )}
                                                {p.grantedByAdmin && (
                                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">
                                                        Admin Grant
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-500 mt-0.5 truncate">
                                                {p.scope === "all_access"
                                                    ? p.planName || "All-Access Pass"
                                                    : p.resourceTitle || p.resourceId}{" "}
                                                • ₹{p.amountINR}
                                                {p.provider === "razorpay" ? " • Razorpay" : " • Manual UPI"}
                                                {p.paymentRef && ` • ref: ${p.paymentRef}`}
                                                {p.expiresAt
                                                    ? ` • exp: ${new Date(p.expiresAt).toLocaleDateString("en-IN")}`
                                                    : p.status === "completed"
                                                    ? " • Lifetime"
                                                    : ""}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                                            {p.status === "completed" ? (
                                                <button
                                                    type="button"
                                                    onClick={() => void handlePurchaseStatus(p.id, "revoked")}
                                                    className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                    <Ban className="w-3 h-3" /> Revoke
                                                </button>
                                            ) : (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => void handlePurchaseStatus(p.id, "completed")}
                                                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                                    >
                                                        <RotateCcw className="w-3 h-3" />
                                                        {p.status === "pending" ? "Approve" : "Restore"}
                                                    </button>
                                                    {p.status === "pending" && (
                                                        <button
                                                            type="button"
                                                            onClick={() => void handlePurchaseStatus(p.id, "rejected")}
                                                            className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold cursor-pointer"
                                                        >
                                                            Reject
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => void handleDeletePurchase(p.id)}
                                                className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                                title="Delete record"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                    <input
                                        type="text"
                                        value={adminNotes[p.id] ?? p.adminNote ?? ""}
                                        onChange={(e) =>
                                            setAdminNotes((prev) => ({
                                                ...prev,
                                                [p.id]: e.target.value,
                                            }))
                                        }
                                        placeholder="Optional admin note shown to buyer on approve/reject..."
                                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700 bg-white"
                                    />
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {subTab === "payments" && (
                <form
                    onSubmit={handleSavePaymentSettings}
                    className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
                >
                    <div>
                        <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
                            <Wallet className="w-4 h-4 text-indigo-600" />
                            Dynamic UPI Checkout &amp; Verification Settings
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Changes apply immediately to every paid resource checkout modal.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                UPI ID *
                            </label>
                            <input
                                required
                                type="text"
                                value={paymentSettings.upiId}
                                onChange={(e) =>
                                    setPaymentSettings({ ...paymentSettings, upiId: e.target.value })
                                }
                                placeholder="gonaboyinaanandkumar@ybl"
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-mono"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Payee Name *
                            </label>
                            <input
                                required
                                type="text"
                                value={paymentSettings.payeeName}
                                onChange={(e) =>
                                    setPaymentSettings({
                                        ...paymentSettings,
                                        payeeName: e.target.value,
                                    })
                                }
                                placeholder="Gonaboyina Anand Kumar"
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Verification Email (receives screenshots) *
                            </label>
                            <input
                                required
                                type="email"
                                value={paymentSettings.adminEmail}
                                onChange={(e) =>
                                    setPaymentSettings({
                                        ...paymentSettings,
                                        adminEmail: e.target.value,
                                    })
                                }
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                LinkedIn URL (urgent/missed verification DM)
                            </label>
                            <input
                                type="text"
                                value={paymentSettings.linkedinUrl}
                                onChange={(e) =>
                                    setPaymentSettings({
                                        ...paymentSettings,
                                        linkedinUrl: e.target.value,
                                    })
                                }
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Payment Instructions
                        </label>
                        <textarea
                            rows={4}
                            value={paymentSettings.paymentInstructions}
                            onChange={(e) =>
                                setPaymentSettings({
                                    ...paymentSettings,
                                    paymentInstructions: e.target.value,
                                })
                            }
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                        />
                    </div>

                    {/* All-Access Pass Plans Manager */}
                    <div className="pt-4 border-t border-slate-200 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <h3 className="font-bold text-slate-900 text-sm">
                                    All-Access Pass Plans
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    Leave Duration blank for Lifetime Access. Toggle active to show on /resources.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={addAccessPlan}
                                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5" /> Add Plan
                            </button>
                        </div>

                        <div className="space-y-3">
                            {(paymentSettings.allAccessPlans || []).map((plan, idx) => {
                                const eff = getEffectivePlanPrice(plan);
                                const localExpValue = plan.specialPriceExpiresAt
                                    ? plan.specialPriceExpiresAt.slice(0, 16)
                                    : "";

                                return (
                                    <div
                                        key={plan.id}
                                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="text-xs font-extrabold text-slate-800">
                                                    Plan #{idx + 1}
                                                </span>
                                                <span
                                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                        eff.isOfferActive
                                                            ? "bg-emerald-100 text-emerald-700"
                                                            : eff.isOfferExpired
                                                            ? "bg-rose-100 text-rose-700"
                                                            : "bg-slate-200 text-slate-700"
                                                    }`}
                                                >
                                                    {eff.isOfferActive
                                                        ? "Offer Active"
                                                        : eff.isOfferExpired
                                                        ? "Expired"
                                                        : "Regular Price"}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    disabled={idx === 0}
                                                    onClick={() => moveAccessPlan(idx, -1)}
                                                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                                                    title="Move up"
                                                >
                                                    <ArrowUp className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        idx ===
                                                        (paymentSettings.allAccessPlans || []).length - 1
                                                    }
                                                    onClick={() => moveAccessPlan(idx, 1)}
                                                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                                                    title="Move down"
                                                >
                                                    <ArrowDown className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => removeAccessPlan(idx)}
                                                    className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                                    title="Remove plan"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                            <input
                                                type="text"
                                                value={plan.name}
                                                onChange={(e) =>
                                                    updatePlanField(idx, { name: e.target.value })
                                                }
                                                placeholder="Plan name (e.g. 1-Year Pass)"
                                                className="sm:col-span-2 p-2 border border-slate-300 rounded-lg text-xs font-bold bg-white"
                                            />
                                            <input
                                                type="number"
                                                min={1}
                                                disabled={plan.durationUnit === "lifetime"}
                                                value={
                                                    plan.durationUnit === "lifetime"
                                                        ? ""
                                                        : plan.durationValue ?? ""
                                                }
                                                onChange={(e) => {
                                                    const val =
                                                        e.target.value === ""
                                                            ? null
                                                            : Number(e.target.value) || 1;
                                                    updatePlanField(idx, {
                                                        durationValue: val,
                                                        durationDays: computePlanDurationDays({
                                                            durationValue: val,
                                                            durationUnit: plan.durationUnit,
                                                        }),
                                                    });
                                                }}
                                                placeholder="Duration"
                                                className="p-2 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100"
                                            />
                                            <select
                                                value={plan.durationUnit}
                                                onChange={(e) => {
                                                    const unit = e.target.value as PlanDurationUnit;
                                                    const val =
                                                        unit === "lifetime"
                                                            ? null
                                                            : plan.durationValue || 1;
                                                    updatePlanField(idx, {
                                                        durationUnit: unit,
                                                        durationValue: val,
                                                        durationDays: computePlanDurationDays({
                                                            durationValue: val,
                                                            durationUnit: unit,
                                                        }),
                                                    });
                                                }}
                                                className="p-2 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
                                            >
                                                {PLAN_DURATION_UNITS.map((u) => (
                                                    <option key={u} value={u}>
                                                        {u}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                            <div>
                                                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                                                    Regular ₹
                                                </label>
                                                <input
                                                    type="number"
                                                    min={0}
                                                    value={plan.priceINR}
                                                    onChange={(e) =>
                                                        updatePlanField(idx, {
                                                            priceINR: Number(e.target.value) || 0,
                                                        })
                                                    }
                                                    className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                                                    Special Offer ₹
                                                </label>
                                                <input
                                                    type="number"
                                                    min={0}
                                                    value={plan.specialPriceINR ?? ""}
                                                    onChange={(e) =>
                                                        updatePlanField(idx, {
                                                            specialPriceINR:
                                                                e.target.value === ""
                                                                    ? null
                                                                    : Number(e.target.value),
                                                        })
                                                    }
                                                    placeholder="Optional"
                                                    className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                                                    Promo Label
                                                </label>
                                                <input
                                                    type="text"
                                                    value={plan.specialPriceLabel || ""}
                                                    onChange={(e) =>
                                                        updatePlanField(idx, {
                                                            specialPriceLabel: e.target.value,
                                                        })
                                                    }
                                                    placeholder="Launch Offer"
                                                    className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                                                    Offer Ends
                                                </label>
                                                <input
                                                    type="datetime-local"
                                                    value={localExpValue}
                                                    onChange={(e) =>
                                                        updatePlanField(idx, {
                                                            specialPriceExpiresAt: e.target.value
                                                                ? new Date(
                                                                      e.target.value
                                                                  ).toISOString()
                                                                : null,
                                                        })
                                                    }
                                                    className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white"
                                                />
                                            </div>
                                        </div>

                                        <input
                                            type="text"
                                            value={plan.description}
                                            onChange={(e) =>
                                                updatePlanField(idx, { description: e.target.value })
                                            }
                                            placeholder="Short plan description..."
                                            className="w-full p-2 border border-slate-300 rounded-lg text-xs bg-white"
                                        />

                                        <div className="flex flex-wrap items-center gap-4 pt-1">
                                            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={plan.active}
                                                    onChange={(e) =>
                                                        updatePlanField(idx, {
                                                            active: e.target.checked,
                                                        })
                                                    }
                                                    className="w-4 h-4 accent-emerald-600"
                                                />
                                                Active
                                            </label>
                                            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(plan.highlighted)}
                                                    onChange={(e) =>
                                                        updatePlanField(idx, {
                                                            highlighted: e.target.checked,
                                                        })
                                                    }
                                                    className="w-4 h-4 accent-indigo-600"
                                                />
                                                Highlight as &ldquo;Best Value&rdquo;
                                            </label>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="sticky bottom-3 z-20 flex justify-end bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-2.5 shadow-md">
                        <button
                            disabled={savingPayments}
                            type="submit"
                            className="px-5 py-2 rounded-lg bg-indigo-600 text-white font-bold text-xs sm:text-sm hover:bg-indigo-700 inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                        >
                            {savingPayments ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Save className="w-4 h-4" />
                            )}
                            Save Payment Settings
                        </button>
                    </div>
                </form>
            )}

            <JsonImportModal
                open={showImport}
                title="Import Resource from JSON"
                template={SCHEMA_TEMPLATES.resource}
                schema={resourceImportSchema}
                existingPreview={
                    editingId
                        ? {
                              title: form.title,
                              slug: form.slug,
                              summary: form.summary,
                              type: form.type,
                              category: form.category,
                              folderPath: form.folderPath,
                              access: form.access,
                              priceINR: form.access === "free" ? 0 : form.priceINR,
                              allowDownload: form.allowDownload,
                              tags: form.tagsText
                                  .split(",")
                                  .map((t) => t.trim())
                                  .filter(Boolean),
                              contentMarkdown: form.contentMarkdown,
                              published: form.published,
                              order: form.order,
                          }
                        : null
                }
                onClose={() => setShowImport(false)}
                onPopulate={(data) => {
                    setForm((prev) => ({
                        ...prev,
                        title: data.title,
                        slug: data.slug || slugify(data.title),
                        summary: data.summary,
                        type: data.type,
                        category: data.category,
                        folderPath: data.folderPath || "",
                        access: data.access,
                        priceINR: data.access === "free" ? 0 : data.priceINR,
                        allowDownload: data.allowDownload,
                        tagsText: (data.tags || []).join(", "),
                        contentMarkdown: data.contentMarkdown || "",
                        published: data.published,
                        order: data.order,
                    }));
                    toast.info("Resource form populated! Upload PDF/video manually if needed.");
                }}
            />

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Resource?"
                description={`"${deleteTarget?.title}" and its Cloudinary media/thumbnail plus linked purchase records will be permanently deleted.`}
                isLoading={isDeleting}
                onConfirm={() => void handleConfirmDelete()}
                onCancel={() => setDeleteTarget(null)}
            />

            {/* Delete Folder Choice Modal */}
            {deleteFolderTarget && (
                <div
                    className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
                        <div className="p-5 space-y-2.5">
                            <h3 className="text-lg font-bold text-slate-900">
                                Delete Folder &ldquo;{deleteFolderTarget.path}&rdquo;?
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                This folder (including subfolders) contains{" "}
                                <strong>{deleteFolderTarget.count}</strong> item
                                {deleteFolderTarget.count === 1 ? "" : "s"}. Choose what to do:
                            </p>
                        </div>
                        <div className="px-5 pb-5 space-y-2">
                            <button
                                type="button"
                                disabled={busyFolder}
                                onClick={() => void handleDeleteFolder("uncategorize")}
                                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-bold hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                            >
                                Move items up / Uncategorize (Safe)
                            </button>
                            <button
                                type="button"
                                disabled={busyFolder}
                                onClick={() => void handleDeleteFolder("delete_all")}
                                className="w-full py-2.5 px-4 rounded-xl bg-rose-600 text-white text-xs sm:text-sm font-bold hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                            >
                                Delete folder + all {deleteFolderTarget.count} item(s) &amp; media
                            </button>
                            <button
                                type="button"
                                disabled={busyFolder}
                                onClick={() => setDeleteFolderTarget(null)}
                                className="w-full py-2 px-4 rounded-xl bg-slate-100 text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-200 cursor-pointer"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
