"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SignInButton, UserButton } from "@clerk/nextjs";
import {
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    Clock,
    Code2,
    FileText,
    Film,
    Folder,
    FolderOpen,
    Lock,
    Search,
    StickyNote,
} from "lucide-react";
import type { ResourceItemDTO, ResourceType, ResourcesVisibility } from "@/lib/types";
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

function buildFolderTree(items: ResourceItemDTO[]): FolderNode[] {
    type MutableNode = {
        name: string;
        fullPath: string;
        count: number;
        childrenMap: Map<string, MutableNode>;
    };
    const rootMap = new Map<string, MutableNode>();

    for (const item of items) {
        const parts = getEffectiveFolder(item).split("/").filter(Boolean);
        let currentMap = rootMap;
        let pathAcc = "";
        for (const part of parts) {
            pathAcc = pathAcc ? `${pathAcc}/${part}` : part;
            let node = currentMap.get(part);
            if (!node) {
                node = { name: part, fullPath: pathAcc, count: 0, childrenMap: new Map() };
                currentMap.set(part, node);
            }
            node.count += 1;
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
    resources,
    visibility,
    isSignedIn,
    userEmail = "",
}: {
    resources: ResourceItemDTO[];
    visibility: ResourcesVisibility;
    isSignedIn: boolean;
    userEmail?: string;
}) {
    const searchParams = useSearchParams();
    const initialTab = searchParams.get("tab") === "library" && isSignedIn ? "library" : "all";

    const [accessTab, setAccessTab] = useState<"all" | "free" | "paid" | "library">(initialTab);
    const [typeFilter, setTypeFilter] = useState<"all" | ResourceType>("all");
    const [selectedFolder, setSelectedFolder] = useState<string>("");
    const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
    const [mobileFoldersOpen, setMobileFoldersOpen] = useState(false);
    const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "title">("newest");
    const [query, setQuery] = useState("");
    const [activeResource, setActiveResource] = useState<ResourceItemDTO | null>(null);

    const folderTree = useMemo(() => buildFolderTree(resources), [resources]);

    const toggleExpand = (path: string) => {
        setExpandedFolders((prev) => {
            const next = new Set(prev);
            if (next.has(path)) next.delete(path);
            else next.add(path);
            return next;
        });
    };

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        const list = resources.filter((item) => {
            if (accessTab === "free" && item.access !== "free") return false;
            if (accessTab === "paid" && item.access !== "paid") return false;
            if (accessTab === "library" && !item.unlocked) return false;
            if (typeFilter !== "all" && item.type !== typeFilter) return false;
            if (selectedFolder) {
                const eff = getEffectiveFolder(item);
                if (eff !== selectedFolder && !eff.startsWith(`${selectedFolder}/`)) {
                    return false;
                }
            }
            if (!q) return true;
            return (
                item.title.toLowerCase().includes(q) ||
                item.summary.toLowerCase().includes(q) ||
                item.category.toLowerCase().includes(q) ||
                (item.folderPath || "").toLowerCase().includes(q) ||
                item.tags.some((t) => t.toLowerCase().includes(q))
            );
        });

        const sorted = [...list];
        if (sortBy === "price_asc") {
            sorted.sort((a, b) => a.priceINR - b.priceINR);
        } else if (sortBy === "title") {
            sorted.sort((a, b) => a.title.localeCompare(b.title));
        } else {
            sorted.sort((a, b) => a.order - b.order);
        }
        return sorted;
    }, [resources, accessTab, typeFilter, selectedFolder, query, sortBy]);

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
                                onClick={() => {
                                    setSelectedFolder(node.fullPath);
                                    if (hasChildren) {
                                        setExpandedFolders((prev) => new Set(prev).add(node.fullPath));
                                    }
                                    setMobileFoldersOpen(false);
                                }}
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
        ...(isSignedIn ? [{ id: "library" as const, label: "My Library" }] : []),
    ];

    return (
        <div className="space-y-5">
            {/* Header Auth Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-1.5">
                    {accessTabs.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setAccessTab(tab.id)}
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
            {(visibility === "coming_soon" || resources.length === 0) && (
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

            {/* Main Explorer Layout: Left Tree Sidebar (Desktop) + Right Content */}
            {resources.length > 0 && (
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
                                    onClick={() => setSelectedFolder("")}
                                    className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                                >
                                    Reset
                                </button>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => setSelectedFolder("")}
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
                                {resources.length}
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
                                    onClick={() => {
                                        setSelectedFolder("");
                                        setMobileFoldersOpen(false);
                                    }}
                                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                                        selectedFolder === "" ? "bg-indigo-600 text-white" : "text-slate-700"
                                    }`}
                                >
                                    All Resources ({resources.length})
                                </button>
                                {renderTreeNodes(folderTree)}
                            </div>
                        )}
                    </div>

                    {/* Right Side: Filter Bar + Cards */}
                    <div className="flex-1 min-w-0 w-full space-y-4">
                        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
                            <div className="flex flex-wrap gap-1.5">
                                {TYPE_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => setTypeFilter(opt.value)}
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
                                        onChange={(e) => setQuery(e.target.value)}
                                        placeholder="Search..."
                                        className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                                    />
                                </div>
                                <select
                                    value={sortBy}
                                    onChange={(e) =>
                                        setSortBy(e.target.value as "newest" | "price_asc" | "title")
                                    }
                                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                                    aria-label="Sort resources"
                                >
                                    <option value="newest">Newest</option>
                                    <option value="price_asc">Price: Low → High</option>
                                    <option value="title">Title</option>
                                </select>
                            </div>
                        </div>

                        {filtered.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                                {filtered.map((item) => {
                                    const Icon = TYPE_ICON[item.type];
                                    const isPaidLocked = item.access === "paid" && !item.unlocked;

                                    return (
                                        <article
                                            key={item.id}
                                            className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
                                        >
                                            {item.previewUrl ? (
                                                <div className="h-32 w-full bg-slate-900 overflow-hidden relative">
                                                    <img
                                                        src={item.previewUrl}
                                                        alt={item.title}
                                                        loading="lazy"
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>
                                            ) : (
                                                <div className="h-20 w-full bg-gradient-to-br from-indigo-50 via-blue-50 to-slate-100 flex items-center justify-center border-b border-slate-100">
                                                    <Icon className="w-7 h-7 text-indigo-400" />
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
                />
            )}
        </div>
    );
}
