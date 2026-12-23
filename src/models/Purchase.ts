import mongoose, { Schema, Model, Types } from "mongoose";
import {
    PAYMENT_PROVIDERS,
    PURCHASE_SCOPES,
    PURCHASE_STATUSES,
    type PaymentProvider,
    type PurchaseScope,
    type PurchaseStatus,
} from "@/lib/types";

export interface IPurchase {
    clerkUserId: string;
    userEmail: string;
    scope: PurchaseScope;
    resourceId?: Types.ObjectId | null;
    planId?: string;
    planName?: string;
    amountINR: number;
    status: PurchaseStatus;
    paymentRef: string;
    provider: PaymentProvider;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    expiresAt?: Date | null;
    adminNote?: string;
    grantedByAdmin: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

const PurchaseSchema = new Schema<IPurchase>(
    {
        clerkUserId: { type: String, default: "", trim: true, index: true },
        userEmail: { type: String, default: "", lowercase: true, trim: true, index: true },
        scope: {
            type: String,
            enum: PURCHASE_SCOPES,
            default: "single",
            index: true,
        },
        resourceId: {
            type: Schema.Types.ObjectId,
            ref: "ResourceItem",
            required: false,
            default: null,
            index: true,
        },
        planId: { type: String, default: "", trim: true },
        planName: { type: String, default: "", trim: true },
        amountINR: { type: Number, default: 0, min: 0 },
        status: {
            type: String,
            enum: PURCHASE_STATUSES,
            default: "completed",
            index: true,
        },
        paymentRef: { type: String, default: "", trim: true },
        provider: {
            type: String,
            enum: PAYMENT_PROVIDERS,
            default: "manual",
            index: true,
        },
        razorpayOrderId: { type: String, trim: true },
        razorpayPaymentId: { type: String, trim: true },
        expiresAt: { type: Date, default: null },
        adminNote: { type: String, default: "", trim: true, maxlength: 600 },
        grantedByAdmin: { type: Boolean, default: false },
    },
    { timestamps: true }
);

PurchaseSchema.index({ clerkUserId: 1, resourceId: 1 });
PurchaseSchema.index({ userEmail: 1, resourceId: 1 });
PurchaseSchema.index({ clerkUserId: 1, scope: 1, status: 1 });

// Unique partial indexes prevent duplicate fulfillment while ignoring manual records without Razorpay IDs
PurchaseSchema.index(
    { razorpayOrderId: 1 },
    {
        unique: true,
        partialFilterExpression: { razorpayOrderId: { $type: "string" } },
    }
);
PurchaseSchema.index(
    { razorpayPaymentId: 1 },
    {
        unique: true,
        partialFilterExpression: { razorpayPaymentId: { $type: "string" } },
    }
);

if (
    mongoose.models.Purchase &&
    (!mongoose.models.Purchase.schema.path("provider") ||
        !mongoose.models.Purchase.schema.path("scope") ||
        !mongoose.models.Purchase.schema.path("expiresAt") ||
        !mongoose.models.Purchase.schema.path("adminNote"))
) {
    delete mongoose.models.Purchase;
}

const Purchase: Model<IPurchase> =
    mongoose.models.Purchase || mongoose.model<IPurchase>("Purchase", PurchaseSchema);

export default Purchase;
