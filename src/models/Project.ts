import mongoose, { Schema, Model } from "mongoose";
import type { CaseStudyDTO, ProjectMediaDTO } from "@/lib/types";

export interface IProject {
    title: string;
    slug: string;
    summary: string;
    caseStudy: CaseStudyDTO;
    techStack: string[];
    category: string;
    liveUrl: string;
    repoUrl: string;
    featured: boolean;
    order: number;
    media: ProjectMediaDTO[];
    createdAt?: Date;
    updatedAt?: Date;
}

const ProjectMediaSchema = new Schema<ProjectMediaDTO>(
    {
        url: { type: String, required: true, trim: true },
        publicId: { type: String, default: "", trim: true },
        resourceType: { type: String, enum: ["image", "video"], default: "image" },
        caption: { type: String, default: "", trim: true },
        isCover: { type: Boolean, default: false },
        width: { type: Number },
        height: { type: Number },
        aspectRatio: { type: String },
    },
    { _id: false }
);

const CaseStudySchema = new Schema<CaseStudyDTO>(
    {
        markdown: { type: String, default: "" },
        problem: { type: String, default: "" },
        solution: { type: String, default: "" },
        architecture: { type: String, default: "" },
        challenges: { type: String, default: "" },
        outcomes: { type: String, default: "" },
    },
    { _id: false }
);

const ProjectSchema = new Schema<IProject>(
    {
        title: { type: String, required: true, trim: true },
        slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
        summary: { type: String, required: true, trim: true },
        caseStudy: { type: CaseStudySchema, default: () => ({}) },
        techStack: { type: [String], default: [] },
        category: { type: String, default: "Full-Stack Web", trim: true },
        liveUrl: { type: String, default: "", trim: true },
        repoUrl: { type: String, default: "", trim: true },
        featured: { type: Boolean, default: false },
        order: { type: Number, default: 0, index: true },
        media: { type: [ProjectMediaSchema], default: [] },
    },
    { timestamps: true }
);

const Project: Model<IProject> =
    mongoose.models.Project || mongoose.model<IProject>("Project", ProjectSchema);

export default Project;
