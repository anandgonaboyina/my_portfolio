"use client";

import { useMemo, useState } from "react";
import {
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    Code2,
    EyeOff,
    FileText,
    Film,
    Folder,
    FolderInput,
    FolderOpen,
    FolderPlus,
    LayoutGrid,
    List,
    Pencil,
    Pin,
    Plus,
    Search,
    StickyNote,
    Trash2,
} from "lucide-react";
import type { ResourceItemDTO, ResourceType } from "@/lib/types";

interface TreeNode {
    name: string;
    fullPath: string;
    count: number;
    children: TreeNode[];
}

const TYPE_ICON: Record<ResourceType, typeof FileText> = {
    note: StickyNote,
    pdf: FileText,
    script: Code2,
    course: Film,
};

function normalizePath(raw?: string): string {
    if (!raw) return "";
    return raw
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean)
        .join("/");
}

function buildTree(items: ResourceItemDTO[], extraFolders: string[]): TreeNode[] {
    type Mutable = {
        name: string;
        fullPath: string;
        count: number;
        childrenMap: Map<string, Mutable>;
    };
    const rootMap = new Map<string, Mutable>();

    const ensurePath = (folderPath: string, incrementCount: boolean) => {
        const parts = normalizePath(folderPath).split("/").filter(Boolean);
        let curMap = rootMap;
        let acc = "";
        for (const part of parts) {
            acc = acc ? `${acc}/${part}` : part;
            let node = curMap.get(part);
            if (!node) {
                node = { name: part, fullPath: acc, count: 0, childrenMap: new Map() };
                curMap.set(part, node);
            }
            if (incrementCount) node.count += 1;
            curMap = node.childrenMap;
        }
    };

    items.forEach((item) => ensurePath(item.folderPath || "", true));
    extraFolders.forEach((fp) => ensurePath(fp, false));

    const toArray = (map: Map<string, Mutable>): TreeNode[] =>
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

interface ResourcesFileExplorerProps {
    resources: ResourceItemDTO[];
    existingFolders: string[];
    onNewItemInFolder: (folderPath: string) => void;
    onEditItem: (item: ResourceItemDTO) => void;
    onDeleteItem: (item: ResourceItemDTO) => void;
    onTogglePublished: (item: ResourceItemDTO) => void;
    onTogglePinned?: (item: ResourceItemDTO) => void;
    onMoveItem: (item: ResourceItemDTO, newFolderPath: string) => Promise<void>;
    onRenameFolder: (oldPath: string, newPath: string) => Promise<void>;
    onRequestDeleteFolder: (folderPath: string, count: number) => void;
}

export default function ResourcesFileExplorer({
    resources,
    existingFolders,
    onNewItemInFolder,
    onEditItem,
    onDeleteItem,
    onTogglePublished,
    onTogglePinned,
    onMoveItem,
    onRenameFolder,
    onRequestDeleteFolder,
}: ResourcesFileExplorerProps) {
    const [activeFolder, setActiveFolder] = useState<string>("");
    const [expanded, setExpanded] = useState<Set<string>>(
        () => new Set(["CS Notes", "JEE Notes", "Scripts & Shortcuts", "Courses", "Hardware & IoT"])
    );
    const [virtualFolders, setVirtualFolders] = useState<string[]>([]);
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
    const [searchQuery, setSearchQuery] = useState("");

    // Inline modals/prompts
    const [newFolderParent, setNewFolderParent] = useState<string | null>(null);
    const [newFolderName, setNewFolderName] = useState("");
    const [renameTarget, setRenameTarget] = useState<{ oldPath: string; value: string } | null>(null);
    const [moveTarget, setMoveTarget] = useState<{ item: ResourceItemDTO; value: string } | null>(null);

    const tree = useMemo(
        () => buildTree(resources, virtualFolders),
        [resources, virtualFolders]
    );

    const allKnownFolders = useMemo(() => {
        const set = new Set<string>([...existingFolders, ...virtualFolders]);
        return Array.from(set).sort();
    }, [existingFolders, virtualFolders]);

    // Breadcrumb segments
    const breadcrumbs = useMemo(() => {
        const parts = normalizePath(activeFolder).split("/").filter(Boolean);
        return parts.map((name, idx) => ({
            name,
            path: parts.slice(0, idx + 1).join("/"),
        }));
    }, [activeFolder]);

    // Immediate child subfolders of activeFolder
    const directSubfolders = useMemo(() => {
        const prefix = activeFolder ? `${activeFolder}/` : "";
        const map = new Map<string, number>();

        const collect = (nodes: TreeNode[]) => {
            for (const n of nodes) {
                if (activeFolder === "") {
                    map.set(n.fullPath, n.count);
                } else if (n.fullPath.startsWith(prefix)) {
                    const rest = n.fullPath.slice(prefix.length);
                    if (!rest.includes("/")) {
                        map.set(n.fullPath, n.count);
                    }
                }
                if (n.children.length > 0) collect(n.children);
            }
        };
        collect(tree);

        return Array.from(map.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([fullPath, count]) => ({
                fullPath,
                name: fullPath.split("/").pop() || fullPath,
                count,
            }));
    }, [tree, activeFolder]);

    // Files inside current folder (when searching, search across all folders)
    const visibleItems = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return resources.filter((item) => {
            const norm = normalizePath(item.folderPath);
            if (q) {
                const match =
                    item.title.toLowerCase().includes(q) ||
                    item.summary.toLowerCase().includes(q) ||
                    norm.toLowerCase().includes(q) ||
                    item.tags.some((t) => t.toLowerCase().includes(q));
                if (!match) return false;
                if (activeFolder && norm !== activeFolder && !norm.startsWith(`${activeFolder}/`)) {
                    return false;
                }
                return true;
            }
            return norm === activeFolder;
        });
    }, [resources, activeFolder, searchQuery]);

    const toggleExpand = (path: string) => {
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(path)) next.delete(path);
            else next.add(path);
            return next;
        });
    };

    const handleCreateFolder = () => {
        const cleaned = newFolderName.trim().replaceAll("/", " ");
        if (!cleaned) return;
        const full = newFolderParent ? `${newFolderParent}/${cleaned}` : cleaned;
        setVirtualFolders((prev) => (prev.includes(full) ? prev : [...prev, full]));
        if (newFolderParent) {
            setExpanded((prev) => new Set(prev).add(newFolderParent));
        }
        setActiveFolder(full);
        setNewFolderParent(null);
        setNewFolderName("");
    };

    const renderTree = (nodes: TreeNode[], depth = 0) => (
        <ul className="space-y-0.5">
            {nodes.map((node) => {
                const isOpen = expanded.has(node.fullPath);
                const isSelected = activeFolder === node.fullPath;
                const hasChildren = node.children.length > 0;

                return (
                    <li key={node.fullPath}>
                        <div
                            className={`group flex items-center gap-1 rounded-lg px-1.5 py-1.5 text-xs transition ${
                                isSelected
                                    ? "bg-indigo-600 text-white shadow-sm"
                                    : "text-slate-700 hover:bg-slate-100"
                            }`}
                            style={{ paddingLeft: `${depth * 12 + 6}px` }}
                        >
                            {hasChildren ? (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        toggleExpand(node.fullPath);
                                    }}
                                    className="p-0.5 opacity-75 hover:opacity-100 cursor-pointer"
                                    aria-label={isOpen ? "Collapse folder" : "Expand folder"}
                                >
                                    {isOpen ? (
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
                                    setActiveFolder(node.fullPath);
                                    if (hasChildren) {
                                        setExpanded((prev) => new Set(prev).add(node.fullPath));
                                    }
                                    setMobileDrawerOpen(false);
                                }}
                                className="flex-1 flex items-center justify-between gap-1.5 min-w-0 text-left font-semibold cursor-pointer"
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
                                    className={`text-[10px] px-1.5 py-0.5 rounded-full flex-shrink-0 group-hover:hidden ${
                                        isSelected
                                            ? "bg-white/20 text-white"
                                            : "bg-slate-200/80 text-slate-600"
                                    }`}
                                >
                                    {node.count}
                                </span>
                            </button>

                            {/* Quick hover actions */}
                            <div className="hidden group-hover:flex items-center gap-0.5 flex-shrink-0">
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setNewFolderParent(node.fullPath);
                                        setNewFolderName("");
                                    }}
                                    title="New subfolder"
                                    className={`p-1 rounded cursor-pointer ${
                                        isSelected ? "hover:bg-white/20" : "hover:bg-slate-200 text-slate-600"
                                    }`}
                                >
                                    <FolderPlus className="w-3 h-3" />
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setRenameTarget({ oldPath: node.fullPath, value: node.fullPath });
                                    }}
                                    title="Rename or Move folder"
                                    className={`p-1 rounded cursor-pointer ${
                                        isSelected ? "hover:bg-white/20" : "hover:bg-slate-200 text-blue-600"
                                    }`}
                                >
                                    <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onRequestDeleteFolder(node.fullPath, node.count);
                                    }}
                                    title="Delete folder"
                                    className={`p-1 rounded cursor-pointer ${
                                        isSelected ? "hover:bg-white/20" : "hover:bg-rose-100 text-rose-600"
                                    }`}
                                >
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            </div>
                        </div>

                        {hasChildren && isOpen && renderTree(node.children, depth + 1)}
                    </li>
                );
            })}
        </ul>
    );

    return (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            {/* Explorer Split Pane */}
            <div className="flex flex-col lg:flex-row min-h-[420px]">
                {/* Desktop Left Pane: Folder Tree */}
                <aside className="hidden lg:flex flex-col w-64 xl:w-72 flex-shrink-0 border-r border-slate-200 bg-slate-50/60 p-3 space-y-2">
                    <div className="flex items-center justify-between px-1.5 pb-1.5 border-b border-slate-200/80">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Folders
                        </span>
                        <button
                            type="button"
                            onClick={() => {
                                setNewFolderParent("");
                                setNewFolderName("");
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                            title="Create root folder"
                        >
                            <FolderPlus className="w-3.5 h-3.5" /> New
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => setActiveFolder("")}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                            activeFolder === ""
                                ? "bg-indigo-600 text-white shadow-sm"
                                : "text-slate-700 hover:bg-slate-200/70"
                        }`}
                    >
                        <span>All Resources</span>
                        <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                activeFolder === ""
                                    ? "bg-white/20 text-white"
                                    : "bg-slate-200 text-slate-600"
                            }`}
                        >
                            {resources.length}
                        </span>
                    </button>

                    <div className="flex-1 overflow-y-auto pr-0.5">{renderTree(tree)}</div>
                </aside>

                {/* Mobile Collapsible Folder Drawer Toggle */}
                <div className="lg:hidden border-b border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                    <button
                        type="button"
                        onClick={() => setMobileDrawerOpen((v) => !v)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800"
                    >
                        <span className="inline-flex items-center gap-2 truncate">
                            <FolderOpen className="w-4 h-4 text-amber-500 flex-shrink-0" />
                            <span className="truncate">
                                {activeFolder ? activeFolder.replaceAll("/", " › ") : "All Resources"}
                            </span>
                        </span>
                        <ChevronDown
                            className={`w-4 h-4 text-slate-500 transition-transform ${
                                mobileDrawerOpen ? "rotate-180" : ""
                            }`}
                        />
                    </button>

                    {mobileDrawerOpen && (
                        <div className="bg-white border border-slate-200 rounded-xl p-2 space-y-1 max-h-64 overflow-y-auto">
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveFolder("");
                                    setMobileDrawerOpen(false);
                                }}
                                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                                    activeFolder === "" ? "bg-indigo-600 text-white" : "text-slate-700"
                                }`}
                            >
                                All Resources ({resources.length})
                            </button>
                            {renderTree(tree)}
                        </div>
                    )}
                </div>

                {/* Right Pane: Breadcrumb + Toolbar + Subfolders + Files */}
                <div className="flex-1 min-w-0 flex flex-col">
                    {/* Breadcrumb Bar */}
                    <div className="px-3.5 sm:px-4 py-2.5 border-b border-slate-200 bg-slate-50/40 flex items-center gap-1 overflow-x-auto hide-scrollbar text-xs">
                        <button
                            type="button"
                            onClick={() => setActiveFolder("")}
                            className={`font-bold whitespace-nowrap px-1.5 py-0.5 rounded hover:bg-slate-200/70 cursor-pointer ${
                                activeFolder === "" ? "text-indigo-700" : "text-slate-600"
                            }`}
                        >
                            All Resources
                        </button>
                        {breadcrumbs.map((crumb, idx) => (
                            <span key={crumb.path} className="inline-flex items-center gap-1 flex-shrink-0">
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                                <button
                                    type="button"
                                    onClick={() => setActiveFolder(crumb.path)}
                                    className={`font-semibold whitespace-nowrap px-1.5 py-0.5 rounded hover:bg-slate-200/70 cursor-pointer ${
                                        idx === breadcrumbs.length - 1
                                            ? "text-indigo-700 font-bold"
                                            : "text-slate-600"
                                    }`}
                                >
                                    {crumb.name}
                                </button>
                            </span>
                        ))}
                    </div>

                    {/* Compact Action Toolbar */}
                    <div className="px-3.5 sm:px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => onNewItemInFolder(activeFolder)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition cursor-pointer whitespace-nowrap"
                            >
                                <Plus className="w-3.5 h-3.5" /> New Item Here
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setNewFolderParent(activeFolder);
                                    setNewFolderName("");
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer whitespace-nowrap"
                            >
                                <FolderPlus className="w-3.5 h-3.5 text-amber-500" /> New Folder
                            </button>
                        </div>

                        <div className="flex items-center gap-1.5 flex-1 sm:flex-initial justify-end">
                            <div className="relative flex-1 sm:w-44 min-w-[120px]">
                                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search..."
                                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                                />
                            </div>
                            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                                <button
                                    type="button"
                                    onClick={() => setViewMode("grid")}
                                    title="Grid view"
                                    className={`p-1 rounded-md cursor-pointer ${
                                        viewMode === "grid"
                                            ? "bg-white text-indigo-600 shadow-sm"
                                            : "text-slate-500"
                                    }`}
                                >
                                    <LayoutGrid className="w-3.5 h-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode("list")}
                                    title="Compact list view"
                                    className={`p-1 rounded-md cursor-pointer ${
                                        viewMode === "list"
                                            ? "bg-white text-indigo-600 shadow-sm"
                                            : "text-slate-500"
                                    }`}
                                >
                                    <List className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Inline New Folder Box */}
                    {newFolderParent !== null && (
                        <div className="px-3.5 sm:px-4 py-2.5 bg-amber-50/70 border-b border-amber-200 flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-amber-900">
                                New folder in{" "}
                                <code className="font-mono">{newFolderParent || "Root"}</code>:
                            </span>
                            <input
                                type="text"
                                autoFocus
                                value={newFolderName}
                                onChange={(e) => setNewFolderName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") handleCreateFolder();
                                    if (e.key === "Escape") setNewFolderParent(null);
                                }}
                                placeholder="e.g. Dynamic Programming"
                                className="flex-1 min-w-[160px] px-2.5 py-1 rounded-lg border border-amber-300 bg-white text-xs"
                            />
                            <button
                                type="button"
                                onClick={handleCreateFolder}
                                className="px-3 py-1 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer"
                            >
                                Create
                            </button>
                            <button
                                type="button"
                                onClick={() => setNewFolderParent(null)}
                                className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-600 text-xs cursor-pointer"
                            >
                                Cancel
                            </button>
                        </div>
                    )}

                    {/* Contents Area: Subfolders First, Then Files */}
                    <div className="p-3.5 sm:p-4 flex-1 space-y-4">
                        {/* Subfolders */}
                        {directSubfolders.length > 0 && !searchQuery.trim() && (
                            <div className="space-y-2">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Folders ({directSubfolders.length})
                                </div>
                                <div
                                    className={
                                        viewMode === "grid"
                                            ? "grid grid-cols-2 sm:grid-cols-3 gap-2.5"
                                            : "space-y-1.5"
                                    }
                                >
                                    {directSubfolders.map((sub) => (
                                        <div
                                            key={sub.fullPath}
                                            className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-indigo-50/60 hover:border-indigo-300 transition"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setActiveFolder(sub.fullPath);
                                                    setExpanded((prev) =>
                                                        activeFolder
                                                            ? new Set(prev).add(activeFolder)
                                                            : prev
                                                    );
                                                }}
                                                className="flex-1 flex items-center gap-2 min-w-0 text-left cursor-pointer"
                                            >
                                                <Folder className="w-4 h-4 text-amber-500 flex-shrink-0" />
                                                <div className="min-w-0">
                                                    <div className="text-xs font-bold text-slate-800 truncate">
                                                        {sub.name}
                                                    </div>
                                                    <div className="text-[10px] text-slate-500">
                                                        {sub.count} item{sub.count === 1 ? "" : "s"}
                                                    </div>
                                                </div>
                                            </button>
                                            <div className="flex items-center gap-0.5 flex-shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setRenameTarget({
                                                            oldPath: sub.fullPath,
                                                            value: sub.fullPath,
                                                        })
                                                    }
                                                    title="Rename / Move folder"
                                                    className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-white cursor-pointer"
                                                >
                                                    <Pencil className="w-3 h-3" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onRequestDeleteFolder(sub.fullPath, sub.count)
                                                    }
                                                    title="Delete folder"
                                                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-white cursor-pointer"
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Files / Resources */}
                        <div className="space-y-2">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {searchQuery.trim()
                                    ? `Search Results (${visibleItems.length})`
                                    : `Items Here (${visibleItems.length})`}
                            </div>

                            {visibleItems.length === 0 ? (
                                <div className="py-10 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/40 space-y-2">
                                    <p className="text-xs text-slate-500">
                                        {searchQuery.trim()
                                            ? "No resources match your search."
                                            : directSubfolders.length > 0
                                            ? "Open a subfolder above or add an item directly here."
                                            : "This folder is empty."}
                                    </p>
                                    {!searchQuery.trim() && (
                                        <button
                                            type="button"
                                            onClick={() => onNewItemInFolder(activeFolder)}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
                                        >
                                            <Plus className="w-3.5 h-3.5" /> Add item in{" "}
                                            {activeFolder ? activeFolder.split("/").pop() : "Root"}
                                        </button>
                                    )}
                                </div>
                            ) : viewMode === "grid" ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {visibleItems.map((item) => {
                                        const Icon = TYPE_ICON[item.type];
                                        return (
                                            <div
                                                key={item.id}
                                                className="border border-slate-200 rounded-xl p-3 bg-white hover:shadow-sm transition flex flex-col gap-2"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex items-start gap-2 min-w-0">
                                                        <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                                                            <Icon className="w-4 h-4" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                                                {item.title}
                                                            </h4>
                                                            <p className="text-[10px] text-slate-400 font-mono truncate">
                                                                /{item.slug}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <span
                                                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0 ${
                                                            item.access === "free"
                                                                ? "bg-emerald-100 text-emerald-700"
                                                                : "bg-amber-100 text-amber-800"
                                                        }`}
                                                    >
                                                        {item.access === "free"
                                                            ? "Free"
                                                            : `₹${item.priceINR}`}
                                                    </span>
                                                </div>

                                                <p className="text-[11px] text-slate-600 line-clamp-2">
                                                    {item.summary}
                                                </p>

                                                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-slate-100 mt-auto">
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => onTogglePublished(item)}
                                                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                                                                item.published
                                                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                                    : "bg-slate-100 text-slate-600 border border-slate-200"
                                                            }`}
                                                        >
                                                            {item.published ? (
                                                                <CheckCircle2 className="w-3 h-3" />
                                                            ) : (
                                                                <EyeOff className="w-3 h-3" />
                                                            )}
                                                            {item.published ? "Live" : "Draft"}
                                                        </button>
                                                        {onTogglePinned && (
                                                            <button
                                                                type="button"
                                                                onClick={() => onTogglePinned(item)}
                                                                title={item.pinned ? "Unpin highlight" : "Pin to highlights"}
                                                                className={`p-1 rounded-full border cursor-pointer transition ${
                                                                    item.pinned
                                                                        ? "bg-amber-100 text-amber-700 border-amber-300"
                                                                        : "bg-slate-50 text-slate-400 border-slate-200 hover:text-amber-600"
                                                                }`}
                                                            >
                                                                <Pin className={`w-3 h-3 ${item.pinned ? "fill-current" : ""}`} />
                                                            </button>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setMoveTarget({
                                                                    item,
                                                                    value: item.folderPath || "",
                                                                })
                                                            }
                                                            title="Move item to folder"
                                                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                                                        >
                                                            <FolderInput className="w-3 h-3" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => onEditItem(item)}
                                                            className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                                        >
                                                            <Pencil className="w-3 h-3" /> Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => onDeleteItem(item)}
                                                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                                            title="Delete item"
                                                        >
                                                            <Trash2 className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                                    {visibleItems.map((item) => {
                                        const Icon = TYPE_ICON[item.type];
                                        return (
                                            <div
                                                key={item.id}
                                                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 bg-white hover:bg-slate-50"
                                            >
                                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                                    <Icon className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                                                    <span className="text-xs font-bold text-slate-900 truncate">
                                                        {item.title}
                                                    </span>
                                                    <span
                                                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold flex-shrink-0 ${
                                                            item.access === "free"
                                                                ? "bg-emerald-100 text-emerald-700"
                                                                : "bg-amber-100 text-amber-800"
                                                        }`}
                                                    >
                                                        {item.access === "free"
                                                            ? "Free"
                                                            : `₹${item.priceINR}`}
                                                    </span>
                                                    {!item.published && (
                                                        <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[9px] font-bold">
                                                            Draft
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1 flex-shrink-0">
                                                    {onTogglePinned && (
                                                        <button
                                                            type="button"
                                                            onClick={() => onTogglePinned(item)}
                                                            title={item.pinned ? "Unpin highlight" : "Pin to highlights"}
                                                            className={`p-1.5 rounded cursor-pointer ${
                                                                item.pinned
                                                                    ? "bg-amber-100 text-amber-700"
                                                                    : "bg-slate-100 text-slate-400 hover:text-amber-600"
                                                            }`}
                                                        >
                                                            <Pin className={`w-3 h-3 ${item.pinned ? "fill-current" : ""}`} />
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => onTogglePublished(item)}
                                                        className="px-2 py-1 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold cursor-pointer"
                                                    >
                                                        {item.published ? "Unpublish" : "Publish"}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setMoveTarget({
                                                                item,
                                                                value: item.folderPath || "",
                                                            })
                                                        }
                                                        className="p-1.5 rounded bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                                                        title="Move"
                                                    >
                                                        <FolderInput className="w-3 h-3" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onEditItem(item)}
                                                        className="p-1.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                                                        title="Edit"
                                                    >
                                                        <Pencil className="w-3 h-3" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onDeleteItem(item)}
                                                        className="p-1.5 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                                        title="Delete"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Rename / Move Folder Modal */}
            {renameTarget && (
                <div
                    className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                Rename / Move Folder
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                All nested subfolders and items under{" "}
                                <code className="font-mono">{renameTarget.oldPath}</code> will move automatically.
                            </p>
                        </div>
                        <input
                            type="text"
                            autoFocus
                            list="explorer-folder-list"
                            value={renameTarget.value}
                            onChange={(e) =>
                                setRenameTarget({ ...renameTarget, value: e.target.value })
                            }
                            placeholder="New folder path (empty = Root)"
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setRenameTarget(null)}
                                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={async () => {
                                    const { oldPath, value } = renameTarget;
                                    setRenameTarget(null);
                                    await onRenameFolder(oldPath, value);
                                    if (activeFolder === oldPath) {
                                        setActiveFolder(normalizePath(value));
                                    }
                                }}
                                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                            >
                                Save Path
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Move Single Item Modal */}
            {moveTarget && (
                <div
                    className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4">
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                Move &ldquo;{moveTarget.item.title}&rdquo;
                            </h3>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Choose an existing folder or type a new folder path (use <code className="font-mono">/</code> for subfolders).
                            </p>
                        </div>
                        <input
                            type="text"
                            autoFocus
                            list="explorer-folder-list"
                            value={moveTarget.value}
                            onChange={(e) =>
                                setMoveTarget({ ...moveTarget, value: e.target.value })
                            }
                            placeholder="e.g. CS Notes/DSA/Graphs"
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setMoveTarget(null)}
                                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={async () => {
                                    const { item, value } = moveTarget;
                                    setMoveTarget(null);
                                    await onMoveItem(item, value);
                                }}
                                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                            >
                                Move Item
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <datalist id="explorer-folder-list">
                {allKnownFolders.map((fp) => (
                    <option key={fp} value={fp} />
                ))}
            </datalist>
        </div>
    );
}
