import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { auth, currentUser } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/mongodb";
import { getPrimaryUserEmail } from "@/lib/auth";
import { purchaseRequestSchema } from "@/lib/validation";
import { serializePurchase } from "@/lib/data";
import Purchase from "@/models/Purchase";
import ResourceItem from "@/models/ResourceItem";

export async function POST(req: Request) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json(
                { error: "Sign in with Google before submitting a payment reference." },
                { status: 401 }
            );
        }

        const user = await currentUser();
        if (!user) {
            return NextResponse.json({ error: "Unable to verify session." }, { status: 401 });
        }

        const raw = await req.json();
        const parsed = purchaseRequestSchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || "Invalid request." },
                { status: 400 }
            );
        }

        if (!mongoose.Types.ObjectId.isValid(parsed.data.resourceId)) {
            return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
        }

        await connectDB();
        const resource = await ResourceItem.findById(parsed.data.resourceId);
        if (!resource) {
            return NextResponse.json({ error: "Resource not found." }, { status: 404 });
        }

        const email = getPrimaryUserEmail(user).toLowerCase();

        // Check if already unlocked or pending
        const existing = await Purchase.findOne({
            resourceId: resource._id,
            $or: [{ clerkUserId: user.id }, ...(email ? [{ userEmail: email }] : [])],
            status: { $in: ["completed", "pending"] },
        });

        if (existing) {
            if (existing.status === "completed") {
                return NextResponse.json(
                    { message: "Already unlocked!", status: "completed" },
                    { status: 200 }
                );
            }
            // Update UTR reference on existing pending request
            if (parsed.data.paymentRef) {
                existing.paymentRef = parsed.data.paymentRef;
                await existing.save();
            }
            const populated = await Purchase.findById(existing._id)
                .populate("resourceId", "title slug")
                .lean();
            return NextResponse.json(
                serializePurchase(populated as unknown as Record<string, unknown>),
                { status: 200 }
            );
        }

        const created = await Purchase.create({
            clerkUserId: user.id,
            userEmail: email,
            resourceId: resource._id,
            amountINR: resource.priceINR || 0,
            status: "pending",
            paymentRef: parsed.data.paymentRef || "awaiting-verification",
            grantedByAdmin: false,
        });

        const populated = await Purchase.findById(created._id)
            .populate("resourceId", "title slug")
            .lean();

        return NextResponse.json(
            serializePurchase(populated as unknown as Record<string, unknown>),
            { status: 201 }
        );
    } catch (error) {
        console.error("[api/purchases/request] POST error:", error);
        return NextResponse.json(
            { error: "Failed to submit payment request." },
            { status: 500 }
        );
    }
}
