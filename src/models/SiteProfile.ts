import mongoose, { Schema, Model } from "mongoose";
import {
    RESOURCES_VISIBILITY_OPTIONS,
    type ResourcesVisibility,
    type SiteSectionsDTO,
    type SocialLinkDTO,
} from "@/lib/types";

export interface ISiteProfile {
    key: string;
    name: string;
    headline: string;
    typewriterStrings: string[];
    bio: string;
    location: string;
    availabilityBadge: string;
    galleryIntro: string;
    avatarUrl: string;
    avatarPublicId: string;
    heroBannerUrl: string;
    heroBannerPublicId: string;
    resumeUrl: string;
    email: string;
    socialLinks: SocialLinkDTO[];
    sections: SiteSectionsDTO;
    resourcesVisibility: ResourcesVisibility;
    createdAt?: Date;
    updatedAt?: Date;
}

const SocialLinkSchema = new Schema<SocialLinkDTO>(
    {
        id: { type: String, default: "", trim: true },
        platform: {
            type: String,
            enum: ["linkedin", "github", "telegram", "youtube", "twitter", "instagram", "website", "email"],
            required: true,
        },
        label: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true },
        order: { type: Number, default: 0 },
    },
    { _id: false }
);

const SiteSectionsSchema = new Schema<SiteSectionsDTO>(
    {
        projectsHeading: { type: String, default: "Featured Projects", trim: true },
        projectsSubtitle: {
            type: String,
            default:
                "A collection of my work spanning full-stack web development, backend architecture, and physical hardware/IoT builds.",
            trim: true,
        },
        skillsHeading: { type: String, default: "My Tech Stack", trim: true },
        skillsSubtitle: { type: String, default: "", trim: true },
        galleryHeading: { type: String, default: "Beyond Code", trim: true },
        gallerySubtitle: {
            type: String,
            default:
                "My work doesn't stop at a standard IDE. Between wiring up microcontrollers, modding Android systems (rooting, custom ROMs & OS tinkering), editing visuals, and exploring everyday tech—I love pushing tools and systems to their absolute limits.",
            trim: true,
        },
        resourcesHeading: { type: String, default: "Resources & Courses", trim: true },
        resourcesSubtitle: {
            type: String,
            default:
                "CS & JEE notes, PDF guides, scripts, and hands-on courses — browse free items or sign in with Google to access your unlocked library.",
            trim: true,
        },
        footerNote: {
            type: String,
            default: "Built with Next.js, MongoDB Atlas & Cloudinary.",
            trim: true,
        },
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
        location: { type: String, default: "", trim: true },
        availabilityBadge: { type: String, default: "", trim: true },
        galleryIntro: { type: String, default: "", trim: true },
        avatarUrl: { type: String, default: "/profile.jpeg", trim: true },
        avatarPublicId: { type: String, default: "", trim: true },
        heroBannerUrl: { type: String, default: "", trim: true },
        heroBannerPublicId: { type: String, default: "", trim: true },
        resumeUrl: { type: String, default: "", trim: true },
        email: { type: String, default: "", trim: true },
        socialLinks: { type: [SocialLinkSchema], default: [] },
        sections: { type: SiteSectionsSchema, default: () => ({}) },
        resourcesVisibility: {
            type: String,
            enum: RESOURCES_VISIBILITY_OPTIONS,
            default: "hidden",
        },
    },
    { timestamps: true }
);

// Invalidate HMR-cached schema if any newer field is missing
if (
    mongoose.models.SiteProfile &&
    (!mongoose.models.SiteProfile.schema.path("resourcesVisibility") ||
        !mongoose.models.SiteProfile.schema.path("sections") ||
        !mongoose.models.SiteProfile.schema.path("heroBannerUrl") ||
        !(mongoose.models.SiteProfile.schema.path("socialLinks") as { schema?: { path?: (p: string) => unknown } }).schema?.path?.("order"))
) {
    delete mongoose.models.SiteProfile;
}

const SiteProfile: Model<ISiteProfile> =
    mongoose.models.SiteProfile ||
    mongoose.model<ISiteProfile>("SiteProfile", SiteProfileSchema);

export default SiteProfile;
