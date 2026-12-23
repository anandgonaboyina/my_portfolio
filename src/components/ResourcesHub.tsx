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

export default function ResourcesHub({
    initialPage,
    folderCounts,
    totalCount,
    initialFolder = "",
    visibility,
    isSignedIn,
    userEmail = "",
}: {
    initialPage: ResourcesPageDTO;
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

    // Fetch lazily only when filters/folder/page change (initial render uses SSR pageData)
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

            {/* Main Explorer Layout: Left Tree Sidebar (Desktop) + Right Paginated Content */}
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

                    {/* Right Side: Filter Bar + Paginated Cards */}
                    <div className="flex-1 min-w-0 w-full space-y-4">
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

                        {loading ? (
                            <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm bg-white rounded-2xl border border-slate-200">
                                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                                Loading page {page}...
                            </div>
                        ) : items.length > 0 ? (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                                    {items.map((item) => {
                                        const Icon = TYPE_ICON[item.type];
                                        const isPaidLocked = item.access === "paid" && !item.unlocked;
                                        const optimizedPreview = optimizeCloudinaryUrl(
                                            item.previewUrl,
                                            RESOURCE_PREVIEW_TRANSFORM
                                        );
                                        const showSocialProof = item.purchaseCount >= 5;

                                        return (
                                            <article
                                                key={item.id}
                                                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
                                            >
                                                {optimizedPreview ? (
                                                    <div className="h-32 w-full bg-slate-900 overflow-hidden relative">
                                                        <img
                                                            src={optimizedPreview}
                                                            alt={item.title}
                                                            loading="lazy"
                                                            className="w-full h-full object-cover"
                                                        />
                                                        {showSocialProof && (
                                                            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-slate-950/80 text-white text-[10px] font-bold inline-flex items-center gap-1 backdrop-blur-sm">
                                                                <Users className="w-3 h-3 text-emerald-400" />
                                                                {item.purchaseCount}+ unlocked
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="h-20 w-full bg-gradient-to-br from-indigo-50 via-blue-50 to-slate-100 flex items-center justify-center border-b border-slate-100 relative">
                                                        <Icon className="w-7 h-7 text-indigo-400" />
                                                        {showSocialProof && (
                                                            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-white/95 border border-slate-200 text-slate-700 text-[10px] font-bold inline-flex items-center gap-1 shadow-sm">
                                                                <Users className="w-3 h-3 text-emerald-600" />
                                                                {item.purchaseCount}+ unlocked
                                                            </span>
                                                        )}
                                                    </div>
                                                )}

                                                <div className="p-3.5 flex flex-col flex-1 gap-1.5">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 truncate">
                                                            {item.type} • {getEffectiveFolder(item).replaceAll("/", " › ")}
                                                        </span>
                                                        {item.access === "free" ? (
                                                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold flex-shrink-0">
                                                                Free
                                                            </span>
                                                        ) : item.unlocked ? (
                                                            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold inline-flex items-center gap-0.5 flex-shrink-0">
                                                                <CheckCircle2 className="w-3 h-3" /> Unlocked
                                                            </span>
                                                        ) : (
                                                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold flex-shrink-0">
                                                                ₹{item.priceINR}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">
                                                        {item.title}
                                                    </h3>
                                                    <p className="text-xs text-slate-600 line-clamp-2 flex-1">
                                                        {item.summary}
                                                    </p>

                                                    {item.access === "paid" && !showSocialProof && (
                                                        <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600">
                                                            <Sparkles className="w-3 h-3" />
                                                            New
                                                        </div>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => setActiveResource(item)}
                                                        className={`mt-2 w-full py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                                                            isPaidLocked
                                                                ? "bg-slate-900 text-white hover:bg-slate-800"
                                                                : "bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white"
                                                        }`}
                                                    >
                                                        {isPaidLocked && <Lock className="w-3.5 h-3.5" />}
                                                        {isPaidLocked
                                                            ? `Unlock (₹${item.priceINR})`
                                                            : item.type === "course"
                                                            ? "Watch Course"
                                                            : "Open Resource"}
                                                    </button>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>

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
