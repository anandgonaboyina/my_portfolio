"use client";

import { useMemo, useState } from "react";
import { z } from "zod";
import {
    Check,
    Copy,
    FileJson,
    AlertCircle,
    ArrowRight,
    Save,
    X,
    Loader2,
} from "lucide-react";
import { useToast } from "./Toast";

interface JsonImportModalProps<T> {
    open: boolean;
    title: string;
    description?: string;
    template: unknown;
    schema: z.ZodType<T>;
    existingPreview?: Record<string, unknown> | null;
    allowDirectSave?: boolean;
    directSaveLabel?: string;
    onClose: () => void;
    onPopulate: (data: T) => void;
    onDirectSave?: (data: T) => Promise<void>;
}

export default function JsonImportModal<T extends Record<string, unknown>>({
    open,
    title,
    description = "Copy the schema template, ask any AI to fill it with your content, then paste the resulting JSON here to preview and import.",
    template,
    schema,
    existingPreview,
    allowDirectSave = false,
    directSaveLabel = "Direct Save to DB",
    onClose,
    onPopulate,
    onDirectSave,
}: JsonImportModalProps<T>) {
    const toast = useToast();
    const [rawText, setRawText] = useState("");
    const [copiedMode, setCopiedMode] = useState<"current" | "template" | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const hasExisting = Boolean(existingPreview && Object.keys(existingPreview).length > 0);
    const templateJson = useMemo(() => JSON.stringify(template, null, 2), [template]);
    const currentJson = useMemo(
        () => (hasExisting ? JSON.stringify(existingPreview, null, 2) : ""),
        [hasExisting, existingPreview]
    );
    const primaryCopyJson = hasExisting ? currentJson : templateJson;

    const validation = useMemo<{
        parsed: T | null;
        error: string | null;
        issues: string[];
    }>(() => {
        const trimmed = rawText.trim();
        if (!trimmed) return { parsed: null, error: null, issues: [] };

        // Strip markdown code fences if user pasted ```json ... ```
        const cleaned = trimmed
            .replace(/^```(?:json)?\s*/i, "")
            .replace(/\s*```$/i, "")
            .trim();

        let json: unknown;
        try {
            json = JSON.parse(cleaned);
        } catch (err) {
            return {
                parsed: null,
                error: `Invalid JSON syntax: ${err instanceof Error ? err.message : "check commas and quotes."}`,
                issues: [],
            };
        }

        const res = schema.safeParse(json);
        if (!res.success) {
            const issues = res.error.issues.map(
                (i) => `${i.path.join(".") || "root"}: ${i.message}`
            );
            return { parsed: null, error: "Schema validation failed.", issues };
        }

        return { parsed: res.data, error: null, issues: [] };
    }, [rawText, schema]);

    if (!open) return null;

    const handleCopy = async (mode: "current" | "template") => {
        try {
            const payload = mode === "current" ? currentJson : templateJson;
            await navigator.clipboard.writeText(payload);
            setCopiedMode(mode);
            toast.success(
                mode === "current"
                    ? "Current item JSON copied! Paste into AI chat to update it."
                    : "Schema template copied to clipboard!"
            );
            setTimeout(() => setCopiedMode(null), 2000);
        } catch {
            toast.error("Could not copy automatically. Select the text manually.");
        }
    };

    const handlePopulate = () => {
        if (!validation.parsed) return;
        onPopulate(validation.parsed);
        setRawText("");
        onClose();
    };

    const handleDirectSave = async () => {
        if (!validation.parsed || !onDirectSave) return;
        setIsSaving(true);
        try {
            await onDirectSave(validation.parsed);
            setRawText("");
            onClose();
        } finally {
            setIsSaving(false);
        }
    };

    const previewEntries = validation.parsed
        ? Object.entries(validation.parsed).filter(
              ([, v]) => v !== undefined && v !== ""
          )
        : [];

    const formatPreviewValue = (val: unknown): string => {
        if (Array.isArray(val)) return val.join(", ") || "(empty)";
        if (typeof val === "object" && val !== null) {
            return Object.entries(val as Record<string, unknown>)
                .filter(([, v]) => Boolean(v))
                .map(([k, v]) => `${k}: ${String(v).slice(0, 80)}${String(v).length > 80 ? "…" : ""}`)
                .join(" | ") || "(empty object)";
        }
        const s = String(val);
        return s.length > 140 ? `${s.slice(0, 140)}…` : s;
    };

    return (
        <div
            className="fixed inset-0 z-[85] flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
        >
            <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="px-5 py-4 sm:px-6 border-b border-gray-200 flex items-center justify-between gap-4 bg-gradient-to-r from-slate-50 to-blue-50/50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                            <FileJson className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-900 text-lg leading-tight">{title}</h3>
                            <p className="text-xs text-gray-500 mt-0.5 hidden sm:block">{description}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
                        aria-label="Close JSON import"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
                    {/* Template / Current Data Copy Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                        <div className="text-xs text-slate-600">
                            {hasExisting ? (
                                <>
                                    <span className="font-bold text-slate-800">Step 1:</span> Copy the{" "}
                                    <span className="font-bold text-blue-700">current item JSON</span> and ask AI to update/refine it, then paste it back below.
                                </>
                            ) : (
                                <>
                                    <span className="font-bold text-slate-800">Step 1:</span> Copy the template schema and paste it into your AI prompt.
                                </>
                            )}
                            <span className="block text-slate-500 mt-0.5">
                                Media uploads stay manual inside the form for clean Cloudinary storage.
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {hasExisting && (
                                <button
                                    type="button"
                                    onClick={() => void handleCopy("template")}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-semibold rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                                >
                                    {copiedMode === "template" ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                    )}
                                    {copiedMode === "template" ? "Copied!" : "Empty Schema"}
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => void handleCopy(hasExisting ? "current" : "template")}
                                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
                            >
                                {copiedMode === (hasExisting ? "current" : "template") ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                )}
                                {copiedMode === (hasExisting ? "current" : "template")
                                    ? "Copied!"
                                    : hasExisting
                                    ? "Copy Current JSON"
                                    : "Copy Schema Template"}
                            </button>
                        </div>
                    </div>

                    {/* Textarea */}
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                            Step 2: Paste AI-Generated JSON (Markdown code fences supported)
                        </label>
                        <textarea
                            value={rawText}
                            onChange={(e) => setRawText(e.target.value)}
                            placeholder={primaryCopyJson}
                            spellCheck={false}
                            className="w-full h-56 font-mono text-xs p-4 rounded-xl border border-gray-300 bg-slate-950 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-y"
                        />
                    </div>

                    {/* Validation Error */}
                    {validation.error && (
                        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm space-y-1.5">
                            <div className="flex items-center gap-2 font-bold">
                                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                                {validation.error}
                            </div>
                            {validation.issues.length > 0 && (
                                <ul className="list-disc pl-6 text-xs space-y-0.5">
                                    {validation.issues.map((issue, i) => (
                                        <li key={i}>{issue}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}

                    {/* Live Preview / Diff */}
                    {validation.parsed && (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 overflow-hidden">
                            <div className="px-4 py-2.5 bg-emerald-100/70 border-b border-emerald-200 flex items-center justify-between">
                                <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                                    <Check className="w-4 h-4" />
                                    Valid JSON — Live Preview {existingPreview ? "(Diff vs Current Form)" : ""}
                                </span>
                                <span className="text-[11px] font-medium text-emerald-700">
                                    {previewEntries.length} fields ready
                                </span>
                            </div>
                            <div className="divide-y divide-emerald-100 max-h-56 overflow-y-auto">
                                {previewEntries.map(([key, val]) => {
                                    const oldVal = existingPreview?.[key];
                                    const changed =
                                        existingPreview &&
                                        JSON.stringify(oldVal) !== JSON.stringify(val);

                                    return (
                                        <div key={key} className="px-4 py-2.5 text-xs grid grid-cols-1 sm:grid-cols-4 gap-1 sm:gap-3">
                                            <span className="font-bold text-slate-700 flex items-center gap-1.5">
                                                {key}
                                                {changed && (
                                                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">
                                                        changed
                                                    </span>
                                                )}
                                            </span>
                                            <span className="sm:col-span-3 text-slate-800 break-words font-mono text-[11px]">
                                                {formatPreviewValue(val)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-5 py-4 sm:px-6 bg-gray-50 border-t border-gray-200 flex flex-wrap items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-100 transition"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={!validation.parsed || isSaving}
                        onClick={handlePopulate}
                        className="px-4 py-2.5 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer"
                    >
                        Populate Form
                        <ArrowRight className="w-4 h-4" />
                    </button>
                    {allowDirectSave && onDirectSave && (
                        <button
                            type="button"
                            disabled={!validation.parsed || isSaving}
                            onClick={handleDirectSave}
                            className="px-4 py-2.5 text-sm font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition inline-flex items-center gap-2 disabled:opacity-40 cursor-pointer"
                        >
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            {directSaveLabel}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
