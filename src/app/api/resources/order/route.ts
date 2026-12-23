import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { auth, currentUser } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/mongodb";
import { getPrimaryUserEmail } from "@/lib/auth";
import { getPaymentSettings } from "@/lib/data";
import { computePlanDurationDays, getEffectivePlanPrice } from "@/lib/pricing";
import {
    createRazorpayOrder,
    getPaymentsMode,
    isRazorpayConfigured,
} from "@/lib/payments";
import ResourceItem from "@/models/ResourceItem";
import Purchase from "@/models/Purchase";

const orderSchema = z.object({
    scope: z.enum(["single", "all_access"]).default("single"),
    resourceId: z.string().trim().optional().default(""),
    planId: z.string().trim().optional().default(""),
});

export async function POST(req: Request) {
    if (getPaymentsMode() !== "razorpay" || !isRazorpayConfigured()) {
        return NextResponse.json(
            {
                error: "Automated Razorpay checkout is currently disabled. Please use UPI/QR manual checkout.",
                code: "MANUAL_MODE",
            },
            { status: 400 }
        );
    }

    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json(
                { error: "Sign in with Google before purchasing." },
                { status: 401 }
            );
        }
        const user = await currentUser();
        if (!user) {
            return NextResponse.json({ error: "Unable to verify session." }, { status: 401 });
        }

        const raw = await req.json();
        const parsed = orderSchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json({ error: "Invalid order payload." }, { status: 400 });
        }

        await connectDB();
        const email = getPrimaryUserEmail(user).toLowerCase();

        if (parsed.data.scope === "all_access") {
            const settings = await getPaymentSettings();
            const plan = settings.allAccessPlans.find(
                (p) => p.id === parsed.data.planId && p.active
            );
            if (!plan) {
                return NextResponse.json(
                    { error: "Selected All-Access plan is unavailable." },
                    { status: 404 }
                );
            }
            const effective = getEffectivePlanPrice(plan);
            if (effective.priceINR <= 0) {
                return NextResponse.json(
                    { error: "Selected All-Access plan is unavailable." },
                    { status: 400 }
                );
            }

            const order = await createRazorpayOrder({
                amountINR: effective.priceINR,
                receipt: `all_${plan.id.slice(0, 12)}_${Date.now().toString(36)}`,
                scope: "all_access",
                planId: plan.id,
                planName: plan.name,
                durationDays: computePlanDurationDays(plan),
                userId: user.id,
                userEmail: email,
            });

            return NextResponse.json({
                orderId: order.id,
                amount: order.amount,
                currency: order.currency,
                keyId: order.keyId,
                resourceTitle: plan.name,
                userEmail: email,
            });
        }

        if (!parsed.data.resourceId || !mongoose.Types.ObjectId.isValid(parsed.data.resourceId)) {
            return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
        }

        const resource = await ResourceItem.findById(parsed.data.resourceId).lean();
        if (!resource || !resource.published) {
            return NextResponse.json({ error: "Resource not found." }, { status: 404 });
        }
        if (resource.access !== "paid" || !resource.priceINR || resource.priceINR <= 0) {
            return NextResponse.json({ error: "This resource does not require payment." }, { status: 400 });
        }

        const existing = await Purchase.findOne({
            resourceId: resource._id,
            status: "completed",
            $or: [{ clerkUserId: user.id }, ...(email ? [{ userEmail: email }] : [])],
        }).lean();

        if (existing) {
            return NextResponse.json({ alreadyUnlocked: true }, { status: 200 });
        }

        const order = await createRazorpayOrder({
            amountINR: resource.priceINR,
            receipt: `res_${String(resource._id).slice(-10)}_${Date.now().toString(36)}`,
            scope: "single",
            resourceId: String(resource._id),
            resourceSlug: resource.slug,
            userId: user.id,
            userEmail: email,
        });

        return NextResponse.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: order.keyId,
            resourceTitle: resource.title,
            resourceSlug: resource.slug,
            userEmail: email,
        });
    } catch (error) {
        console.error("[api/resources/order] POST error:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Failed to create order." },
            { status: 500 }
        );
    }
}
