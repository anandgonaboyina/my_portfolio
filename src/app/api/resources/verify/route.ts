import { NextResponse } from "next/server";
import { z } from "zod";
import { auth, currentUser } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/mongodb";
import { getPrimaryUserEmail } from "@/lib/auth";
import {
    fulfillRazorpayPurchase,
    getPaymentsMode,
    verifyRazorpayCheckoutSignature,
} from "@/lib/payments";
import ResourceItem from "@/models/ResourceItem";

const verifySchema = z.object({
    resourceId: z.string().trim().min(1),
    razorpay_order_id: z.string().trim().min(1),
    razorpay_payment_id: z.string().trim().min(1),
    razorpay_signature: z.string().trim().min(1),
});

export async function POST(req: Request) {
    if (getPaymentsMode() !== "razorpay") {
        return NextResponse.json(
            { error: "Razorpay verification is disabled in manual mode." },
            { status: 400 }
        );
    }

    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ error: "Authentication required." }, { status: 401 });
        }
        const user = await currentUser();
        if (!user) {
            return NextResponse.json({ error: "Unable to verify session." }, { status: 401 });
        }

        const raw = await req.json();
        const parsed = verifySchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json({ error: "Invalid verification payload." }, { status: 400 });
        }

        const isValid = verifyRazorpayCheckoutSignature({
            orderId: parsed.data.razorpay_order_id,
            paymentId: parsed.data.razorpay_payment_id,
            signature: parsed.data.razorpay_signature,
        });
        if (!isValid) {
            return NextResponse.json({ error: "Invalid payment signature." }, { status: 400 });
        }

        await connectDB();
        const resource = await ResourceItem.findById(parsed.data.resourceId).lean();
        if (!resource) {
            return NextResponse.json({ error: "Resource not found." }, { status: 404 });
        }

        const email = getPrimaryUserEmail(user).toLowerCase();
        const result = await fulfillRazorpayPurchase({
            resourceId: String(resource._id),
            clerkUserId: user.id,
            userEmail: email,
            razorpayOrderId: parsed.data.razorpay_order_id,
            razorpayPaymentId: parsed.data.razorpay_payment_id,
            amountINR: resource.priceINR || 0,
        });

        return NextResponse.json({
            verified: true,
            alreadyFulfilled: result.alreadyFulfilled,
            purchaseId: result.purchaseId,
        });
    } catch (error) {
        console.error("[api/resources/verify] POST error:", error);
        return NextResponse.json(
            { error: "Failed to verify Razorpay payment." },
            { status: 500 }
        );
    }
}
