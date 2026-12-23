import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { projectPayloadSchema, slugify } from "@/lib/validation";
import { serializeProject } from "@/lib/data";
import {
    deleteEmptyCloudinaryFolder,
    destroyManyCloudinaryMedia,
    extractCloudinaryPublicId,
} from "@/lib/cloudinary";
import Project from "@/models/Project";

async function findProjectByIdOrSlug(idOrSlug: string) {
    if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
        const byId = await Project.findById(idOrSlug);
        if (byId) return byId;
    }
    return Project.findOne({ slug: idOrSlug.toLowerCase() });
}

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        await connectDB();
        const project = await findProjectByIdOrSlug(id);
        if (!project) {
            return NextResponse.json({ error: "Project not found." }, { status: 404 });
        }
        return NextResponse.json(
            serializeProject(project.toObject() as unknown as Record<string, unknown>)
        );
    } catch (error) {
        console.error("[api/projects/[id]] GET error:", error);
        return NextResponse.json({ error: "Failed to fetch project." }, { status: 500 });
    }
}

async function handleUpdate(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
        }

        await connectDB();
        const existing = await Project.findById(id);
        if (!existing) {
            return NextResponse.json({ error: "Project not found." }, { status: 404 });
        }

        const raw = await req.json();
        const prepared = {
            title: raw.title ?? existing.title,
            slug: raw.slug ? slugify(String(raw.slug)) : existing.slug,
            summary: raw.summary ?? existing.summary,
            caseStudy: raw.caseStudy ?? existing.caseStudy,
            techStack: raw.techStack ?? existing.techStack,
            category: raw.category ?? existing.category,
            liveUrl: raw.liveUrl ?? existing.liveUrl,
            repoUrl: raw.repoUrl ?? existing.repoUrl,
            featured: raw.featured ?? existing.featured,
            order: raw.order ?? existing.order,
            media: raw.media ?? existing.media,
        };

        const parsed = projectPayloadSchema.safeParse(prepared);
        if (!parsed.success) {
            return NextResponse.json(
                {
                    error: "Validation failed.",
                    details: parsed.error.flatten().fieldErrors,
                },
                { status: 400 }
            );
        }

        const data = parsed.data;
        const normalizedMedia = data.media.map((m, index) => ({
            ...m,
            publicId: m.publicId || extractCloudinaryPublicId(m.url) || "",
            isCover: data.media.some((x) => x.isCover) ? m.isCover : index === 0,
        }));

        // Zero-leak cleanup: find any previous media assets that were removed or replaced
        const nextPublicIds = new Set(
            normalizedMedia.map((m) => m.publicId || extractCloudinaryPublicId(m.url)).filter(Boolean)
        );
        const removedAssets = (existing.media || []).filter((oldItem) => {
            const oldId = oldItem.publicId || extractCloudinaryPublicId(oldItem.url);
            return Boolean(oldId && !nextPublicIds.has(oldId));
        });

        const previousSlug = existing.slug;
        existing.title = data.title;
        existing.slug = data.slug;
        existing.summary = data.summary;
        existing.caseStudy = data.caseStudy;
        existing.techStack = data.techStack;
        existing.category = data.category;
        existing.liveUrl = data.liveUrl;
        existing.repoUrl = data.repoUrl;
        existing.featured = data.featured;
        existing.order = Number(data.order ?? 0);
        existing.media = normalizedMedia;

        await existing.save();

        if (removedAssets.length > 0) {
            await destroyManyCloudinaryMedia(removedAssets);
        }

        revalidatePath("/");
        revalidatePath("/projects");
        if (previousSlug) revalidatePath(`/projects/${previousSlug}`);
        if (existing.slug && existing.slug !== previousSlug) {
            revalidatePath(`/projects/${existing.slug}`);
        }

        return NextResponse.json(
            serializeProject(existing.toObject() as unknown as Record<string, unknown>)
        );
    } catch (error: unknown) {
        console.error("[api/projects/[id]] UPDATE error:", error);
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            (error as { code?: number }).code === 11000
        ) {
            return NextResponse.json(
                { error: "Another project already uses this slug." },
                { status: 409 }
            );
        }
        return NextResponse.json({ error: "Failed to update project." }, { status: 500 });
    }
}

export const PUT = handleUpdate;
export const PATCH = handleUpdate;

export async function DELETE(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
        }

        await connectDB();
        const existing = await Project.findById(id);
        if (!existing) {
            return NextResponse.json({ error: "Project not found." }, { status: 404 });
        }

        // Destroy all associated Cloudinary media assets before removing the DB record
        if (existing.media && existing.media.length > 0) {
            await destroyManyCloudinaryMedia(existing.media);
        }
        await deleteEmptyCloudinaryFolder(`portfolio/projects/${existing.slug}/videos`);
        await deleteEmptyCloudinaryFolder(`portfolio/projects/${existing.slug}`);

        const deletedSlug = existing.slug;
        await Project.findByIdAndDelete(id);

        revalidatePath("/");
        revalidatePath("/projects");
        if (deletedSlug) revalidatePath(`/projects/${deletedSlug}`);

        return NextResponse.json({ message: "Project and associated media deleted." });
    } catch (error) {
        console.error("[api/projects/[id]] DELETE error:", error);
        return NextResponse.json({ error: "Failed to delete project." }, { status: 500 });
    }
}
