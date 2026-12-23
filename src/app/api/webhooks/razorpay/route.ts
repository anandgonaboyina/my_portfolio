import { NextResponse } from "next/server";
import {
    PORTFOLIO_RAZORPAY_APP_TAG,
    fulfillRazorpayPurchase,
    verifyRazorpayWebhookSignature,
} from "@/lib/payments";

/**
 * Razorpay Server Webhook Handler (idempotent).
 * Reuses the same merchant account safely alongside GrindBoard by ignoring any event
 * whose `notes.app` does not equal `"portfolio_resources"`.
 */
export async function POST(req: Request) {
    try {
        const signature = req.headers.get("x-razorpay-signature") || "";
        const rawBody = await req.text();

        if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
            return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
        }

        const payload = JSON.parse(rawBody) as {
            event?: string;
            payload?: {
                payment?: {
                    entity?: {
                        id?: string;
                        order_id?: string;
                        amount?: number;
                        email?: string;
                        status?: string;
                        notes?: Record<string, string>;
                    };
                };
                order?: {
                    entity?: {
                        id?: string;
                        amount?: number;
                        notes?: Record<string, string>;
                    };
                };
            };
        };

        const event = payload.event || "";
        if (event !== "payment.captured" && event !== "order.paid") {
            return NextResponse.json({ ok: true, ignored: true, reason: "event_not_handled" });
        }

        const paymentEntity = payload.payload?.payment?.entity;
        const orderEntity = payload.payload?.order?.entity;
        const notes = paymentEntity?.notes || orderEntity?.notes || {};

        // Multi-app safety: ignore events belonging to other apps (e.g. GrindBoard)
        if (notes.app !== PORTFOLIO_RAZORPAY_APP_TAG) {
            return NextResponse.json({ ok: true, ignored: true, reason: "foreign_app" });
        }

        const scope = notes.scope === "all_access" ? "all_access" : "single";
        const resourceId = notes.resourceId || "";
        const planId = notes.planId || "";
        const planName = notes.planName || "";
        const durationDays = notes.durationDays ? Number(notes.durationDays) : null;
        const clerkUserId = notes.userId || "";
        const userEmail = (notes.buyerEmail || paymentEntity?.email || "").toLowerCase();
        const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id || "";
        const razorpayPaymentId = paymentEntity?.id || "";
        const amountPaise = Number(paymentEntity?.amount ?? orderEntity?.amount ?? 0);

        if ((scope === "single" && !resourceId) || !razorpayOrderId || !razorpayPaymentId) {
            return NextResponse.json(
                { ok: false, error: "Missing required notes or payment identifiers." },
                { status: 400 }
            );
        }

        const result = await fulfillRazorpayPurchase({
            scope,
            resourceId,
            planId,
            planName,
            durationDays,
            clerkUserId,
            userEmail,
            razorpayOrderId,
            razorpayPaymentId,
            amountINR: Math.round(amountPaise / 100),
        });

        return NextResponse.json({
            ok: true,
            alreadyFulfilled: result.alreadyFulfilled,
            purchaseId: result.purchaseId,
        });
    } catch (error) {
        console.error("[api/webhooks/razorpay] POST error:", error);
        return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
    }
}
