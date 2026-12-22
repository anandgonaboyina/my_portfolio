import mongoose, { Schema, Model } from "mongoose";
import { SKILL_CATEGORIES, type SkillCategory } from "@/lib/types";

export interface ISkill {
    name: string;
    category: SkillCategory;
    iconKey: string;
    logoUrl: string;
    proficiency: number;
    order: number;
    createdAt?: Date;
    updatedAt?: Date;
}

const SkillSchema = new Schema<ISkill>(
    {
        name: { type: String, required: true, unique: true, trim: true },
        category: { type: String, enum: SKILL_CATEGORIES, required: true, index: true },
        iconKey: { type: String, default: "", trim: true },
        logoUrl: { type: String, default: "", trim: true },
        proficiency: { type: Number, default: 80, min: 0, max: 100 },
        order: { type: Number, default: 0, index: true },
    },
    { timestamps: true }
);

const Skill: Model<ISkill> =
    mongoose.models.Skill || mongoose.model<ISkill>("Skill", SkillSchema);

export default Skill;
