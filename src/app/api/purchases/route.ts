import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { auth, currentUser } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/mongodb";
import { getPrimaryUserEmail, isUserAuthorizedAdmin, requireAdminApi } from "@/lib/auth";
import { purchaseGrantSchema } from "@/lib/validation";
import { getPaymentSettings, serializePurchase } from "@/lib/data";
import { computePlanDurationDays, getEffectivePlanPrice } from "@/lib/pricing";
import Purchase from "@/models/Purchase";
import ResourceItem from "@/models/ResourceItem";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const wantAll = searchParams.get("all") === "true";

        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ error: "Authentication required." }, { status: 401 });
        }
        const user = await currentUser();
        if (!user) {
            return NextResponse.json({ error: "Unable to verify session." }, { status: 401 });
        }

        await connectDB();

        if (wantAll) {
            if (!isUserAuthorizedAdmin(user)) {
                return NextResponse.json({ error: "Forbidden." }, { status: 403 });
            }
            const docs = await Purchase.find()
                .populate("resourceId", "title slug type")
                .sort({ createdAt: -1 })
                .lean();
            return NextResponse.json(
                docs.map((d) => serializePurchase(d as unknown as Record<string, unknown>))
            );
        }

        // Current buyer's full request & purchase history (pending, completed, rejected, revoked)
        const email = getPrimaryUserEmail(user).toLowerCase();
        const clauses: Array<Record<string, unknown>> = [{ clerkUserId: user.id }];
        if (email) clauses.push({ userEmail: email });
        const docs = await Purchase.find({ $or: clauses })
            .populate("resourceId", "title slug type")
            .sort({ createdAt: -1 })
            .lean();

        return NextResponse.json(
            docs.map((d) => serializePurchase(d as unknown as Record<string, unknown>))
        );
    } catch (error) {
        console.error("[api/purchases] GET error:", error);
        return NextResponse.json({ error: "Failed to fetch purchases." }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const parsed = purchaseGrantSchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || "Invalid payload." },
                { status: 400 }
            );
        }

        await connectDB();
        const { scope } = parsed.data;

        let resourceObjectId: mongoose.Types.ObjectId | null = null;
        let defaultAmount = parsed.data.amountINR;
        let planName = parsed.data.planName || "";
        let expiresAt: Date | null = null;

        if (scope === "all_access") {
            let durationDays = parsed.data.durationDays;
            if (parsed.data.planId && durationDays === undefined) {
                const settings = await getPaymentSettings();
                const plan = settings.allAccessPlans.find((p) => p.id === parsed.data.planId);
                if (plan) {
                    durationDays = computePlanDurationDays(plan);
                    if (!planName) planName = plan.name;
                    if (!defaultAmount) defaultAmount = getEffectivePlanPrice(plan).priceINR;
                }
            }
            if (!planName) planName = "All-Access Pass";
            if (durationDays && durationDays > 0) {
                expiresAt = new Date(Date.now() + durationDays * 86400000);
            }
        } else {
            if (!parsed.data.resourceId || !mongoose.Types.ObjectId.isValid(parsed.data.resourceId)) {
                return NextResponse.json({ error: "Invalid resource ID." }, { status: 400 });
            }
            const resource = await ResourceItem.findById(parsed.data.resourceId);
            if (!resource) {
                return NextResponse.json({ error: "Resource not found." }, { status: 404 });
            }
            resourceObjectId = resource._id;
            if (!defaultAmount) defaultAmount = resource.priceINR || 0;
        }

        const created = await Purchase.create({
            clerkUserId: parsed.data.clerkUserId,
            userEmail: parsed.data.userEmail.toLowerCase(),
            scope,
            resourceId: resourceObjectId,
            planId: scope === "all_access" ? parsed.data.planId || "" : "",
            planName: scope === "all_access" ? planName : "",
            amountINR: defaultAmount ?? 0,
            status: parsed.data.status,
            paymentRef: parsed.data.paymentRef || "admin-grant",
            provider: "manual",
            expiresAt,
            adminNote: parsed.data.adminNote || "",
            grantedByAdmin: parsed.data.grantedByAdmin,
        });

        if (scope === "single" && resourceObjectId && parsed.data.status === "completed") {
            await ResourceItem.findByIdAndUpdate(resourceObjectId, {
                $inc: { purchaseCount: 1 },
            });
        }

        const populated = await Purchase.findById(created._id)
            .populate("resourceId", "title slug type")
            .lean();

        return NextResponse.json(
            serializePurchase(populated as unknown as Record<string, unknown>),
            { status: 201 }
        );
    } catch (error) {
        console.error("[api/purchases] POST error:", error);
        return NextResponse.json({ error: "Failed to grant access." }, { status: 500 });
    }
}
