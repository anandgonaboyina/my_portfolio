import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { PURCHASE_STATUSES } from "@/lib/types";
import { serializePurchase } from "@/lib/data";
import Purchase from "@/models/Purchase";
import ResourceItem from "@/models/ResourceItem";

const patchSchema = z.object({
    status: z.enum(PURCHASE_STATUSES),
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
            return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
        }

        await connectDB();
        const existing = await Purchase.findById(id);
        if (!existing) {
            return NextResponse.json({ error: "Purchase record not found." }, { status: 404 });
        }

        const wasCompleted = existing.status === "completed";
        existing.status = parsed.data.status;
        await existing.save();

        // Increment purchaseCount atomically only when transitioning to completed
        if (!wasCompleted && parsed.data.status === "completed") {
            await ResourceItem.findByIdAndUpdate(existing.resourceId, {
                $inc: { purchaseCount: 1 },
            });
        }

        const updated = await Purchase.findById(id)
            .populate("resourceId", "title slug")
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
