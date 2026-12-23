import mongoose, { Schema, Model } from "mongoose";
import type { AccessPlanDTO, PaymentSettingsDTO } from "@/lib/types";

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

export const DEFAULT_ALL_ACCESS_PLANS: AccessPlanDTO[] = [
    {
        id: "6-month-pass",
        name: "6-Month Pass",
        description: "Unlock all current & new paid notes, PDFs, scripts, and courses for 6 months.",
        priceINR: 499,
        durationDays: 180,
        active: true,
    },
    {
        id: "1-year-pass",
        name: "1-Year Pass",
        description: "Full access to every paid resource for a complete academic year.",
        priceINR: 799,
        durationDays: 365,
        active: true,
    },
    {
        id: "lifetime-pass",
        name: "Lifetime Pass",
        description: "Pay once and keep permanent access to all paid resources & future drops.",
        priceINR: 1499,
        durationDays: null,
        active: true,
    },
];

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
    allAccessPlans: DEFAULT_ALL_ACCESS_PLANS,
};

const AccessPlanSchema = new Schema<AccessPlanDTO>(
    {
        id: { type: String, required: true, trim: true },
        name: { type: String, required: true, trim: true },
        description: { type: String, default: "", trim: true },
        priceINR: { type: Number, required: true, min: 0 },
        durationDays: { type: Number, default: null },
        active: { type: Boolean, default: true },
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
            default: () => DEFAULT_ALL_ACCESS_PLANS,
        },
    },
    { timestamps: true }
);

if (
    mongoose.models.PaymentSettings &&
    !mongoose.models.PaymentSettings.schema.path("allAccessPlans")
) {
    delete mongoose.models.PaymentSettings;
}

const PaymentSettings: Model<IPaymentSettings> =
    mongoose.models.PaymentSettings ||
    mongoose.model<IPaymentSettings>("PaymentSettings", PaymentSettingsSchema);

export default PaymentSettings;
