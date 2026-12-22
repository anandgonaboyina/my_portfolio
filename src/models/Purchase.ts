import mongoose, { Schema, Model, Types } from "mongoose";
import { PURCHASE_STATUSES, type PurchaseStatus } from "@/lib/types";

export interface IPurchase {
    clerkUserId: string;
    userEmail: string;
    resourceId: Types.ObjectId;
    amountINR: number;
    status: PurchaseStatus;
    paymentRef: string;
    grantedByAdmin: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

const PurchaseSchema = new Schema<IPurchase>(
    {
        clerkUserId: { type: String, default: "", trim: true, index: true },
        userEmail: { type: String, default: "", lowercase: true, trim: true, index: true },
        resourceId: {
            type: Schema.Types.ObjectId,
            ref: "ResourceItem",
            required: true,
            index: true,
        },
        amountINR: { type: Number, default: 0, min: 0 },
        status: {
            type: String,
            enum: PURCHASE_STATUSES,
            default: "completed",
            index: true,
        },
        paymentRef: { type: String, default: "", trim: true },
        grantedByAdmin: { type: Boolean, default: false },
    },
    { timestamps: true }
);

PurchaseSchema.index({ clerkUserId: 1, resourceId: 1 });
PurchaseSchema.index({ userEmail: 1, resourceId: 1 });

const Purchase: Model<IPurchase> =
    mongoose.models.Purchase || mongoose.model<IPurchase>("Purchase", PurchaseSchema);

export default Purchase;
