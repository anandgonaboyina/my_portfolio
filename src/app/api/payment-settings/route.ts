import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { paymentSettingsSchema } from "@/lib/validation";
import { getPaymentSettings, serializePaymentSettings } from "@/lib/data";
import { getPaymentsMode, getRazorpayPublicKeyId, isRazorpayConfigured } from "@/lib/payments";
import PaymentSettings from "@/models/PaymentSettings";

export const dynamic = "force-dynamic";

export async function GET() {
    const settings = await getPaymentSettings();
    const paymentsMode = getPaymentsMode();
    return NextResponse.json(
        {
            ...settings,
            paymentsMode,
            razorpayEnabled: paymentsMode === "razorpay" && isRazorpayConfigured(),
            razorpayKeyId:
                paymentsMode === "razorpay" ? getRazorpayPublicKeyId() : "",
        },
        {
            headers: { "Cache-Control": "no-store, max-age=0" },
        }
    );
}

export async function PUT(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const parsed = paymentSettingsSchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || "Invalid payment settings." },
                { status: 400 }
            );
        }

        await connectDB();
        await PaymentSettings.collection.updateOne(
            { key: "primary" },
            {
                $set: {
                    key: "primary",
                    ...parsed.data,
                    updatedAt: new Date(),
                },
            },
            { upsert: true }
        );

        const fresh = await PaymentSettings.collection.findOne({ key: "primary" });
        revalidatePath("/resources");

        return NextResponse.json(
            serializePaymentSettings(fresh as unknown as Record<string, unknown>),
            { headers: { "Cache-Control": "no-store, max-age=0" } }
        );
    } catch (error) {
        console.error("[api/payment-settings] PUT error:", error);
        return NextResponse.json(
            { error: "Failed to save payment settings." },
            { status: 500 }
        );
    }
}
