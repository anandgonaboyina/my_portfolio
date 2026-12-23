import mongoose, { Schema, Model } from "mongoose";
import { TOOLBOX_ORIGINS, type ToolboxOrigin } from "@/lib/types";

export interface IToolboxItem {
    title: string;
    slug: string;
    category: string;
    origin: ToolboxOrigin;
    summary: string;
    codeSnippet: string;
    repoUrl: string;
    downloadUrl: string;
    externalUrl: string;
    tags: string[];
    pinned: boolean;
    order: number;
    createdAt?: Date;
    updatedAt?: Date;
}

const ToolboxItemSchema = new Schema<IToolboxItem>(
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
        // Dynamic category string managed via ToolkitCategory collection (no hardcoded enum!)
        category: {
            type: String,
            required: true,
            default: "General",
            trim: true,
            index: true,
        },
        origin: {
            type: String,
            enum: TOOLBOX_ORIGINS,
            default: "Built by Me",
            index: true,
        },
        summary: { type: String, required: true, trim: true },
        codeSnippet: { type: String, default: "" },
        repoUrl: { type: String, default: "", trim: true },
        downloadUrl: { type: String, default: "", trim: true },
        externalUrl: { type: String, default: "", trim: true },
        tags: { type: [String], default: [] },
        pinned: { type: Boolean, default: false, index: true },
        order: { type: Number, default: 0, index: true },
    },
    { timestamps: true }
);

// Clear HMR-cached model if old enum validator is still attached
if (
    mongoose.models.ToolboxItem &&
    "enumValues" in (mongoose.models.ToolboxItem.schema.path("category") || {})
) {
    const pathObj = mongoose.models.ToolboxItem.schema.path("category") as {
        enumValues?: string[];
    };
    if (Array.isArray(pathObj.enumValues) && pathObj.enumValues.length > 0) {
        delete mongoose.models.ToolboxItem;
    }
}

const ToolboxItem: Model<IToolboxItem> =
    mongoose.models.ToolboxItem ||
    mongoose.model<IToolboxItem>("ToolboxItem", ToolboxItemSchema);

export default ToolboxItem;
