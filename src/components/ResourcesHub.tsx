"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SignInButton, UserButton } from "@clerk/nextjs";
import {
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Clock,
    Code2,
    FileText,
    Film,
    Folder,
    FolderOpen,
    Loader2,
    Lock,
    Pin,
    Play,
    Search,
    Sparkles,
    StickyNote,
    Users,
} from "lucide-react";
import {
    RESOURCE_PREVIEW_TRANSFORM,
    optimizeCloudinaryUrl,
} from "@/lib/cloudinary-url";
import type {
    FolderCountDTO,
    ResourceHighlightsDTO,
    ResourceItemDTO,
    ResourceType,
    ResourcesPageDTO,
    ResourcesVisibility,
} from "@/lib/types";
import ResourceViewerModal from "./ResourceViewerModal";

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

/**
 * Horizontal mobile auto-peek carousel (1 centered 16:9 card with neighboring card edges peeking)
 * that pauses immediately on touch or hover, and becomes a clean grid on md+ viewports.
 */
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
            if (window.innerWidth >= 768) return; // Desktop uses static grid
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
}: {
    initialPage: ResourcesPageDTO;
    highlights: ResourceHighlightsDTO;
    folderCounts: FolderCountDTO[];
    totalCount: number;
    initialFolder?: string;
    visibility: ResourcesVisibility;
    isSignedIn: boolean;
    userEmail?: string;
}) {
    const searchParams = useSearchParams();
    const initialTab = searchParams.get("tab") === "library" && isSignedIn ? "library" : "all";

    const [accessTab, setAccessTab] = useState<"all" | "free" | "paid" | "library">(initialTab);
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
    const isFirstRender = useRef(true);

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

    const accessTabs: Array<{ id: "all" | "free" | "paid" | "library"; label: string }> = [
        { id: "all", label: "All" },
        { id: "free", label: "Free" },
        { id: "paid", label: "Paid" },
        ...(isSignedIn ? [{ id: "library" as const, label: "My Purchases" }] : []),
    ];

    const items = pageData.items;
    const isCourseGrid = typeFilter === "course";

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

    return (
        <div className="space-y-5">
            {/* Header Auth Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-1.5">
                    {accessTabs.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                                setAccessTab(tab.id);
                                resetToFirstPage();
                            }}
                            className={`px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition cursor-pointer ${
                                accessTab === tab.id
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    {isSignedIn ? (
                        <UserButton />
                    ) : (
                        <SignInButton mode="modal">
                            <button
                                type="button"
                                className="px-3.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
                            >
                                Sign In
                            </button>
                        </SignInButton>
                    )}
                </div>
            </div>

            {/* Teaser Banner when Coming Soon or Empty */}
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

            {/* Main Explorer Layout: Left Tree Sidebar (Desktop) + Right Discovery & Paginated Content */}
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
                                    {selectedFolder ? selectedFolder.replaceAll("/", " › ") : "All Folders"}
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
                                        selectedFolder === "" ? "bg-indigo-600 text-white" : "text-slate-700"
                                    }`}
                                >
                                    All Resources ({totalCount})
                                </button>
                                {renderTreeNodes(folderTree)}
                            </div>
                        )}
                    </div>

                    {/* Right Side: Discovery Strips + Filter Bar + Masonry/Course Grids */}
                    <div className="flex-1 min-w-0 w-full space-y-5">
                        {/* Discovery Highlights (Root View Only) */}
                        {showHighlights && (highlights.pinned.length > 0 || highlights.recent.length > 0) && (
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

                        {/* Filter & Search Bar */}
                        <div className="space-y-3">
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
                                            setSortBy(e.target.value as "newest" | "price_asc" | "title");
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

                            {/* Section Label */}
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
                                        {items.map((item) => renderResourceCard(item, false))}
                                    </div>
                                ) : (
                                    <div className="columns-2 gap-2.5 sm:gap-4 lg:columns-3 xl:columns-4">
                                        {items.map((item) => renderResourceCard(item, true))}
                                    </div>
                                )}

                                {/* Pagination Controls (12 items per page) */}
                                {pageData.totalPages > 1 && (
                                    <div className="flex items-center justify-between gap-3 pt-2">
                                        <span className="text-xs text-slate-500 font-medium">
                                            Page {pageData.page} of {pageData.totalPages} ({pageData.total} items)
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={pageData.page <= 1}
                                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                                            >
                                                <ChevronLeft className="w-3.5 h-3.5" />
                                                Prev
                                            </button>
                                            <button
                                                type="button"
                                                disabled={pageData.page >= pageData.totalPages}
                                                onClick={() =>
                                                    setPage((p) => Math.min(pageData.totalPages, p + 1))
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
                    </div>
                </div>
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
        </div>
    );
}
