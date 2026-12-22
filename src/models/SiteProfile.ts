import mongoose, { Schema, Model } from "mongoose";
import type { SocialLinkDTO } from "@/lib/types";

export interface ISiteProfile {
    key: string;
    name: string;
    headline: string;
    typewriterStrings: string[];
    bio: string;
    galleryIntro: string;
    avatarUrl: string;
    avatarPublicId: string;
    resumeUrl: string;
    email: string;
    socialLinks: SocialLinkDTO[];
    createdAt?: Date;
    updatedAt?: Date;
}

const SocialLinkSchema = new Schema<SocialLinkDTO>(
    {
        platform: {
            type: String,
            enum: ["linkedin", "github", "telegram", "youtube", "twitter", "instagram", "website", "email"],
            required: true,
        },
        label: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true },
    },
    { _id: false }
);

const SiteProfileSchema = new Schema<ISiteProfile>(
    {
        key: { type: String, required: true, unique: true, default: "primary" },
        name: { type: String, required: true, trim: true },
        headline: { type: String, required: true, trim: true },
        typewriterStrings: { type: [String], default: [] },
        bio: { type: String, required: true, trim: true },
        galleryIntro: { type: String, default: "", trim: true },
        avatarUrl: { type: String, default: "/profile.jpeg", trim: true },
        avatarPublicId: { type: String, default: "", trim: true },
        resumeUrl: { type: String, default: "", trim: true },
        email: { type: String, default: "", trim: true },
        socialLinks: { type: [SocialLinkSchema], default: [] },
    },
    { timestamps: true }
);

const SiteProfile: Model<ISiteProfile> =
    mongoose.models.SiteProfile ||
    mongoose.model<ISiteProfile>("SiteProfile", SiteProfileSchema);

export default SiteProfile;
