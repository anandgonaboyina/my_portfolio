"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import {
    ClerkLoaded,
    ClerkLoading,
    SignInButton,
    SignOutButton,
    UserProfile,
} from "@clerk/nextjs";
import {
    ArrowLeft,
    ArrowRight,
    BookOpen,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Clock,
    Code2,
    Crown,
    FileText,
    Film,
    Folder,
    FolderOpen,
    Infinity as InfinityIcon,
    Loader2,
    Lock,
    LogOut,
    Pin,
    Play,
    ReceiptText,
    Search,
    Sparkles,
    StickyNote,
    Tag,
    UserCircle2,
    Users,
    Wrench,
    X,
} from "lucide-react";
import {
    RESOURCE_PREVIEW_TRANSFORM,
    optimizeCloudinaryUrl,
} from "@/lib/cloudinary-url";
import { formatPlanDuration, getEffectivePlanPrice } from "@/lib/pricing";
import type {
    AccessPlanDTO,
    ActiveAllAccessDTO,
    FolderCountDTO,
    ResourceHighlightsDTO,
    ResourceItemDTO,
    ResourceType,
    ResourcesPageDTO,
    ResourcesVisibility,
    ToolboxItemDTO,
    ToolkitCategoryDTO,
} from "@/lib/types";
import AllAccessCheckoutModal from "./AllAccessCheckoutModal";
import MyAccessRequestsView from "./MyAccessRequestsView";
import ResourceViewerModal from "./ResourceViewerModal";
import ToolboxSection from "./ToolboxSection";

const TYPE_OPTIONS: Array<{ value: "all" | ResourceType; label: string }> = [
    { value: "all", label: "All Types" },
    { value: "note", label: "Notes" },
    { value: "pdf", label: "PDFs" },
    { value: "script", label: "Scripts" },
    { value: "course", label: "Courses" },
];

const TYPE_ICON: Record<ResourceType, typeof FileText> = {
    note: StickyNote,
    pdf: FileText,
    script: Code2,
    course: Film,
};

const TYPE_BADGE_BG: Record<ResourceType, string> = {
    note: "from-sky-50 via-blue-50 to-indigo-100 text-blue-600",
    pdf: "from-rose-50 via-orange-50 to-amber-100 text-rose-600",
    script: "from-emerald-50 via-teal-50 to-cyan-100 text-emerald-600",
    course: "from-violet-900 via-indigo-900 to-slate-900 text-violet-200",
};

type HubSection = "catalog" | "toolkit" | "access" | "profile";

interface FolderNode {
    name: string;
    fullPath: string;
    count: number;
    children: FolderNode[];
}

function getEffectiveFolder(item: ResourceItemDTO): string {
    return (item.folderPath || item.category || "General")
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean)
        .join("/");
}

function buildFolderTreeFromCounts(entries: FolderCountDTO[]): FolderNode[] {
    type MutableNode = {
        name: string;
        fullPath: string;
        count: number;
        childrenMap: Map<string, MutableNode>;
    };
    const rootMap = new Map<string, MutableNode>();

    for (const entry of entries) {
        const parts = (entry.folderPath || "General")
            .split("/")
            .map((s) => s.trim())
            .filter(Boolean);
        let currentMap = rootMap;
        let pathAcc = "";
        for (const part of parts) {
            pathAcc = pathAcc ? `${pathAcc}/${part}` : part;
            let node = currentMap.get(part);
            if (!node) {
                node = { name: part, fullPath: pathAcc, count: 0, childrenMap: new Map() };
                currentMap.set(part, node);
            }
            node.count += entry.count;
            currentMap = node.childrenMap;
        }
    }

    const toArray = (map: Map<string, MutableNode>): FolderNode[] =>
        Array.from(map.values())
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((n) => ({
                name: n.name,
                fullPath: n.fullPath,
                count: n.count,
                children: toArray(n.childrenMap),
            }));

    return toArray(rootMap);
}

function formatShortDate(iso: string): string {
    try {
        return new Date(iso).toLocaleDateString("en-IN", {
            month: "short",
            year: "numeric",
        });
    } catch {
        return "";
    }
}

function HighlightPeekCarousel({
    items,
    onOpen,
    autoAdvance = true,
}: {
    items: ResourceItemDTO[];
    onOpen: (item: ResourceItemDTO) => void;
    autoAdvance?: boolean;
}) {
    const scrollerRef = useRef<HTMLDivElement>(null);
    const [paused, setPaused] = useState(false);

    useEffect(() => {
        if (!autoAdvance || paused || items.length < 2) return;
        const el = scrollerRef.current;
        if (!el) return;

        const interval = setInterval(() => {
            if (window.innerWidth >= 768) return;
            const maxScroll = el.scrollWidth - el.clientWidth;
            if (maxScroll <= 10) return;
            const step = el.clientWidth * 0.84;
            const nextLeft = el.scrollLeft + step >= maxScroll - 16 ? 0 : el.scrollLeft + step;
            el.scrollTo({ left: nextLeft, behavior: "smooth" });
        }, 4500);

        return () => clearInterval(interval);
    }, [autoAdvance, paused, items.length]);

    return (
        <div
            ref={scrollerRef}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onTouchStart={() => setPaused(true)}
            onPointerDown={() => setPaused(true)}
            className="flex overflow-x-auto snap-x snap-mandatory gap-3 px-4 -mx-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-4 md:overflow-visible"
        >
            {items.map((item) => {
                const Icon = TYPE_ICON[item.type];
                const isCourse = item.type === "course";
                const isPaidLocked = item.access === "paid" && !item.unlocked;
                const optimizedPreview = optimizeCloudinaryUrl(
                    item.previewUrl,
                    RESOURCE_PREVIEW_TRANSFORM
                );
                const folderLeaf = getEffectiveFolder(item).split("/").pop() || item.category;

                return (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => onOpen(item)}
                        className="group w-[82%] shrink-0 snap-center md:w-auto text-left bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-indigo-300 transition flex flex-col cursor-pointer"
                    >
                        <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                            {optimizedPreview ? (
                                <img
                                    src={optimizedPreview}
                                    alt={item.title}
                                    loading="lazy"
                                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                                />
                            ) : (
                                <div
                                    className={`w-full h-full bg-gradient-to-br flex items-center justify-center ${TYPE_BADGE_BG[item.type]}`}
                                >
                                    <Icon className="w-9 h-9 opacity-80" />
                                </div>
                            )}
                            {isCourse && (
                                <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <span className="w-10 h-10 rounded-full bg-slate-950/65 text-white flex items-center justify-center backdrop-blur-sm border border-white/25 shadow-lg">
                                        <Play className="w-4 h-4 fill-current ml-0.5" />
                                    </span>
                                </span>
                            )}
                            <div className="absolute top-2 left-2 flex items-center gap-1">
                                {item.pinned && (
                                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold inline-flex items-center gap-0.5 shadow-sm">
                                        <Pin className="w-2.5 h-2.5 fill-current" /> Pinned
                                    </span>
                                )}
                                <span className="px-2 py-0.5 rounded-full bg-slate-950/70 text-white text-[10px] font-bold uppercase backdrop-blur-sm">
                                    {item.type}
                                </span>
                            </div>
                            <span
                                className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-sm ${
                                    item.access === "free"
                                        ? "bg-emerald-500 text-white"
                                        : item.unlocked
                                        ? "bg-blue-600 text-white"
                                        : "bg-white text-slate-900"
                                }`}
                            >
                                {item.access === "free"
                                    ? "Free"
                                    : item.unlocked
                                    ? "Unlocked"
                                    : `₹${item.priceINR}`}
                            </span>
                        </div>

                        <div className="p-3 flex flex-col gap-1 flex-1">
                            <div className="flex items-center justify-between gap-2 text-[10px]">
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold truncate">
                                    {folderLeaf}
                                </span>
                                {item.purchaseCount >= 5 && (
                                    <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold flex-shrink-0">
                                        <Users className="w-3 h-3" /> {item.purchaseCount}+
                                    </span>
                                )}
                            </div>
                            <h4 className="font-bold text-slate-900 text-xs sm:text-sm leading-snug line-clamp-2">
                                {item.title}
                            </h4>
                            <div className="mt-auto pt-1 flex items-center gap-1 text-[11px] font-bold text-indigo-600">
                                {isPaidLocked ? (
                                    <>
                                        <Lock className="w-3 h-3" /> Unlock ₹{item.priceINR}
                                    </>
                                ) : isCourse ? (
                                    <>
                                        <Play className="w-3 h-3" /> Watch Course
                                    </>
                                ) : (
                                    "Open Resource →"
                                )}
                            </div>
                        </div>
                    </button>
                );
            })}
        </div>
    );
}

export default function ResourcesHub({
    initialPage,
    highlights,
    folderCounts,
    totalCount,
    initialFolder = "",
    visibility,
    isSignedIn,
    userEmail = "",
    userName = "",
    userAvatar = "",
    allAccess = null,
    allAccessPlans = [],
    toolboxItems = [],
    toolkitCategories = [],
}: {
    initialPage: ResourcesPageDTO;
    highlights: ResourceHighlightsDTO;
    folderCounts: FolderCountDTO[];
    totalCount: number;
    initialFolder?: string;
    visibility: ResourcesVisibility;
    isSignedIn: boolean;
    userEmail?: string;
    userName?: string;
    userAvatar?: string;
    allAccess?: ActiveAllAccessDTO | null;
    allAccessPlans?: AccessPlanDTO[];
    toolboxItems?: ToolboxItemDTO[];
    toolkitCategories?: ToolkitCategoryDTO[];
}) {
    const searchParams = useSearchParams();
    const rawTab = searchParams.get("tab") || "";
    // Always default to "catalog" unless explicitly navigated via ?tab=toolkit / access / profile
    const initialSection: HubSection =
        rawTab === "toolkit" || rawTab === "toolbox"
            ? "toolkit"
            : rawTab === "access" && isSignedIn
            ? "access"
            : rawTab === "profile" && isSignedIn
            ? "profile"
            : "catalog";

    const [section, setSection] = useState<HubSection>(initialSection);
    const [accessTab, setAccessTab] = useState<"all" | "free" | "paid" | "library">(
        rawTab === "library" && isSignedIn ? "library" : "all"
    );
    const [typeFilter, setTypeFilter] = useState<"all" | ResourceType>("all");
    const [selectedFolder, setSelectedFolder] = useState<string>(initialFolder);
    const [expandedFolders, setExpandedFolders] = useState<Set<string>>(() => {
        const set = new Set<string>();
        if (initialFolder) {
            const parts = initialFolder.split("/").filter(Boolean);
            let acc = "";
            for (const p of parts) {
                acc = acc ? `${acc}/${p}` : p;
                set.add(acc);
            }
        }
        return set;
    });
    const [mobileFoldersOpen, setMobileFoldersOpen] = useState(false);
    const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "title">("newest");
    const [query, setQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");
    const [page, setPage] = useState<number>(initialPage.page);

    const [pageData, setPageData] = useState<ResourcesPageDTO>(initialPage);
    const [loading, setLoading] = useState(false);
    const [activeResource, setActiveResource] = useState<ResourceItemDTO | null>(null);
    const [showPlansModal, setShowPlansModal] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<AccessPlanDTO | null>(null);
    const [plansNow, setPlansNow] = useState<number>(0);
    const isFirstRender = useRef(true);

    const openPlansPicker = () => {
        setPlansNow(Date.now());
        setShowPlansModal(true);
    };

    const folderTree = useMemo(
        () => buildFolderTreeFromCounts(folderCounts),
        [folderCounts]
    );

    const showHighlights =
        !selectedFolder &&
        !debouncedQuery &&
        accessTab === "all" &&
        typeFilter === "all" &&
        page === 1;

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedQuery(query.trim());
        }, 280);
        return () => clearTimeout(timer);
    }, [query]);

    const fetchPage = useCallback(
        async (params: {
            folder: string;
            access: "all" | "free" | "paid" | "library";
            type: "all" | ResourceType;
            q: string;
            sort: "newest" | "price_asc" | "title";
            page: number;
        }) => {
            setLoading(true);
            try {
                const sp = new URLSearchParams();
                sp.set("page", String(params.page));
                sp.set("limit", "12");
                if (params.folder) sp.set("folder", params.folder);
                if (params.access !== "all") sp.set("access", params.access);
                if (params.type !== "all") sp.set("type", params.type);
                if (params.q) sp.set("q", params.q);
                if (params.sort !== "newest") sp.set("sort", params.sort);

                const res = await fetch(`/api/resources?${sp.toString()}`, {
                    cache: "no-store",
                });
                if (!res.ok) return;
                const data = (await res.json()) as ResourcesPageDTO;
                if (data && Array.isArray(data.items)) {
                    setPageData(data);
                }
            } finally {
                setLoading(false);
            }
        },
        []
    );

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        void fetchPage({
            folder: selectedFolder,
            access: accessTab,
            type: typeFilter,
            q: debouncedQuery,
            sort: sortBy,
            page,
        });
    }, [selectedFolder, accessTab, typeFilter, debouncedQuery, sortBy, page, fetchPage]);

    const resetToFirstPage = () => setPage(1);

    const toggleExpand = (path: string) => {
        setExpandedFolders((prev) => {
            const next = new Set(prev);
            if (next.has(path)) next.delete(path);
            else next.add(path);
            return next;
        });
    };

    const handleSelectFolder = (path: string, hasChildren = false) => {
        setSelectedFolder(path);
        resetToFirstPage();
        if (hasChildren) {
            setExpandedFolders((prev) => new Set(prev).add(path));
        }
        setMobileFoldersOpen(false);
    };

    const handleOpenBySlug = (slug: string, fallback?: Partial<ResourceItemDTO>) => {
        const found = pageData.items.find((i) => i.slug === slug);
        if (found) {
            setActiveResource(found);
            return;
        }
        setActiveResource({
            id: fallback?.id || slug,
            title: fallback?.title || "Resource",
            slug,
            summary: "",
            type: fallback?.type || "note",
            category: "CS Notes",
            folderPath: "",
            access: fallback?.access || "paid",
            priceINR: fallback?.priceINR || 0,
            allowDownload: true,
            tags: [],
            contentMarkdown: "",
            media: { url: "", publicId: "", resourceType: "raw", deliveryType: "authenticated" },
            previewUrl: "",
            previewPublicId: "",
            previewExcerpt: "",
            purchaseCount: 0,
            pinned: false,
            published: true,
            order: 0,
            unlocked: true,
        });
    };

    const renderTreeNodes = (nodes: FolderNode[], depth = 0) => (
        <ul className="space-y-0.5">
            {nodes.map((node) => {
                const hasChildren = node.children.length > 0;
                const isExpanded = expandedFolders.has(node.fullPath);
                const isSelected = selectedFolder === node.fullPath;

                return (
                    <li key={node.fullPath}>
                        <div
                            className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                isSelected
                                    ? "bg-indigo-600 text-white shadow-sm"
                                    : "text-slate-700 hover:bg-slate-100"
                            }`}
                            style={{ paddingLeft: `${depth * 12 + 8}px` }}
                        >
                            {hasChildren ? (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        toggleExpand(node.fullPath);
                                    }}
                                    className="p-0.5 opacity-75 hover:opacity-100"
                                    aria-label={isExpanded ? "Collapse folder" : "Expand folder"}
                                >
                                    {isExpanded ? (
                                        <ChevronDown className="w-3.5 h-3.5" />
                                    ) : (
                                        <ChevronRight className="w-3.5 h-3.5" />
                                    )}
                                </button>
                            ) : (
                                <span className="w-4 flex-shrink-0" />
                            )}
                            <button
                                type="button"
                                onClick={() => handleSelectFolder(node.fullPath, hasChildren)}
                                className="flex-1 flex items-center justify-between gap-2 min-w-0 text-left cursor-pointer"
                            >
                                <span className="inline-flex items-center gap-1.5 truncate">
                                    {isSelected ? (
                                        <FolderOpen className="w-3.5 h-3.5 flex-shrink-0" />
                                    ) : (
                                        <Folder className="w-3.5 h-3.5 flex-shrink-0 text-amber-500" />
                                    )}
                                    <span className="truncate">{node.name}</span>
                                </span>
                                <span
                                    className={`text-[10px] px-1.5 py-0.5 rounded-full flex-shrink-0 ${
                                        isSelected ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-600"
                                    }`}
                                >
                                    {node.count}
                                </span>
                            </button>
                        </div>
                        {hasChildren && isExpanded && renderTreeNodes(node.children, depth + 1)}
                    </li>
                );
            })}
        </ul>
    );

    const renderResourceCard = (item: ResourceItemDTO, inMasonry: boolean) => {
        const Icon = TYPE_ICON[item.type];
        const isCourse = item.type === "course";
        const isPaidLocked = item.access === "paid" && !item.unlocked;
        const optimizedPreview = optimizeCloudinaryUrl(
            item.previewUrl,
            RESOURCE_PREVIEW_TRANSFORM
        );
        const showSocialProof = item.purchaseCount >= 5;
        const folderLeaf = getEffectiveFolder(item).split("/").pop() || item.category;

        return (
            <article
                key={item.id}
                className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col ${
                    inMasonry ? "break-inside-avoid mb-2.5 sm:mb-4" : ""
                }`}
            >
                {optimizedPreview ? (
                    <div
                        className={`w-full bg-slate-900 overflow-hidden relative ${
                            isCourse ? "aspect-video" : "max-h-48"
                        }`}
                    >
                        <img
                            src={optimizedPreview}
                            alt={item.title}
                            loading="lazy"
                            className={`w-full ${
                                isCourse ? "h-full object-cover" : "h-auto object-cover"
                            }`}
                        />
                        {isCourse && (
                            <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-slate-950/65 text-white flex items-center justify-center backdrop-blur-sm border border-white/25">
                                    <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current ml-0.5" />
                                </span>
                            </span>
                        )}
                        {showSocialProof && (
                            <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-slate-950/80 text-white text-[9px] font-bold inline-flex items-center gap-0.5 backdrop-blur-sm">
                                <Users className="w-2.5 h-2.5 text-emerald-400" />
                                {item.purchaseCount}+
                            </span>
                        )}
                    </div>
                ) : (
                    <div
                        className={`w-full bg-gradient-to-br flex items-center justify-center border-b border-slate-100 relative ${
                            isCourse ? "aspect-video" : "h-16 sm:h-20"
                        } ${TYPE_BADGE_BG[item.type]}`}
                    >
                        <Icon className="w-6 h-6 sm:w-7 sm:h-7 opacity-80" />
                        {showSocialProof && (
                            <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-white/95 border border-slate-200 text-slate-700 text-[9px] font-bold inline-flex items-center gap-0.5 shadow-sm">
                                <Users className="w-2.5 h-2.5 text-emerald-600" />
                                {item.purchaseCount}+
                            </span>
                        )}
                    </div>
                )}

                <div className="p-2.5 sm:p-3.5 flex flex-col gap-1 sm:gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-indigo-600 truncate inline-flex items-center gap-0.5">
                            {item.pinned && <Pin className="w-2.5 h-2.5 text-amber-500 fill-current" />}
                            {item.type} • {folderLeaf}
                        </span>
                        {item.access === "free" ? (
                            <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] sm:text-[10px] font-bold flex-shrink-0">
                                Free
                            </span>
                        ) : item.unlocked ? (
                            <span className="px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[9px] sm:text-[10px] font-bold inline-flex items-center gap-0.5 flex-shrink-0">
                                <CheckCircle2 className="w-2.5 h-2.5" /> Open
                            </span>
                        ) : (
                            <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] sm:text-[10px] font-bold flex-shrink-0">
                                ₹{item.priceINR}
                            </span>
                        )}
                    </div>

                    <h3 className="font-bold text-slate-900 text-xs sm:text-sm leading-snug line-clamp-2">
                        {item.title}
                    </h3>
                    <p className="text-[10px] sm:text-xs text-slate-600 line-clamp-2 sm:line-clamp-3 leading-relaxed">
                        {item.summary}
                    </p>

                    {item.access === "paid" && !showSocialProof && (
                        <div className="inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-semibold text-indigo-600">
                            <Sparkles className="w-2.5 h-2.5" />
                            New
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={() => setActiveResource(item)}
                        className={`mt-1.5 w-full py-1.5 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                            isPaidLocked
                                ? "bg-slate-900 text-white hover:bg-slate-800"
                                : "bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white"
                        }`}
                    >
                        {isPaidLocked && <Lock className="w-3 h-3" />}
                        {isPaidLocked
                            ? `Unlock ₹${item.priceINR}`
                            : isCourse
                            ? "Watch"
                            : "Open"}
                    </button>
                </div>
            </article>
        );
    };

    const accessTabs: Array<{ id: "all" | "free" | "paid" | "library"; label: string }> = [
        { id: "all", label: "All" },
        { id: "free", label: "Free" },
        { id: "paid", label: "Paid" },
        ...(isSignedIn ? [{ id: "library" as const, label: "Unlocked" }] : []),
    ];

    const isCourseGrid = typeFilter === "course";
    const items = pageData.items;
    const isPrimaryTab = section === "catalog" || section === "toolkit";
    const canShowAllAccessPromo =
        allAccessPlans.length > 0 && !(allAccess?.active && allAccess.expiresAt === null);

    const passBadgeText = allAccess?.active
        ? allAccess.expiresAt
            ? `All-Access · Till ${formatShortDate(allAccess.expiresAt)}`
            : "All-Access · Lifetime"
        : "Free Account";

    return (
        <div className="space-y-4">
            {/* 1. Full-Width 2-Tab Segmented Switch (Catalog | Toolkit) — zero mobile overflow */}
            <div
                role="tablist"
                aria-label="Resources section switch"
                className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200 w-full max-w-md mx-auto shadow-inner"
            >
                <button
                    type="button"
                    role="tab"
                    aria-selected={section === "catalog"}
                    onClick={() => setSection("catalog")}
                    className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer ${
                        section === "catalog"
                            ? "bg-white text-slate-900 shadow-sm font-bold"
                            : "text-slate-600 hover:text-slate-900 font-semibold"
                    }`}
                >
                    <BookOpen className="w-3.5 h-3.5" />
                    Catalog
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={section === "toolkit"}
                    onClick={() => setSection("toolkit")}
                    className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer ${
                        section === "toolkit"
                            ? "bg-white text-slate-900 shadow-sm font-bold"
                            : "text-slate-600 hover:text-slate-900 font-semibold"
                    }`}
                >
                    <Wrench className="w-3.5 h-3.5" />
                    Toolkit
                </button>
            </div>

            {/* 2. Compact Account Bar (zero horizontal clipping on 375px) */}
            <div className="bg-white border border-slate-200 rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 shadow-sm flex flex-wrap items-center justify-between gap-2">
                {isSignedIn ? (
                    <div className="flex items-center gap-2 min-w-0">
                        {userAvatar ? (
                            <img
                                src={userAvatar}
                                alt={userName || "Account"}
                                className="w-8 h-8 rounded-full object-cover border border-slate-200 flex-shrink-0"
                            />
                        ) : (
                            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                                {(userName || userEmail || "U")[0]?.toUpperCase()}
                            </div>
                        )}
                        <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate max-w-[140px] sm:max-w-[220px]">
                                {userName || userEmail}
                            </div>
                            <span
                                className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                                    allAccess?.active ? "text-amber-700" : "text-slate-500"
                                }`}
                            >
                                {allAccess?.active && <Crown className="w-2.5 h-2.5 text-amber-500" />}
                                {passBadgeText}
                            </span>
                        </div>
                    </div>
                ) : (
                    <span className="text-[11px] sm:text-xs text-slate-600 font-medium">
                        Free notes &amp; Toolkit open to everyone.
                    </span>
                )}

                <div className="flex items-center gap-1.5 flex-wrap">
                    {isSignedIn && (
                        <>
                            <button
                                type="button"
                                onClick={() => setSection("access")}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                                    section === "access"
                                        ? "bg-blue-600 text-white"
                                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                }`}
                            >
                                <ReceiptText className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">My Access &amp; Requests</span>
                                <span className="sm:hidden">Requests</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setSection("profile")}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                                    section === "profile"
                                        ? "bg-slate-900 text-white"
                                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                }`}
                            >
                                <UserCircle2 className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">My Profile</span>
                                <span className="sm:hidden">Profile</span>
                            </button>
                        </>
                    )}

                    <ClerkLoading>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-400 text-[11px] font-semibold">
                            <Loader2 className="w-3 h-3 animate-spin" />
                        </span>
                    </ClerkLoading>
                    <ClerkLoaded>
                        {isSignedIn ? (
                            <SignOutButton>
                                <button
                                    type="button"
                                    title="Sign Out"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-[11px] font-bold transition cursor-pointer"
                                >
                                    <LogOut className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Sign Out</span>
                                </button>
                            </SignOutButton>
                        ) : (
                            <SignInButton mode="modal">
                                <button
                                    type="button"
                                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 transition cursor-pointer"
                                >
                                    Sign In
                                </button>
                            </SignInButton>
                        )}
                    </ClerkLoaded>
                </div>
            </div>

            {!isPrimaryTab && (
                <div>
                    <button
                        type="button"
                        onClick={() => setSection("catalog")}
                        className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" /> Back to Catalog
                    </button>
                </div>
            )}

            {/* ── TOOLKIT (Public, Dynamic Categories, Zero Login) ─────────────────── */}
            {section === "toolkit" && (
                <ToolboxSection items={toolboxItems} categories={toolkitCategories} />
            )}

            {/* ── MY ACCESS & REQUESTS ──────────────────────────────────────────────── */}
            {section === "access" && isSignedIn && (
                <MyAccessRequestsView onOpenSlug={handleOpenBySlug} />
            )}

            {/* ── MY PROFILE ────────────────────────────────────────────────────────── */}
            {section === "profile" && isSignedIn && (
                <div className="space-y-4">
                    <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                                Membership Status
                            </div>
                            <div className="text-lg font-extrabold flex items-center gap-2">
                                {allAccess?.active ? (
                                    <>
                                        <Crown className="w-5 h-5 text-amber-400" />
                                        {allAccess.planName}
                                    </>
                                ) : (
                                    "Free Account"
                                )}
                            </div>
                            <p className="text-xs text-slate-300">
                                {allAccess?.active
                                    ? allAccess.expiresAt
                                        ? `Active until ${new Date(
                                              allAccess.expiresAt
                                          ).toLocaleDateString("en-IN", {
                                              day: "numeric",
                                              month: "short",
                                              year: "numeric",
                                          })} (${allAccess.daysLeft ?? 0} days left)`
                                        : "Permanent lifetime access to all paid resources."
                                    : "Free notes & Toolkit are open. Unlock individual items or an All-Access Pass anytime."}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSection("access")}
                            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold whitespace-nowrap cursor-pointer"
                        >
                            View Receipts &amp; Requests →
                        </button>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-2 sm:p-4 overflow-x-auto flex justify-center">
                        <ClerkLoading>
                            <div className="py-16 flex items-center gap-2 text-sm text-slate-500">
                                <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                                Loading profile settings...
                            </div>
                        </ClerkLoading>
                        <ClerkLoaded>
                            <UserProfile routing="hash" />
                        </ClerkLoaded>
                    </div>
                </div>
            )}

            {/* ── CATALOG (Free Content & Highlights First; Non-Intrusive Pass Strip Below) ── */}
            {section === "catalog" && (
                <>
                    {(visibility === "coming_soon" || totalCount === 0) && (
                        <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-r from-indigo-50 via-blue-50 to-purple-50 border border-indigo-200 text-center space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                                <Clock className="w-3.5 h-3.5" />
                                {visibility === "coming_soon" ? "Coming Soon" : "Fresh Drops Incoming"}
                            </div>
                            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                                Digital Garden &amp; Courses Hub
                            </h2>
                            <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
                                Organized CS &amp; JEE notes, PDFs, automation scripts, and video courses are being curated here.
                            </p>
                        </div>
                    )}

                    {totalCount > 0 && (
                        <div className="flex flex-col lg:flex-row gap-5 items-start">
                            {/* Desktop Folder Tree Sidebar */}
                            <aside className="hidden lg:block w-64 flex-shrink-0 bg-white border border-slate-200 rounded-2xl p-3.5 shadow-sm sticky top-20 space-y-2">
                                <div className="flex items-center justify-between px-2 pb-1.5 border-b border-slate-100">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Folders
                                    </span>
                                    {selectedFolder && (
                                        <button
                                            type="button"
                                            onClick={() => handleSelectFolder("")}
                                            className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleSelectFolder("")}
                                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                                        selectedFolder === ""
                                            ? "bg-indigo-600 text-white"
                                            : "text-slate-700 hover:bg-slate-100"
                                    }`}
                                >
                                    <span>All Resources</span>
                                    <span
                                        className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                            selectedFolder === "" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600"
                                        }`}
                                    >
                                        {totalCount}
                                    </span>
                                </button>
                                {renderTreeNodes(folderTree)}
                            </aside>

                            {/* Mobile Collapsible Folder Breadcrumb */}
                            <div className="lg:hidden w-full space-y-2">
                                <button
                                    type="button"
                                    onClick={() => setMobileFoldersOpen((v) => !v)}
                                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 shadow-sm text-xs font-bold text-slate-800"
                                >
                                    <span className="inline-flex items-center gap-2 truncate">
                                        <FolderOpen className="w-4 h-4 text-amber-500 flex-shrink-0" />
                                        <span className="truncate">
                                            {selectedFolder
                                                ? selectedFolder.replaceAll("/", " › ")
                                                : "All Folders"}
                                        </span>
                                    </span>
                                    <ChevronDown
                                        className={`w-4 h-4 text-slate-500 transition-transform ${
                                            mobileFoldersOpen ? "rotate-180" : ""
                                        }`}
                                    />
                                </button>
                                {mobileFoldersOpen && (
                                    <div className="bg-white border border-slate-200 rounded-xl p-2.5 shadow-sm space-y-1">
                                        <button
                                            type="button"
                                            onClick={() => handleSelectFolder("")}
                                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                                                selectedFolder === ""
                                                    ? "bg-indigo-600 text-white"
                                                    : "text-slate-700"
                                            }`}
                                        >
                                            All Resources ({totalCount})
                                        </button>
                                        {renderTreeNodes(folderTree)}
                                    </div>
                                )}
                            </div>

                            {/* Right Side */}
                            <div className="flex-1 min-w-0 w-full space-y-5">
                                {showHighlights &&
                                    (highlights.pinned.length > 0 ||
                                        highlights.recent.length > 0) && (
                                        <div className="space-y-5">
                                            {highlights.pinned.length > 0 && (
                                                <section className="space-y-2.5">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900 inline-flex items-center gap-1.5">
                                                            <Pin className="w-4 h-4 text-amber-500 fill-current" />
                                                            Pinned Highlights
                                                        </h2>
                                                        <span className="text-[11px] text-slate-500 font-medium md:hidden">
                                                            Swipe →
                                                        </span>
                                                    </div>
                                                    <HighlightPeekCarousel
                                                        items={highlights.pinned}
                                                        onOpen={setActiveResource}
                                                        autoAdvance
                                                    />
                                                </section>
                                            )}

                                            {highlights.recent.length > 0 && (
                                                <section className="space-y-2.5">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900 inline-flex items-center gap-1.5">
                                                            <Sparkles className="w-4 h-4 text-indigo-600" />
                                                            Recently Added
                                                        </h2>
                                                        <span className="text-[11px] text-slate-500 font-medium md:hidden">
                                                            Swipe →
                                                        </span>
                                                    </div>
                                                    <HighlightPeekCarousel
                                                        items={highlights.recent.slice(0, 6)}
                                                        onOpen={setActiveResource}
                                                        autoAdvance={highlights.pinned.length === 0}
                                                    />
                                                </section>
                                            )}
                                        </div>
                                    )}

                                {/* Access & Type Filters */}
                                <div className="space-y-2.5">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {accessTabs.map((tab) => (
                                            <button
                                                key={tab.id}
                                                type="button"
                                                onClick={() => {
                                                    setAccessTab(tab.id);
                                                    resetToFirstPage();
                                                }}
                                                className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                                                    accessTab === tab.id
                                                        ? "bg-blue-600 text-white shadow-sm"
                                                        : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                                                }`}
                                            >
                                                {tab.label}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
                                        <div className="flex flex-wrap gap-1.5">
                                            {TYPE_OPTIONS.map((opt) => (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    onClick={() => {
                                                        setTypeFilter(opt.value);
                                                        resetToFirstPage();
                                                    }}
                                                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                                                        typeFilter === opt.value
                                                            ? "bg-slate-900 text-white"
                                                            : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <div className="relative flex-1 sm:w-52">
                                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                                <input
                                                    type="search"
                                                    value={query}
                                                    onChange={(e) => {
                                                        setQuery(e.target.value);
                                                        resetToFirstPage();
                                                    }}
                                                    placeholder="Search..."
                                                    className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                                                />
                                            </div>
                                            <select
                                                value={sortBy}
                                                onChange={(e) => {
                                                    setSortBy(
                                                        e.target.value as
                                                            | "newest"
                                                            | "price_asc"
                                                            | "title"
                                                    );
                                                    resetToFirstPage();
                                                }}
                                                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                                                aria-label="Sort resources"
                                            >
                                                <option value="newest">Newest</option>
                                                <option value="price_asc">Price: Low → High</option>
                                                <option value="title">Title</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500">
                                            {selectedFolder
                                                ? selectedFolder.replaceAll("/", " › ")
                                                : typeFilter === "course"
                                                ? "Courses & Videos"
                                                : "Browse Library"}
                                        </h2>
                                        <span className="text-[11px] text-slate-400 font-medium">
                                            {pageData.total} item{pageData.total === 1 ? "" : "s"}
                                        </span>
                                    </div>
                                </div>

                                {loading ? (
                                    <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm bg-white rounded-2xl border border-slate-200">
                                        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                                        Loading page {page}...
                                    </div>
                                ) : items.length > 0 ? (
                                    <>
                                        {isCourseGrid ? (
                                            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
                                                {items.map((item) =>
                                                    renderResourceCard(item, false)
                                                )}
                                            </div>
                                        ) : (
                                            <div className="columns-2 gap-2.5 sm:gap-4 lg:columns-3 xl:columns-4">
                                                {items.map((item) =>
                                                    renderResourceCard(item, true)
                                                )}
                                            </div>
                                        )}

                                        {pageData.totalPages > 1 && (
                                            <div className="flex items-center justify-between gap-3 pt-2">
                                                <span className="text-xs text-slate-500 font-medium">
                                                    Page {pageData.page} of {pageData.totalPages} (
                                                    {pageData.total} items)
                                                </span>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={pageData.page <= 1}
                                                        onClick={() =>
                                                            setPage((p) => Math.max(1, p - 1))
                                                        }
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                                                    >
                                                        <ChevronLeft className="w-3.5 h-3.5" />
                                                        Prev
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            pageData.page >= pageData.totalPages
                                                        }
                                                        onClick={() =>
                                                            setPage((p) =>
                                                                Math.min(pageData.totalPages, p + 1)
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                                                    >
                                                        Next
                                                        <ChevronRight className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-center text-slate-500 py-14 text-sm bg-white rounded-2xl border border-dashed border-slate-200">
                                        No resources match your current folder or filter.
                                    </p>
                                )}

                                {/* Low-profile Non-Intrusive All-Access Pass Strip (below catalog content) */}
                                {canShowAllAccessPromo && (
                                    <div className="mt-6 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/80 via-white to-slate-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                                                <Crown className="w-4 h-4" />
                                            </span>
                                            <p className="text-xs sm:text-sm font-semibold text-slate-700">
                                                Want every paid note, PDF &amp; course unlocked in one go?
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={openPlansPicker}
                                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-indigo-600 transition whitespace-nowrap cursor-pointer flex-shrink-0"
                                        >
                                            View All-Access Pass
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Dynamic All-Access Plans Picker Modal */}
            {showPlansModal &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[9998] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
                        role="dialog"
                        aria-modal="true"
                        onClick={() => setShowPlansModal(false)}
                    >
                        <div
                            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
                                <div>
                                    <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                                        <Crown className="w-3.5 h-3.5 text-amber-500" /> All-Access Pass
                                    </div>
                                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                                        Choose Your Validity
                                    </h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowPlansModal(false)}
                                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
                                    aria-label="Close plans"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {allAccessPlans.map((plan) => {
                                    const eff = getEffectivePlanPrice(plan, plansNow || 0);
                                    const durLabel = formatPlanDuration(plan);
                                    return (
                                        <button
                                            key={plan.id}
                                            type="button"
                                            onClick={() => {
                                                setShowPlansModal(false);
                                                setSelectedPlan(plan);
                                            }}
                                            className={`text-left rounded-2xl p-4 border transition flex flex-col gap-2 cursor-pointer relative ${
                                                plan.highlighted
                                                    ? "border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20"
                                                    : "border-slate-200 bg-white hover:border-indigo-300 hover:shadow-sm"
                                            }`}
                                        >
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="font-extrabold text-slate-900 text-sm">
                                                    {plan.name}
                                                </span>
                                                {plan.highlighted && (
                                                    <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[9px] font-extrabold uppercase">
                                                        Best Value
                                                    </span>
                                                )}
                                                {eff.isOfferActive && (
                                                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[9px] font-bold inline-flex items-center gap-0.5">
                                                        <Tag className="w-2.5 h-2.5" /> {eff.offerLabel}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-baseline gap-2">
                                                <span className="text-2xl font-extrabold text-slate-900">
                                                    ₹{eff.priceINR}
                                                </span>
                                                {eff.isOfferActive && (
                                                    <span className="text-xs line-through text-slate-400 font-semibold">
                                                        ₹{eff.regularPriceINR}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-indigo-700">
                                                {plan.durationUnit === "lifetime" ||
                                                plan.durationValue === null ? (
                                                    <span className="inline-flex items-center gap-1 text-emerald-700">
                                                        <InfinityIcon className="w-3.5 h-3.5" /> Lifetime Access
                                                    </span>
                                                ) : (
                                                    <span>{durLabel}</span>
                                                )}
                                                {eff.endsInLabel && (
                                                    <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-bold">
                                                        {eff.endsInLabel}
                                                    </span>
                                                )}
                                            </div>

                                            {plan.description && (
                                                <p className="text-xs text-slate-600 leading-relaxed">
                                                    {plan.description}
                                                </p>
                                            )}

                                            <span className="mt-auto pt-2 inline-flex items-center gap-1 text-xs font-bold text-indigo-600">
                                                Select Pass <ArrowRight className="w-3.5 h-3.5" />
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            {activeResource && (
                <ResourceViewerModal
                    key={activeResource.id}
                    resource={activeResource}
                    isSignedIn={isSignedIn}
                    userEmail={userEmail}
                    onClose={() => setActiveResource(null)}
                    onUnlocked={() => {
                        void fetchPage({
                            folder: selectedFolder,
                            access: accessTab,
                            type: typeFilter,
                            q: debouncedQuery,
                            sort: sortBy,
                            page,
                        });
                    }}
                />
            )}

            {selectedPlan && (
                <AllAccessCheckoutModal
                    plan={selectedPlan}
                    isSignedIn={isSignedIn}
                    userEmail={userEmail}
                    onClose={() => setSelectedPlan(null)}
                    onCompleted={() => {
                        setSelectedPlan(null);
                        setSection("access");
                    }}
                />
            )}
        </div>
    );
}
