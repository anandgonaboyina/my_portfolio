import crypto from "crypto";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import type { PaymentsMode, PurchaseScope } from "@/lib/types";
import Purchase from "@/models/Purchase";
import ResourceItem from "@/models/ResourceItem";

export const PORTFOLIO_RAZORPAY_APP_TAG = "portfolio_resources";

/**
 * Dual-mode payment flag.
 * Defaults strictly to "manual" (UPI/QR screenshot verification) while Razorpay KYC is pending.
 * Set PAYMENTS_MODE=razorpay + RAZORPAY_KEY_ID/SECRET/WEBHOOK_SECRET in .env to enable automated checkout.
 */
export function getPaymentsMode(): PaymentsMode {
    const raw = (process.env.PAYMENTS_MODE || "manual").trim().toLowerCase();
    return raw === "razorpay" ? "razorpay" : "manual";
}

export function isRazorpayConfigured(): boolean {
    return Boolean(
        process.env.RAZORPAY_KEY_ID?.trim() &&
            process.env.RAZORPAY_KEY_SECRET?.trim()
    );
}

export function getRazorpayPublicKeyId(): string {
    return (
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
        process.env.RAZORPAY_KEY_ID?.trim() ||
        ""
    );
}

export function verifyRazorpayCheckoutSignature(params: {
    orderId: string;
    paymentId: string;
    signature: string;
}): boolean {
    const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!secret || !params.orderId || !params.paymentId || !params.signature) return false;

    const payload = `${params.orderId}|${params.paymentId}`;
    const expected = crypto
        .createHmac("sha256", secret)
        .update(payload)
        .digest("hex");

    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(params.signature, "utf8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(
    rawBody: string,
    signatureHeader: string
): boolean {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    if (!webhookSecret || !signatureHeader) return false;

    const expected = crypto
        .createHmac("sha256", webhookSecret)
        .update(rawBody)
        .digest("hex");

    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signatureHeader, "utf8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

export async function createRazorpayOrder(params: {
    amountINR: number;
    receipt: string;
    scope?: PurchaseScope;
    resourceId?: string;
    resourceSlug?: string;
    planId?: string;
    planName?: string;
    durationDays?: number | null;
    userId: string;
    userEmail: string;
}): Promise<{ id: string; amount: number; currency: string; keyId: string }> {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keyId || !keySecret) {
        throw new Error(
            "Razorpay credentials are missing. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env."
        );
    }

    const amountPaise = Math.round(params.amountINR * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
        throw new Error("Order amount must be at least ₹1.");
    }

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
            Authorization: `Basic ${authHeader}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            amount: amountPaise,
            currency: "INR",
            receipt: params.receipt.slice(0, 40),
            // Namespaced notes prevent cross-app collisions when reusing merchant account with GrindBoard
            notes: {
                app: PORTFOLIO_RAZORPAY_APP_TAG,
                scope: params.scope || "single",
                resourceId: params.resourceId || "",
                resourceSlug: params.resourceSlug || "",
                planId: params.planId || "",
                planName: params.planName || "",
                durationDays:
                    params.durationDays === null || params.durationDays === undefined
                        ? ""
                        : String(params.durationDays),
                userId: params.userId,
                buyerEmail: params.userEmail,
            },
        }),
    });

    const body = (await res.json()) as Record<string, unknown>;
    if (!res.ok || !body.id) {
        const errMsg =
            (body.error as { description?: string } | undefined)?.description ||
            `Razorpay order creation failed (HTTP ${res.status}).`;
        throw new Error(errMsg);
    }

    return {
        id: String(body.id),
        amount: Number(body.amount ?? amountPaise),
        currency: String(body.currency ?? "INR"),
        keyId,
    };
}

/**
 * Idempotent fulfillment for verified Razorpay payments (single resource OR All-Access Pass).
 */
export async function fulfillRazorpayPurchase(params: {
    scope?: PurchaseScope;
    resourceId?: string;
    planId?: string;
    planName?: string;
    durationDays?: number | null;
    clerkUserId: string;
    userEmail: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    amountINR: number;
}): Promise<{ alreadyFulfilled: boolean; purchaseId: string }> {
    await connectDB();

    const scope: PurchaseScope = params.scope === "all_access" ? "all_access" : "single";
    if (scope === "single" && (!params.resourceId || !mongoose.Types.ObjectId.isValid(params.resourceId))) {
        throw new Error("Invalid resourceId in payment payload.");
    }

    const expiresAt =
        scope === "all_access" && params.durationDays && params.durationDays > 0
            ? new Date(Date.now() + params.durationDays * 86400000)
            : null;

    const existing = await Purchase.findOne({
        $or: [
            { razorpayPaymentId: params.razorpayPaymentId },
            { razorpayOrderId: params.razorpayOrderId },
        ],
    });

    if (existing) {
        if (existing.status === "completed") {
            return { alreadyFulfilled: true, purchaseId: String(existing._id) };
        }
        existing.status = "completed";
        existing.razorpayPaymentId = params.razorpayPaymentId;
        existing.paymentRef = params.razorpayPaymentId;
        existing.provider = "razorpay";
        if (scope === "all_access" && expiresAt) {
            existing.expiresAt = expiresAt;
        }
        if (!existing.clerkUserId && params.clerkUserId) existing.clerkUserId = params.clerkUserId;
        if (!existing.userEmail && params.userEmail) existing.userEmail = params.userEmail.toLowerCase();
        await existing.save();

        if (scope === "single" && params.resourceId) {
            await ResourceItem.findByIdAndUpdate(params.resourceId, {
                $inc: { purchaseCount: 1 },
            });
        }

        // Optional future custom unlock email hook (Razorpay sends standard receipts automatically when live):
        // await sendBrevoUnlockEmail({ to: existing.userEmail, resourceId: params.resourceId });

        return { alreadyFulfilled: false, purchaseId: String(existing._id) };
    }

    try {
        const created = await Purchase.create({
            clerkUserId: params.clerkUserId,
            userEmail: params.userEmail.toLowerCase(),
            scope,
            resourceId:
                scope === "single" && params.resourceId
                    ? new mongoose.Types.ObjectId(params.resourceId)
                    : null,
            planId: scope === "all_access" ? params.planId || "" : "",
            planName: scope === "all_access" ? params.planName || "All-Access Pass" : "",
            amountINR: params.amountINR,
            status: "completed",
            provider: "razorpay",
            razorpayOrderId: params.razorpayOrderId,
            razorpayPaymentId: params.razorpayPaymentId,
            paymentRef: params.razorpayPaymentId,
            expiresAt,
            grantedByAdmin: false,
        });

        if (scope === "single" && params.resourceId) {
            await ResourceItem.findByIdAndUpdate(params.resourceId, {
                $inc: { purchaseCount: 1 },
            });
        }

        // Optional future custom unlock email hook (Brevo):
        // await sendBrevoUnlockEmail({ to: params.userEmail, resourceId: params.resourceId });

        return { alreadyFulfilled: false, purchaseId: String(created._id) };
    } catch (err: unknown) {
        if (
            typeof err === "object" &&
            err !== null &&
            "code" in err &&
            (err as { code?: number }).code === 11000
        ) {
            const raced = await Purchase.findOne({
                $or: [
                    { razorpayPaymentId: params.razorpayPaymentId },
                    { razorpayOrderId: params.razorpayOrderId },
                ],
            }).lean();
            return {
                alreadyFulfilled: true,
                purchaseId: raced ? String(raced._id) : "",
            };
        }
        throw err;
    }
}
