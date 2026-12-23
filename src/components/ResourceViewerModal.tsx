"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ClerkLoaded, ClerkLoading, SignInButton } from "@clerk/nextjs";
import { QRCodeSVG } from "qrcode.react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
    Check,
    Clock,
    Copy,
    CreditCard,
    Download,
    ExternalLink,
    Eye,
    Loader2,
    Lock,
    Mail,
    MessageSquare,
    ShieldCheck,
    Smartphone,
    X,
} from "lucide-react";
import {
    RESOURCE_PREVIEW_TRANSFORM,
    optimizeCloudinaryUrl,
} from "@/lib/cloudinary-url";
import type { PaymentSettingsDTO, PaymentsMode, ResourceItemDTO } from "@/lib/types";

interface PaymentSettingsResponse extends PaymentSettingsDTO {
    paymentsMode?: PaymentsMode;
    razorpayEnabled?: boolean;
    razorpayKeyId?: string;
}

declare global {
    interface Window {
        Razorpay?: new (options: Record<string, unknown>) => {
            open: () => void;
        };
    }
}

function loadRazorpayScript(): Promise<boolean> {
    if (typeof window === "undefined") return Promise.resolve(false);
    if (window.Razorpay) return Promise.resolve(true);
    return new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
}

interface AccessPayload {
    granted: boolean;
    access: "free" | "paid";
    type: ResourceItemDTO["type"];
    allowDownload: boolean;
    resourceType: "image" | "video" | "raw";
    url: string;
    downloadUrl: string | null;
    contentMarkdown: string;
    expiresAt: string | null;
    code?: string;
    error?: string;
}

export default function ResourceViewerModal({
    resource,
    isSignedIn,
    userEmail = "",
    onClose,
    onUnlocked,
}: {
    resource: ResourceItemDTO;
    isSignedIn: boolean;
    userEmail?: string;
    onClose: () => void;
    onUnlocked?: () => void;
}) {
    const [loading, setLoading] = useState(true);
    const [accessData, setAccessData] = useState<AccessPayload | null>(null);
    const [errorState, setErrorState] = useState<{
        status: number;
        message: string;
        code?: string;
        previewUrl?: string;
        previewExcerpt?: string;
    } | null>(null);

    // Dual-mode Checkout state
    const [paymentSettings, setPaymentSettings] = useState<PaymentSettingsResponse | null>(null);
    const [razorpayBusy, setRazorpayBusy] = useState(false);
    const [accessRefreshTick, setAccessRefreshTick] = useState(0);
    const [utrRef, setUtrRef] = useState("");
    const [submittingRef, setSubmittingRef] = useState(false);
    const [refSubmitted, setRefSubmitted] = useState(false);
    const [refError, setRefError] = useState("");
    const [copiedUpi, setCopiedUpi] = useState(false);
    const [copiedLinkedInMsg, setCopiedLinkedInMsg] = useState(false);

    useEffect(() => {
        let active = true;

        fetch(`/api/resources/${resource.slug}/access`, { cache: "no-store" })
            .then(async (res) => {
                const text = await res.text();
                let body: Record<string, unknown> = {};
                try {
                    body = text ? JSON.parse(text) : {};
                } catch {
                    body = { error: "Unexpected response from server." };
                }
                if (!active) return;
                if (!res.ok) {
                    setErrorState({
                        status: res.status,
                        message: String(body.error || "Access denied."),
                        code: body.code ? String(body.code) : undefined,
                        previewUrl: body.previewUrl ? String(body.previewUrl) : resource.previewUrl,
                        previewExcerpt: body.previewExcerpt
                            ? String(body.previewExcerpt)
                            : resource.previewExcerpt,
                    });
                    if (body.code === "PURCHASE_REQUIRED") {
                        // Fetch live PaymentSettings (plus dual-mode flag)
                        fetch("/api/payment-settings", { cache: "no-store" })
                            .then((r) => (r.ok ? r.json() : null))
                            .then((settings) => {
                                if (active && settings) setPaymentSettings(settings);
                            })
                            .catch(() => {});
                    }
                    return;
                }
                setErrorState(null);
                setAccessData(body as unknown as AccessPayload);
            })
            .catch(() => {
                if (active) {
                    setErrorState({
                        status: 500,
                        message: "Network error while checking access.",
                    });
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);
        return () => {
            active = false;
            document.body.style.overflow = "";
            window.removeEventListener("keydown", onKey);
        };
    }, [resource.slug, resource.previewUrl, resource.previewExcerpt, accessRefreshTick, onClose]);

    const isPdf =
        resource.type === "pdf" ||
        (accessData?.resourceType === "raw" && accessData.url.toLowerCase().includes(".pdf"));

    const pdfSrc = accessData?.url
        ? accessData.allowDownload
            ? accessData.url
            : `${accessData.url}#toolbar=0&navpanes=0`
        : "";

    // Build dynamic UPI URI & pre-filled proof messages
    const upiUri = paymentSettings
        ? `upi://pay?pa=${encodeURIComponent(paymentSettings.upiId)}&pn=${encodeURIComponent(
              paymentSettings.payeeName
          )}&am=${resource.priceINR}&cu=INR&tn=${encodeURIComponent(resource.slug)}`
        : "";

    const emailSubject = `Payment Proof: ${resource.title} (${resource.slug}) - ₹${resource.priceINR}`;
    const emailBody = [
        `Hi ${paymentSettings?.payeeName || "Anand"},`,
        "",
        `I have completed the UPI payment for the following resource:`,
        `- Resource Name: ${resource.title}`,
        `- Resource ID/Slug: ${resource.slug}`,
        `- Amount Paid: ₹${resource.priceINR}`,
        `- My Account Email (for unlocking): ${userEmail || "<your-google-email>"}`,
        `- UPI Transaction / UTR ID: ${utrRef.trim() || "<attach screenshot / paste UTR>"}`,
        "",
        "I have attached the payment screenshot for verification. Please grant access when reviewed.",
        "",
        "Thanks!",
    ].join("\n");

    const mailtoHref = paymentSettings
        ? `mailto:${paymentSettings.adminEmail}?subject=${encodeURIComponent(
              emailSubject
          )}&body=${encodeURIComponent(emailBody)}`
        : "";

    const linkedInMessage = [
        `Hi Anand! I just paid ₹${resource.priceINR} via UPI for "${resource.title}" (${resource.slug}).`,
        `My account email: ${userEmail || "<your-email>"}.`,
        utrRef.trim() ? `UTR/Ref: ${utrRef.trim()}.` : "Sharing payment proof via email too.",
        "Could you please verify and unlock access when you get a moment? Thanks!",
    ].join(" ");

    const handleCopy = async (text: string, which: "upi" | "linkedin") => {
        try {
            await navigator.clipboard.writeText(text);
            if (which === "upi") {
                setCopiedUpi(true);
                setTimeout(() => setCopiedUpi(false), 2000);
            } else {
                setCopiedLinkedInMsg(true);
                setTimeout(() => setCopiedLinkedInMsg(false), 2500);
            }
        } catch {
            // ignore clipboard errors gracefully
        }
    };

    const handleSubmitRef = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmittingRef(true);
        setRefError("");
        try {
            const res = await fetch("/api/purchases/request", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    resourceId: resource.id,
                    paymentRef: utrRef.trim(),
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to record payment request.");
            setRefSubmitted(true);
        } catch (err) {
            setRefError(err instanceof Error ? err.message : "Request failed.");
        } finally {
            setSubmittingRef(false);
        }
    };

    const handleRazorpayCheckout = async () => {
        setRazorpayBusy(true);
        setRefError("");
        try {
            const loaded = await loadRazorpayScript();
            if (!loaded || !window.Razorpay) {
                throw new Error("Could not load Razorpay Checkout. Please retry or use UPI.");
            }
            const orderRes = await fetch("/api/resources/order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ resourceId: resource.id }),
            });
            const orderData = (await orderRes.json()) as Record<string, unknown>;
            if (!orderRes.ok) {
                throw new Error(String(orderData.error || "Failed to initialize checkout."));
            }
            if (orderData.alreadyUnlocked) {
                setAccessRefreshTick((t) => t + 1);
                onUnlocked?.();
                return;
            }

            const rzp = new window.Razorpay({
                key: String(orderData.keyId),
                amount: Number(orderData.amount),
                currency: String(orderData.currency || "INR"),
                name: paymentSettings?.payeeName || "Portfolio Resources",
                description: resource.title,
                order_id: String(orderData.orderId),
                prefill: { email: userEmail || "" },
                theme: { color: "#2563eb" },
                handler: async (resp: Record<string, string>) => {
                    const verifyRes = await fetch("/api/resources/verify", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            resourceId: resource.id,
                            razorpay_order_id: resp.razorpay_order_id,
                            razorpay_payment_id: resp.razorpay_payment_id,
                            razorpay_signature: resp.razorpay_signature,
                        }),
                    });
                    const verifyData = (await verifyRes.json()) as Record<string, unknown>;
                    if (!verifyRes.ok) {
                        setRefError(
                            String(
                                verifyData.error ||
                                    "Payment captured; verification pending. Please refresh shortly."
                            )
                        );
                        return;
                    }
                    setLoading(true);
                    setAccessRefreshTick((t) => t + 1);
                    onUnlocked?.();
                },
            });
            rzp.open();
        } catch (err) {
            setRefError(err instanceof Error ? err.message : "Razorpay checkout failed.");
        } finally {
            setRazorpayBusy(false);
        }
    };

    const previewImg = optimizeCloudinaryUrl(
        errorState?.previewUrl || resource.previewUrl,
        RESOURCE_PREVIEW_TRANSFORM
    );
    const previewExcerpt = errorState?.previewExcerpt || resource.previewExcerpt;

    if (typeof document === "undefined") return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5"
            role="dialog"
            aria-modal="true"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold uppercase">
                                {resource.type}
                            </span>
                            <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    resource.access === "free"
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-amber-100 text-amber-800"
                                }`}
                            >
                                {resource.access === "free" ? "Free" : `₹${resource.priceINR}`}
                            </span>
                            {accessData?.expiresAt && (
                                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-semibold inline-flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3" /> Protected Session
                                </span>
                            )}
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm sm:text-lg truncate mt-1">
                            {resource.title}
                        </h3>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                        {accessData?.granted &&
                            accessData.allowDownload &&
                            accessData.downloadUrl && (
                                <a
                                    href={accessData.downloadUrl}
                                    download
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Download</span>
                                </a>
                            )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                            aria-label="Close viewer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
                    {loading && (
                        <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm">
                            <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                            Verifying access...
                        </div>
                    )}

                    {/* Auth Required */}
                    {!loading && errorState && (!isSignedIn || errorState.code === "AUTH_REQUIRED") && (
                        <div className="py-6 px-4 text-center max-w-lg mx-auto space-y-4">
                            {(previewImg || previewExcerpt) && (
                                <div className="text-left rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                                    <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-600 inline-flex items-center gap-1.5 w-full">
                                        <Eye className="w-3.5 h-3.5 text-indigo-600" />
                                        Free Preview Sample
                                    </div>
                                    {previewImg && (
                                        <img
                                            src={previewImg}
                                            alt={`${resource.title} preview`}
                                            className="w-full max-h-48 object-cover"
                                        />
                                    )}
                                    {previewExcerpt && (
                                        <p className="p-3 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                                            {previewExcerpt}
                                        </p>
                                    )}
                                </div>
                            )}
                            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                                <Lock className="w-7 h-7" />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 text-lg">
                                    Sign In to Unlock (₹{resource.priceINR})
                                </h4>
                                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                                    Sign in with Google so we can link your purchase to your account and unlock instant access after verification.
                                </p>
                            </div>
                            <ClerkLoading>
                                <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-500 text-sm font-semibold">
                                    <Loader2 className="w-4 h-4 animate-spin" /> Loading sign-in...
                                </span>
                            </ClerkLoading>
                            <ClerkLoaded>
                                <SignInButton mode="modal">
                                    <button
                                        type="button"
                                        className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition cursor-pointer"
                                    >
                                        Sign In with Google
                                    </button>
                                </SignInButton>
                            </ClerkLoaded>
                        </div>
                    )}

                    {/* Dual-Mode Checkout Modal Body (Manual UPI default; Razorpay behind flag) */}
                    {!loading && errorState?.code === "PURCHASE_REQUIRED" && isSignedIn && (
                        <div className="space-y-4">
                            {(previewImg || previewExcerpt) && (
                                <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                                    <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-600 inline-flex items-center gap-1.5 w-full">
                                        <Eye className="w-3.5 h-3.5 text-indigo-600" />
                                        Free Preview Sample
                                    </div>
                                    <div className="flex flex-col sm:flex-row">
                                        {previewImg && (
                                            <img
                                                src={previewImg}
                                                alt={`${resource.title} preview`}
                                                className="w-full sm:w-44 h-32 object-cover flex-shrink-0"
                                            />
                                        )}
                                        {previewExcerpt && (
                                            <p className="p-3 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap flex-1">
                                                {previewExcerpt}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}
                            {!paymentSettings ? (
                                <div className="py-12 flex items-center justify-center gap-2 text-slate-500 text-sm">
                                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                                    Loading payment details...
                                </div>
                            ) : paymentSettings.paymentsMode === "razorpay" &&
                              paymentSettings.razorpayEnabled ? (
                                <div className="py-6 px-4 max-w-md mx-auto text-center space-y-4 bg-slate-50 border border-slate-200 rounded-2xl">
                                    <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center mx-auto">
                                        <CreditCard className="w-7 h-7" />
                                    </div>
                                    <div>
                                        <div className="text-3xl font-extrabold text-slate-900">
                                            ₹{resource.priceINR}
                                        </div>
                                        <p className="text-xs sm:text-sm text-slate-600 mt-1">
                                            Instant unlock via UPI, Card, or Netbanking. Receipt emailed automatically by Razorpay.
                                        </p>
                                    </div>
                                    {refError && (
                                        <p className="text-xs text-rose-600 font-medium">{refError}</p>
                                    )}
                                    <button
                                        type="button"
                                        disabled={razorpayBusy}
                                        onClick={() => void handleRazorpayCheckout()}
                                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-60 transition cursor-pointer shadow-sm"
                                    >
                                        {razorpayBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                                        Pay ₹{resource.priceINR} Securely
                                    </button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                                    {/* Left: QR Code + Deep Link */}
                                    <div className="md:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center text-center gap-3">
                                        <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-sm">
                                            <QRCodeSVG
                                                value={upiUri}
                                                size={180}
                                                level="M"
                                                includeMargin={false}
                                            />
                                        </div>
                                        <div>
                                            <div className="text-2xl font-extrabold text-slate-900">
                                                ₹{resource.priceINR}
                                            </div>
                                            <div className="text-xs font-semibold text-slate-600">
                                                {paymentSettings.payeeName}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => void handleCopy(paymentSettings.upiId, "upi")}
                                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-mono font-bold text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                                        >
                                            <span className="truncate">{paymentSettings.upiId}</span>
                                            {copiedUpi ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                                            ) : (
                                                <Copy className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                                            )}
                                        </button>
                                        <a
                                            href={upiUri}
                                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-bold hover:bg-emerald-700 transition shadow-sm"
                                        >
                                            <Smartphone className="w-4 h-4" />
                                            Pay via UPI App
                                        </a>
                                    </div>

                                    {/* Right: Instructions + UTR + Email Proof + LinkedIn */}
                                    <div className="md:col-span-7 space-y-3.5">
                                        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-950 text-xs sm:text-sm leading-relaxed">
                                            <p className="font-bold mb-1">How to unlock:</p>
                                            <p>{paymentSettings.paymentInstructions}</p>
                                        </div>

                                        {/* Review SLA Notice */}
                                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2">
                                            <Clock className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                                            <p>
                                                Payments are <strong>mostly reviewed within 2 days</strong>.
                                                If it&apos;s urgent or missed, message me on{" "}
                                                <strong>LinkedIn</strong> and I can verify and unlock it faster (within 24 hrs).
                                            </p>
                                        </div>

                                        {/* Optional UTR / Payment Reference submission */}
                                        <form onSubmit={handleSubmitRef} className="space-y-2">
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                                Optional: Submit UPI Transaction / UTR ID
                                            </label>
                                            <div className="flex flex-col sm:flex-row gap-2">
                                                <input
                                                    type="text"
                                                    value={utrRef}
                                                    onChange={(e) => setUtrRef(e.target.value)}
                                                    placeholder="e.g. 435612345678"
                                                    className="flex-1 p-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                                                />
                                                <button
                                                    type="submit"
                                                    disabled={submittingRef || refSubmitted}
                                                    className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                                                >
                                                    {submittingRef && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                                    {refSubmitted ? (
                                                        <>
                                                            <Check className="w-3.5 h-3.5 text-emerald-400" /> Logged
                                                        </>
                                                    ) : (
                                                        "Notify Admin"
                                                    )}
                                                </button>
                                            </div>
                                            {refError && (
                                                <p className="text-xs text-rose-600 font-medium">{refError}</p>
                                            )}
                                            {refSubmitted && (
                                                <p className="text-xs text-emerald-700 font-medium">
                                                    Request recorded as pending! Now email your screenshot below for verification.
                                                </p>
                                            )}
                                        </form>

                                        {/* Email Proof Button */}
                                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                            <a
                                                href={mailtoHref}
                                                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-bold hover:bg-blue-700 transition"
                                            >
                                                <Mail className="w-4 h-4" />
                                                Email Payment Screenshot
                                            </a>
                                            {paymentSettings.linkedinUrl && (
                                                <a
                                                    href={paymentSettings.linkedinUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A66C2] text-white text-xs sm:text-sm font-bold hover:opacity-95 transition"
                                                >
                                                    <MessageSquare className="w-4 h-4" />
                                                    Message on LinkedIn
                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                </a>
                                            )}
                                        </div>

                                        {/* Pre-filled LinkedIn Quick Message Copy */}
                                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[11px] font-bold text-slate-600">
                                                    Pre-filled LinkedIn message:
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void handleCopy(linkedInMessage, "linkedin")
                                                    }
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                                >
                                                    {copiedLinkedInMsg ? (
                                                        <>
                                                            <Check className="w-3 h-3 text-emerald-600" /> Copied!
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="w-3 h-3" /> Copy Message
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                            <p className="text-[11px] text-slate-600 font-mono leading-relaxed break-words">
                                                {linkedInMessage}
                                            </p>
                                        </div>

                                        <p className="text-[11px] text-slate-500">
                                            Verification email:{" "}
                                            <span className="font-mono font-semibold text-slate-700">
                                                {paymentSettings.adminEmail}
                                            </span>
                                            {" • "}Resource ID:{" "}
                                            <span className="font-mono font-semibold text-slate-700">
                                                {resource.slug}
                                            </span>
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Generic Error */}
                    {!loading &&
                        errorState &&
                        errorState.code !== "AUTH_REQUIRED" &&
                        errorState.code !== "PURCHASE_REQUIRED" && (
                            <p className="text-center text-rose-600 py-10 text-sm font-medium">
                                {errorState.message}
                            </p>
                        )}

                    {/* Unlocked Content Viewer */}
                    {!loading && accessData?.granted && (
                        <>
                            {accessData.url &&
                                (accessData.resourceType === "video" ||
                                    resource.type === "course") && (
                                    <div
                                        className="rounded-xl overflow-hidden bg-black shadow-lg"
                                        onContextMenu={(e) => e.preventDefault()}
                                    >
                                        <video
                                            src={accessData.url}
                                            controls
                                            controlsList="nodownload noplaybackrate"
                                            disablePictureInPicture
                                            playsInline
                                            preload="metadata"
                                            onContextMenu={(e) => e.preventDefault()}
                                            className="w-full max-h-[60vh]"
                                        />
                                    </div>
                                )}

                            {accessData.url && isPdf && accessData.resourceType !== "video" && (
                                <div
                                    className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-[62vh]"
                                    onContextMenu={(e) => {
                                        if (!accessData.allowDownload) e.preventDefault();
                                    }}
                                >
                                    <iframe
                                        src={pdfSrc}
                                        title={resource.title}
                                        className="w-full h-full border-0"
                                    />
                                </div>
                            )}

                            {accessData.url &&
                                accessData.resourceType === "image" &&
                                !isPdf && (
                                    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900 flex justify-center">
                                        <img
                                            src={accessData.url}
                                            alt={resource.title}
                                            className="max-h-[62vh] w-auto object-contain"
                                        />
                                    </div>
                                )}

                            {accessData.contentMarkdown && (
                                <article className="space-y-3 text-slate-800 leading-relaxed text-sm sm:text-base [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-5 [&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:font-mono [&_code]:text-xs [&_pre]:p-3.5 [&_pre]:rounded-xl [&_pre]:bg-slate-950 [&_pre]:text-slate-100 [&_pre]:overflow-x-auto [&_a]:text-blue-600 [&_a]:underline">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                        {accessData.contentMarkdown}
                                    </ReactMarkdown>
                                </article>
                            )}

                            {!accessData.url && !accessData.contentMarkdown && (
                                <p className="text-center text-slate-500 text-sm py-8">
                                    No content attached to this resource yet.
                                </p>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}
