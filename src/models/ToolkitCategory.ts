import mongoose, { Schema, Model } from "mongoose";

export interface IToolkitCategory {
    name: string;
    order: number;
    createdAt?: Date;
    updatedAt?: Date;
}

const ToolkitCategorySchema = new Schema<IToolkitCategory>(
    {
        name: { type: String, required: true, unique: true, trim: true },
        order: { type: Number, default: 0, index: true },
    },
    { timestamps: true }
);

const ToolkitCategory: Model<IToolkitCategory> =
    mongoose.models.ToolkitCategory ||
    mongoose.model<IToolkitCategory>("ToolkitCategory", ToolkitCategorySchema);

export default ToolkitCategory;
