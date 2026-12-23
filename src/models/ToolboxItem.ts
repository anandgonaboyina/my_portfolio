import mongoose, { Schema, Model } from "mongoose";
import {
    TOOLBOX_CATEGORIES,
    TOOLBOX_ORIGINS,
    type ToolboxCategory,
    type ToolboxOrigin,
} from "@/lib/types";

export interface IToolboxItem {
    title: string;
    slug: string;
    category: ToolboxCategory;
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
        category: {
            type: String,
            enum: TOOLBOX_CATEGORIES,
            default: "Dev Modules",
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

const ToolboxItem: Model<IToolboxItem> =
    mongoose.models.ToolboxItem ||
    mongoose.model<IToolboxItem>("ToolboxItem", ToolboxItemSchema);

export default ToolboxItem;
