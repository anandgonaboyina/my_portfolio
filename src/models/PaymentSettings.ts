import mongoose, { Schema, Model } from "mongoose";

export interface IPaymentSettings {
    key: string;
    upiId: string;
    payeeName: string;
    adminEmail: string;
    linkedinUrl: string;
    paymentInstructions: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export const DEFAULT_PAYMENT_SETTINGS = {
    key: "primary",
    upiId: "gonaboyinaanandkumar@ybl",
    payeeName: "Gonaboyina Anand Kumar",
    adminEmail:
        (process.env.ADMIN_EMAIL || "").split(",")[0]?.trim() ||
        "anandgonaboyina@gmail.com",
    linkedinUrl: "https://www.linkedin.com/in/anand-kumar-gonaboyina-b63946378/",
    paymentInstructions:
        "Pay via any UPI app using the QR code or button below, take a screenshot of the successful transaction, and email it to me with your account email and the resource name. Payments are mostly reviewed within 2 days. If it's urgent or missed, message me on LinkedIn for faster verification (within 24 hrs).",
} as const;

const PaymentSettingsSchema = new Schema<IPaymentSettings>(
    {
        key: { type: String, required: true, unique: true, default: "primary" },
        upiId: { type: String, required: true, trim: true },
        payeeName: { type: String, required: true, trim: true },
        adminEmail: { type: String, required: true, trim: true },
        linkedinUrl: { type: String, default: "", trim: true },
        paymentInstructions: { type: String, default: "", trim: true },
    },
    { timestamps: true }
);

const PaymentSettings: Model<IPaymentSettings> =
    mongoose.models.PaymentSettings ||
    mongoose.model<IPaymentSettings>("PaymentSettings", PaymentSettingsSchema);

export default PaymentSettings;
