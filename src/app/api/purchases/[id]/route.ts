import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { PURCHASE_STATUSES } from "@/lib/types";
import { getPaymentSettings, serializePurchase } from "@/lib/data";
import { computePlanDurationDays } from "@/lib/pricing";
import Purchase from "@/models/Purchase";
import ResourceItem from "@/models/ResourceItem";

const patchSchema = z.object({
    status: z.enum(PURCHASE_STATUSES),
    adminNote: z.string().trim().max(600).optional(),
    durationDays: z.number().int().positive().nullable().optional(),
});

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid purchase ID." }, { status: 400 });
        }

        const body = await req.json();
        const parsed = patchSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: "Invalid status payload." }, { status: 400 });
        }

        await connectDB();
        const existing = await Purchase.findById(id);
        if (!existing) {
            return NextResponse.json({ error: "Purchase record not found." }, { status: 404 });
        }

        const wasCompleted = existing.status === "completed";
        existing.status = parsed.data.status;

        if (parsed.data.adminNote !== undefined) {
            existing.adminNote = parsed.data.adminNote;
        }

        // Compute expiresAt when approving an All-Access Pass
        if (parsed.data.durationDays !== undefined) {
            existing.expiresAt =
                parsed.data.durationDays === null
                    ? null
                    : new Date(Date.now() + parsed.data.durationDays * 86400000);
        } else if (
            !wasCompleted &&
            parsed.data.status === "completed" &&
            existing.scope === "all_access" &&
            !existing.expiresAt &&
            existing.planId
        ) {
            const settings = await getPaymentSettings();
            const matchedPlan = settings.allAccessPlans.find((p) => p.id === existing.planId);
            const durDays = matchedPlan ? computePlanDurationDays(matchedPlan) : null;
            if (durDays && durDays > 0) {
                existing.expiresAt = new Date(Date.now() + durDays * 86400000);
            }
        }

        await existing.save();

        // Increment purchaseCount atomically only when transitioning single-item purchases to completed
        if (
            !wasCompleted &&
            parsed.data.status === "completed" &&
            existing.scope !== "all_access" &&
            existing.resourceId
        ) {
            await ResourceItem.findByIdAndUpdate(existing.resourceId, {
                $inc: { purchaseCount: 1 },
            });
        }

        const updated = await Purchase.findById(id)
            .populate("resourceId", "title slug type")
            .lean();

        return NextResponse.json(
            serializePurchase(updated as unknown as Record<string, unknown>)
        );
    } catch (error) {
        console.error("[api/purchases/[id]] PATCH error:", error);
        return NextResponse.json({ error: "Failed to update purchase." }, { status: 500 });
    }
}

export async function DELETE(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid purchase ID." }, { status: 400 });
        }

        await connectDB();
        const deleted = await Purchase.findByIdAndDelete(id);
        if (!deleted) {
            return NextResponse.json({ error: "Purchase record not found." }, { status: 404 });
        }
        return NextResponse.json({ message: "Purchase record deleted." });
    } catch (error) {
        console.error("[api/purchases/[id]] DELETE error:", error);
        return NextResponse.json({ error: "Failed to delete purchase." }, { status: 500 });
    }
}
