import mongoose, { Schema, Model } from "mongoose";
import { GALLERY_CATEGORIES, type GalleryCategory, type GalleryMediaDTO } from "@/lib/types";

export interface IGalleryItem {
    title: string;
    caption: string;
    category: GalleryCategory;
    media: GalleryMediaDTO;
    pinned: boolean;
    order: number;
    createdAt?: Date;
    updatedAt?: Date;
}

const GalleryMediaSchema = new Schema<GalleryMediaDTO>(
    {
        url: { type: String, required: true, trim: true },
        publicId: { type: String, default: "", trim: true },
        resourceType: { type: String, enum: ["image", "video"], default: "image" },
        width: { type: Number, default: 0 },
        height: { type: Number, default: 0 },
        aspectRatio: { type: String, default: "4 / 3" },
    },
    { _id: false }
);

const GalleryItemSchema = new Schema<IGalleryItem>(
    {
        title: { type: String, required: true, trim: true },
        caption: { type: String, default: "", trim: true },
        category: { type: String, enum: GALLERY_CATEGORIES, default: "Life/Tech", index: true },
        media: { type: GalleryMediaSchema, required: true },
        pinned: { type: Boolean, default: false, index: true },
        order: { type: Number, default: 0, index: true },
    },
    { timestamps: true }
);

if (
    mongoose.models.GalleryItem &&
    !mongoose.models.GalleryItem.schema.path("pinned")
) {
    delete mongoose.models.GalleryItem;
}

const GalleryItem: Model<IGalleryItem> =
    mongoose.models.GalleryItem ||
    mongoose.model<IGalleryItem>("GalleryItem", GalleryItemSchema);

export default GalleryItem;
