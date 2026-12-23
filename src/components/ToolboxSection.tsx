"use client";

import { useMemo, useState } from "react";
import {
    Check,
    Code2,
    Copy,
    Download,
    ExternalLink,
    Pin,
    Search,
    Sparkles,
    Wrench,
} from "lucide-react";
import type { ToolboxItemDTO, ToolkitCategoryDTO } from "@/lib/types";

export default function ToolboxSection({
    items,
    categories,
}: {
    items: ToolboxItemDTO[];
    categories: ToolkitCategoryDTO[];
}) {
    const [category, setCategory] = useState<string>("all");
    const [query, setQuery] = useState("");
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Derive displayed categories from DB records plus any legacy item category strings
    const categoryNames = useMemo(() => {
        const set = new Set<string>();
        categories.forEach((c) => {
            if (c.name.trim()) set.add(c.name.trim());
        });
        items.forEach((i) => {
            if (i.category.trim()) set.add(i.category.trim());
        });
        return Array.from(set);
    }, [categories, items]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return items.filter((item) => {
            if (category !== "all" && item.category !== category) return false;
            if (!q) return true;
            return (
                item.title.toLowerCase().includes(q) ||
                item.summary.toLowerCase().includes(q) ||
                item.category.toLowerCase().includes(q) ||
                item.origin.toLowerCase().includes(q) ||
                item.tags.some((t) => t.toLowerCase().includes(q))
            );
        });
    }, [items, category, query]);

    const handleCopy = async (id: string, text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedId(id);
            setTimeout(() => setCopiedId(null), 2000);
        } catch {
            // ignore clipboard failure gracefully
        }
    };

    return (
        <div className="space-y-4">
            {/* Header Intro */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        <Wrench className="w-3 h-3" />
                        Open Public Toolkit · No Sign-In Required
                    </div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                        Scripts, Utilities &amp; Daily Dev Tools
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                        Personal scripts, browser extensions, ESP32 snippets, dev modules, and workflows I built or rely on every day.
                    </p>
                </div>

                <div className="relative w-full sm:w-64 flex-shrink-0">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search toolkit..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                </div>
            </div>

            {/* Dynamic Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
                <button
                    type="button"
                    onClick={() => setCategory("all")}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                        category === "all"
                            ? "bg-slate-900 text-white shadow-sm"
                            : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                >
                    All ({items.length})
                </button>
                {categoryNames.map((cat) => {
                    const count = items.filter((i) => i.category === cat).length;
                    return (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setCategory(cat)}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                                category === cat
                                    ? "bg-indigo-600 text-white shadow-sm"
                                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                            }`}
                        >
                            {cat} {count > 0 ? `(${count})` : ""}
                        </button>
                    );
                })}
            </div>

            {/* Cards Grid */}
            {filtered.length === 0 ? (
                <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center space-y-1.5">
                    <Wrench className="w-7 h-7 text-slate-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-700">
                        {items.length === 0 ? "Toolkit items coming soon" : "No tools match your filter"}
                    </p>
                    <p className="text-xs text-slate-500">
                        {items.length === 0
                            ? "Add scripts, extensions, and utilities from Resources Admin → Toolkit."
                            : "Try another category or clear your search query."}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filtered.map((item) => {
                        const isBuiltByMe = item.origin === "Built by Me";
                        const primaryLink = item.externalUrl || item.repoUrl || item.downloadUrl;

                        return (
                            <article
                                key={item.id}
                                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition flex flex-col gap-3"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                                        {item.category}
                                    </span>
                                    <div className="flex items-center gap-1">
                                        {item.pinned && (
                                            <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold inline-flex items-center gap-0.5">
                                                <Pin className="w-2.5 h-2.5 fill-current" /> Pinned
                                            </span>
                                        )}
                                        <span
                                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-0.5 ${
                                                isBuiltByMe
                                                    ? "bg-emerald-100 text-emerald-800"
                                                    : "bg-slate-100 text-slate-600"
                                            }`}
                                        >
                                            {isBuiltByMe && <Sparkles className="w-2.5 h-2.5" />}
                                            {isBuiltByMe ? "Built by Me" : "Explored"}
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug">
                                        {item.title}
                                    </h3>
                                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                                        {item.summary}
                                    </p>
                                </div>

                                {item.codeSnippet && (
                                    <div className="rounded-xl bg-slate-950 text-slate-100 overflow-hidden border border-slate-800">
                                        <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 border-b border-slate-800 text-[10px] text-slate-400">
                                            <span className="inline-flex items-center gap-1 font-semibold">
                                                <Code2 className="w-3 h-3" /> Snippet
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleCopy(`code-${item.id}`, item.codeSnippet)
                                                }
                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                                            >
                                                {copiedId === `code-${item.id}` ? (
                                                    <>
                                                        <Check className="w-3 h-3 text-emerald-400" /> Copied
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="w-3 h-3" /> Copy
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                        <pre className="p-3 text-[11px] font-mono overflow-x-auto max-h-40 whitespace-pre">
                                            {item.codeSnippet}
                                        </pre>
                                    </div>
                                )}

                                {item.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                        {item.tags.map((tag) => (
                                            <span
                                                key={tag}
                                                className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold"
                                            >
                                                #{tag}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 mt-auto">
                                    {item.repoUrl && (
                                        <a
                                            href={item.repoUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 inline-flex items-center gap-1"
                                        >
                                            Repo <ExternalLink className="w-3 h-3" />
                                        </a>
                                    )}
                                    {item.downloadUrl && (
                                        <a
                                            href={item.downloadUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-700 inline-flex items-center gap-1"
                                        >
                                            <Download className="w-3 h-3" /> Download
                                        </a>
                                    )}
                                    {item.externalUrl && (
                                        <a
                                            href={item.externalUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100 inline-flex items-center gap-1"
                                        >
                                            Open <ExternalLink className="w-3 h-3" />
                                        </a>
                                    )}
                                    {primaryLink && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                void handleCopy(`link-${item.id}`, primaryLink)
                                            }
                                            className="ml-auto px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                            title="Copy link"
                                        >
                                            {copiedId === `link-${item.id}` ? (
                                                <>
                                                    <Check className="w-3 h-3 text-emerald-600" /> Copied
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="w-3 h-3" /> Link
                                                </>
                                            )}
                                        </button>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
