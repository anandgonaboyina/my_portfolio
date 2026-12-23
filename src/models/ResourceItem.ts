import mongoose, { Schema, Model } from "mongoose";
import {
    RESOURCE_ACCESS_TYPES,
    RESOURCE_TYPES,
    type ResourceAccess,
    type ResourceMediaDTO,
    type ResourceType,
} from "@/lib/types";

export interface IResourceItem {
    title: string;
    slug: string;
    summary: string;
    type: ResourceType;
    category: string;
    folderPath: string;
    access: ResourceAccess;
    priceINR: number;
    allowDownload: boolean;
    tags: string[];
    contentMarkdown: string;
    media: ResourceMediaDTO;
    previewUrl: string;
    previewPublicId: string;
    previewExcerpt: string;
    purchaseCount: number;
    pinned: boolean;
    published: boolean;
    order: number;
    createdAt?: Date;
    updatedAt?: Date;
}

const ResourceMediaSchema = new Schema<ResourceMediaDTO>(
    {
        url: { type: String, default: "", trim: true },
        publicId: { type: String, default: "", trim: true },
        resourceType: {
            type: String,
            enum: ["image", "video", "raw"],
            default: "raw",
        },
        deliveryType: {
            type: String,
            enum: ["upload", "authenticated"],
            default: "upload",
        },
    },
    { _id: false }
);

const ResourceItemSchema = new Schema<IResourceItem>(
    {
        title: { type: String, required: true, trim: true },
        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        summary: { type: String, required: true, trim: true },
        type: { type: String, enum: RESOURCE_TYPES, required: true, index: true },
        category: { type: String, default: "CS Notes", trim: true, index: true },
        folderPath: { type: String, default: "", trim: true, index: true },
        access: {
            type: String,
            enum: RESOURCE_ACCESS_TYPES,
            default: "free",
            index: true,
        },
        priceINR: { type: Number, default: 0, min: 0 },
        allowDownload: { type: Boolean, default: false },
        tags: { type: [String], default: [] },
        contentMarkdown: { type: String, default: "" },
        media: { type: ResourceMediaSchema, default: () => ({}) },
        previewUrl: { type: String, default: "", trim: true },
        previewPublicId: { type: String, default: "", trim: true },
        previewExcerpt: { type: String, default: "", trim: true, maxlength: 1500 },
        purchaseCount: { type: Number, default: 0, min: 0 },
        pinned: { type: Boolean, default: false, index: true },
        published: { type: Boolean, default: false, index: true },
        order: { type: Number, default: 0, index: true },
    },
    { timestamps: true }
);

// Ensure Next.js HMR does not reuse a cached schema missing newly added fields
if (
    mongoose.models.ResourceItem &&
    (!mongoose.models.ResourceItem.schema.path("folderPath") ||
        !mongoose.models.ResourceItem.schema.path("purchaseCount") ||
        !mongoose.models.ResourceItem.schema.path("previewExcerpt") ||
        !mongoose.models.ResourceItem.schema.path("pinned"))
) {
    delete mongoose.models.ResourceItem;
}

const ResourceItem: Model<IResourceItem> =
    mongoose.models.ResourceItem ||
    mongoose.model<IResourceItem>("ResourceItem", ResourceItemSchema);

export default ResourceItem;
