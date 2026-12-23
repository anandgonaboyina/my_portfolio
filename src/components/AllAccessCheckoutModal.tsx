"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ClerkLoaded, ClerkLoading, SignInButton } from "@clerk/nextjs";
import { QRCodeSVG } from "qrcode.react";
import {
    Check,
    Clock,
    Copy,
    CreditCard,
    Crown,
    ExternalLink,
    Loader2,
    Mail,
    MessageSquare,
    Smartphone,
    Tag,
    X,
} from "lucide-react";
import { formatPlanDuration, getEffectivePlanPrice } from "@/lib/pricing";
import type { AccessPlanDTO, PaymentSettingsDTO, PaymentsMode } from "@/lib/types";

interface PaymentSettingsResponse extends PaymentSettingsDTO {
    paymentsMode?: PaymentsMode;
    razorpayEnabled?: boolean;
    razorpayKeyId?: string;
}

function loadRazorpayScript(): Promise<boolean> {
    if (typeof window === "undefined") return Promise.resolve(false);
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve(true);
    return new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });
}

export default function AllAccessCheckoutModal({
    plan,
    isSignedIn,
    userEmail = "",
    onClose,
    onCompleted,
}: {
    plan: AccessPlanDTO;
    isSignedIn: boolean;
    userEmail?: string;
    onClose: () => void;
    onCompleted?: () => void;
}) {
    const [settings, setSettings] = useState<PaymentSettingsResponse | null>(null);
    const [renderNow, setRenderNow] = useState<number>(0);
    const [loading, setLoading] = useState(true);
    const [utrRef, setUtrRef] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState("");
    const [copiedUpi, setCopiedUpi] = useState(false);
    const [copiedMsg, setCopiedMsg] = useState(false);

    useEffect(() => {
        let active = true;
        fetch("/api/payment-settings", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
                if (active && data) {
                    setRenderNow(Date.now());
                    setSettings(data);
                }
            })
            .catch(() => {})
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
    }, [onClose]);

    const effective = getEffectivePlanPrice(plan, renderNow || 0);
    const durationLabel = formatPlanDuration(plan);

    const upiUri = settings
        ? `upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=${encodeURIComponent(
              settings.payeeName
          )}&am=${effective.priceINR}&cu=INR&tn=${encodeURIComponent(`all-access-${plan.id}`)}`
        : "";

    const emailSubject = `All-Access Pass Payment Proof: ${plan.name} - ₹${effective.priceINR}`;
    const emailBody = [
        `Hi ${settings?.payeeName || "Anand"},`,
        "",
        `I have paid for the All-Access Pass:`,
        `- Plan: ${plan.name} (${durationLabel})`,
        `- Amount Paid: ₹${effective.priceINR}`,
        `- My Account Email: ${userEmail || "<your-google-email>"}`,
        `- UPI Transaction / UTR ID: ${utrRef.trim() || "<attach screenshot / paste UTR>"}`,
        "",
        "I have attached the payment screenshot for verification.",
        "",
        "Thanks!",
    ].join("\n");

    const linkedInMessage = [
        `Hi Anand! I just paid ₹${effective.priceINR} via UPI for the "${plan.name}" All-Access Pass (${durationLabel}).`,
        `Account email: ${userEmail || "<your-email>"}.`,
        utrRef.trim() ? `UTR/Ref: ${utrRef.trim()}.` : "Emailing payment proof too.",
        "Please verify and activate my pass when you get a moment!",
    ].join(" ");

    const handleCopy = async (text: string, which: "upi" | "msg") => {
        try {
            await navigator.clipboard.writeText(text);
            if (which === "upi") {
                setCopiedUpi(true);
                setTimeout(() => setCopiedUpi(false), 2000);
            } else {
                setCopiedMsg(true);
                setTimeout(() => setCopiedMsg(false), 2000);
            }
        } catch {
            // ignore
        }
    };

    const handleSubmitManual = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        try {
            const res = await fetch("/api/purchases/request", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    scope: "all_access",
                    planId: plan.id,
                    paymentRef: utrRef.trim(),
                }),
            });
            const data = (await res.json()) as Record<string, unknown>;
            if (!res.ok) throw new Error(String(data.error || "Failed to log pass request."));
            setSubmitted(true);
            onCompleted?.();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Request failed.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleRazorpay = async () => {
        setSubmitting(true);
        setError("");
        try {
            const ok = await loadRazorpayScript();
            const RazorpayCtor = (
                window as unknown as {
                    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
                }
            ).Razorpay;
            if (!ok || !RazorpayCtor) {
                throw new Error("Could not load Razorpay Checkout.");
            }
            const orderRes = await fetch("/api/resources/order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ scope: "all_access", planId: plan.id }),
            });
            const orderData = (await orderRes.json()) as Record<string, unknown>;
            if (!orderRes.ok) {
                throw new Error(String(orderData.error || "Order creation failed."));
            }

            const rzp = new RazorpayCtor({
                key: String(orderData.keyId),
                amount: Number(orderData.amount),
                currency: String(orderData.currency || "INR"),
                name: settings?.payeeName || "Portfolio Resources",
                description: `${plan.name} (All-Access Pass)`,
                order_id: String(orderData.orderId),
                prefill: { email: userEmail || "" },
                theme: { color: "#4f46e5" },
                handler: async (resp: Record<string, string>) => {
                    const verifyRes = await fetch("/api/resources/verify", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            scope: "all_access",
                            planId: plan.id,
                            razorpay_order_id: resp.razorpay_order_id,
                            razorpay_payment_id: resp.razorpay_payment_id,
                            razorpay_signature: resp.razorpay_signature,
                        }),
                    });
                    if (!verifyRes.ok) {
                        setError("Payment captured; verification pending.");
                        return;
                    }
                    setSubmitted(true);
                    onCompleted?.();
                },
            });
            rzp.open();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Razorpay error.");
        } finally {
            setSubmitting(false);
        }
    };

    if (typeof document === "undefined") return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
            role="dialog"
            aria-modal="true"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-100">
                            <Crown className="w-3.5 h-3.5 text-amber-300" /> All-Access Pass
                            {effective.isOfferActive && (
                                <span className="px-1.5 py-0.5 rounded-full bg-amber-300 text-slate-950 font-extrabold inline-flex items-center gap-0.5">
                                    <Tag className="w-2.5 h-2.5" /> {effective.offerLabel}
                                </span>
                            )}
                        </div>
                        <h3 className="font-extrabold text-base sm:text-lg truncate flex items-center gap-2">
                            <span>{plan.name} — ₹{effective.priceINR}</span>
                            {effective.isOfferActive && (
                                <span className="text-xs line-through text-indigo-200 font-semibold">
                                    ₹{effective.regularPriceINR}
                                </span>
                            )}
                        </h3>
                        <p className="text-[11px] text-indigo-100">
                            {durationLabel}
                            {effective.endsInLabel ? ` · ${effective.endsInLabel}` : ""}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
                        aria-label="Close"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
                    {!isSignedIn ? (
                        <div className="py-8 text-center space-y-3">
                            <p className="text-sm text-slate-600 max-w-sm mx-auto">
                                Sign in with Google so we can activate your <strong>{plan.name}</strong> on your account.
                            </p>
                            <ClerkLoading>
                                <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading sign-in...
                                </span>
                            </ClerkLoading>
                            <ClerkLoaded>
                                <SignInButton mode="modal">
                                    <button
                                        type="button"
                                        className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 cursor-pointer"
                                    >
                                        Sign In with Google
                                    </button>
                                </SignInButton>
                            </ClerkLoaded>
                        </div>
                    ) : loading || !settings ? (
                        <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500">
                            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                            Loading payment details...
                        </div>
                    ) : settings.paymentsMode === "razorpay" && settings.razorpayEnabled ? (
                        <div className="py-6 text-center space-y-3 max-w-md mx-auto">
                            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                                <CreditCard className="w-6 h-6" />
                            </div>
                            <p className="text-sm text-slate-600">
                                Instant unlock of all paid resources for <strong>{durationLabel}</strong>. Receipt emailed automatically.
                            </p>
                            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
                            {submitted ? (
                                <p className="text-sm font-bold text-emerald-700">
                                    All-Access Pass activated! Enjoy all resources.
                                </p>
                            ) : (
                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() => void handleRazorpay()}
                                    className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 inline-flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                                    Pay ₹{effective.priceINR} Securely
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                            <div className="md:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center gap-2.5 text-center">
                                <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                                    <QRCodeSVG value={upiUri} size={156} level="M" />
                                </div>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-xl font-extrabold text-slate-900">
                                        ₹{effective.priceINR}
                                    </span>
                                    {effective.isOfferActive && (
                                        <span className="text-xs line-through text-slate-400">
                                            ₹{effective.regularPriceINR}
                                        </span>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => void handleCopy(settings.upiId, "upi")}
                                    className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-[11px] font-mono font-bold cursor-pointer"
                                >
                                    <span className="truncate">{settings.upiId}</span>
                                    {copiedUpi ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                                    )}
                                </button>
                                <a
                                    href={upiUri}
                                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                                >
                                    <Smartphone className="w-3.5 h-3.5" /> Pay via UPI App
                                </a>
                            </div>

                            <div className="md:col-span-7 space-y-3">
                                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2">
                                    <Clock className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                                    <p>
                                        Mostly verified within <strong>2 days</strong>. Track your real-time approval status under{" "}
                                        <strong>My Access &amp; Requests</strong>.
                                    </p>
                                </div>

                                <form onSubmit={handleSubmitManual} className="space-y-2">
                                    <label className="block text-[11px] font-bold uppercase text-slate-600">
                                        UPI Transaction / UTR ID
                                    </label>
                                    <div className="flex flex-col sm:flex-row gap-2">
                                        <input
                                            type="text"
                                            value={utrRef}
                                            onChange={(e) => setUtrRef(e.target.value)}
                                            placeholder="e.g. 435612345678"
                                            className="flex-1 p-2 border border-slate-300 rounded-xl text-xs font-mono"
                                        />
                                        <button
                                            type="submit"
                                            disabled={submitting || submitted}
                                            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-60 cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1"
                                        >
                                            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                            {submitted ? "Submitted!" : "Submit Request"}
                                        </button>
                                    </div>
                                    {error && <p className="text-xs text-rose-600">{error}</p>}
                                    {submitted && (
                                        <p className="text-xs text-emerald-700 font-semibold">
                                            Request logged as Pending Review! Check &ldquo;My Access &amp; Requests&rdquo; anytime.
                                        </p>
                                    )}
                                </form>

                                <div className="flex flex-col sm:flex-row gap-2">
                                    <a
                                        href={`mailto:${settings.adminEmail}?subject=${encodeURIComponent(
                                            emailSubject
                                        )}&body=${encodeURIComponent(emailBody)}`}
                                        className="flex-1 py-2 px-3 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 inline-flex items-center justify-center gap-1.5"
                                    >
                                        <Mail className="w-3.5 h-3.5" /> Email Proof
                                    </a>
                                    {settings.linkedinUrl && (
                                        <a
                                            href={settings.linkedinUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 py-2 px-3 rounded-xl bg-[#0A66C2] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                                        >
                                            <MessageSquare className="w-3.5 h-3.5" /> LinkedIn
                                            <ExternalLink className="w-3 h-3" />
                                        </a>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => void handleCopy(linkedInMessage, "msg")}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                                >
                                    {copiedMsg ? (
                                        <>
                                            <Check className="w-3 h-3 text-emerald-600" /> Copied LinkedIn message
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-3 h-3" /> Copy pre-filled LinkedIn message
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}
