"use client";

import { useEffect, useState } from "react";
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    Crown,
    ExternalLink,
    Infinity as InfinityIcon,
    Loader2,
    ReceiptText,
    XCircle,
} from "lucide-react";
import type { PurchaseDTO, ResourceItemDTO } from "@/lib/types";

function formatDate(iso?: string | null): string {
    if (!iso) return "—";
    try {
        return new Date(iso).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    } catch {
        return "—";
    }
}

export default function MyAccessRequestsView({
    onOpenSlug,
}: {
    onOpenSlug: (slug: string, fallback?: Partial<ResourceItemDTO>) => void;
}) {
    const [purchases, setPurchases] = useState<PurchaseDTO[]>([]);
    const [renderNow, setRenderNow] = useState<number>(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        fetch("/api/purchases", { cache: "no-store" })
            .then(async (res) => {
                if (!res.ok) throw new Error("Failed to load your access history.");
                return (await res.json()) as PurchaseDTO[];
            })
            .then((data) => {
                if (active) {
                    setRenderNow(Date.now());
                    setPurchases(Array.isArray(data) ? data : []);
                }
            })
            .catch((err) => {
                if (active) setError(err instanceof Error ? err.message : "Load failed.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    if (loading) {
        return (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                Loading your requests &amp; receipts...
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-6 text-sm text-center font-medium">
                {error}
            </div>
        );
    }

    if (purchases.length === 0) {
        return (
            <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center space-y-2">
                <ReceiptText className="w-8 h-8 text-slate-300 mx-auto" />
                <h3 className="text-sm font-bold text-slate-800">
                    No access requests or purchases yet
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    When you unlock a paid resource or All-Access Pass, its review status, validity, and receipt will appear here.
                </p>
            </div>
        );
    }

    const now = renderNow;

    return (
        <div className="space-y-3">
            {purchases.map((p) => {
                const expTime = p.expiresAt ? new Date(p.expiresAt).getTime() : null;
                const isExpired =
                    p.status === "completed" && expTime !== null && expTime <= now;
                const daysLeft =
                    p.status === "completed" && expTime !== null && expTime > now
                        ? Math.max(0, Math.ceil((expTime - now) / 86400000))
                        : null;

                let statusBadge = (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Pending Review
                    </span>
                );
                if (isExpired) {
                    statusBadge = (
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold inline-flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" /> Expired
                        </span>
                    );
                } else if (p.status === "completed") {
                    statusBadge = (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Approved / Active
                        </span>
                    );
                } else if (p.status === "rejected" || p.status === "revoked") {
                    statusBadge = (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold inline-flex items-center gap-1">
                            <XCircle className="w-3 h-3" />{" "}
                            {p.status === "rejected" ? "Rejected" : "Revoked"}
                        </span>
                    );
                }

                const title =
                    p.scope === "all_access"
                        ? `${p.planName || "All-Access Pass"} (All Paid Resources)`
                        : p.resourceTitle || "Paid Resource";

                return (
                    <article
                        key={p.id}
                        className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                        <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {statusBadge}
                                {p.scope === "all_access" && (
                                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold inline-flex items-center gap-1">
                                        <Crown className="w-3 h-3 text-amber-500" /> All-Access
                                    </span>
                                )}
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                    {p.provider === "razorpay" ? "Razorpay" : "Manual UPI"}
                                </span>
                            </div>

                            <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                                {title}
                            </h3>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                                <span className="font-bold text-slate-800">₹{p.amountINR}</span>
                                <span>Requested: {formatDate(p.createdAt)}</span>
                                {p.paymentRef && p.paymentRef !== "awaiting-verification" && (
                                    <span className="font-mono">Ref: {p.paymentRef}</span>
                                )}
                                {p.status === "completed" && !isExpired && (
                                    p.expiresAt ? (
                                        <span className="text-indigo-700 font-semibold">
                                            Valid till {formatDate(p.expiresAt)}
                                            {daysLeft !== null ? ` (${daysLeft}d left)` : ""}
                                        </span>
                                    ) : (
                                        <span className="text-emerald-700 font-bold inline-flex items-center gap-0.5">
                                            <InfinityIcon className="w-3 h-3" /> Lifetime Access
                                        </span>
                                    )
                                )}
                            </div>

                            {p.adminNote && (
                                <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 mt-1">
                                    <strong>Note:</strong> {p.adminNote}
                                </p>
                            )}
                        </div>

                        {p.status === "completed" && !isExpired && p.scope !== "all_access" && p.resourceSlug && (
                            <button
                                type="button"
                                onClick={() =>
                                    onOpenSlug(p.resourceSlug!, {
                                        id: p.resourceId,
                                        title: p.resourceTitle || "Resource",
                                        slug: p.resourceSlug,
                                        type: p.resourceType || "note",
                                        access: "paid",
                                        priceINR: p.amountINR,
                                        unlocked: true,
                                    })
                                }
                                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer flex-shrink-0"
                            >
                                Open / Download
                                <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </article>
                );
            })}
        </div>
    );
}
