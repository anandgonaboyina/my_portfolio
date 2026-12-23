import mongoose, { Schema, Model } from "mongoose";
import {
    PLAN_DURATION_UNITS,
    type AccessPlanDTO,
    type PaymentSettingsDTO,
} from "@/lib/types";

export interface IPaymentSettings {
    key: string;
    upiId: string;
    payeeName: string;
    adminEmail: string;
    linkedinUrl: string;
    paymentInstructions: string;
    allAccessPlans: AccessPlanDTO[];
    createdAt?: Date;
    updatedAt?: Date;
}

export const DEFAULT_ALL_ACCESS_PLANS: AccessPlanDTO[] = [];

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettingsDTO = {
    key: "primary",
    upiId: "gonaboyinaanandkumar@ybl",
    payeeName: "Gonaboyina Anand Kumar",
    adminEmail:
        (process.env.ADMIN_EMAIL || "").split(",")[0]?.trim() ||
        "anandgonaboyina@gmail.com",
    linkedinUrl: "https://www.linkedin.com/in/anand-kumar-gonaboyina-b63946378/",
    paymentInstructions:
        "Pay via any UPI app using the QR code or button below, take a screenshot of the successful transaction, and email it to me with your account email and the resource name. Payments are mostly reviewed within 2 days. If it's urgent or missed, message me on LinkedIn for faster verification (within 24 hrs).",
    allAccessPlans: [],
};

const AccessPlanSchema = new Schema<AccessPlanDTO>(
    {
        id: { type: String, required: true, trim: true },
        name: { type: String, required: true, trim: true },
        description: { type: String, default: "", trim: true },
        durationValue: { type: Number, default: null },
        durationUnit: {
            type: String,
            enum: PLAN_DURATION_UNITS,
            default: "months",
        },
        durationDays: { type: Number, default: null },
        priceINR: { type: Number, required: true, min: 0 },
        specialPriceINR: { type: Number, default: null },
        specialPriceLabel: { type: String, default: "", trim: true },
        specialPriceExpiresAt: { type: String, default: null },
        highlighted: { type: Boolean, default: false },
        active: { type: Boolean, default: true },
        order: { type: Number, default: 0 },
    },
    { _id: false }
);

const PaymentSettingsSchema = new Schema<IPaymentSettings>(
    {
        key: { type: String, required: true, unique: true, default: "primary" },
        upiId: { type: String, required: true, trim: true },
        payeeName: { type: String, required: true, trim: true },
        adminEmail: { type: String, required: true, trim: true },
        linkedinUrl: { type: String, default: "", trim: true },
        paymentInstructions: { type: String, default: "", trim: true },
        allAccessPlans: {
            type: [AccessPlanSchema],
            default: () => [],
        },
    },
    { timestamps: true }
);

if (
    mongoose.models.PaymentSettings &&
    (!mongoose.models.PaymentSettings.schema.path("allAccessPlans") ||
        !(mongoose.models.PaymentSettings.schema.path("allAccessPlans") as { schema?: { path?: (p: string) => unknown } }).schema?.path?.("durationUnit"))
) {
    delete mongoose.models.PaymentSettings;
}

const PaymentSettings: Model<IPaymentSettings> =
    mongoose.models.PaymentSettings ||
    mongoose.model<IPaymentSettings>("PaymentSettings", PaymentSettingsSchema);

export default PaymentSettings;
