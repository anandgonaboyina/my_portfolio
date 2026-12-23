import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { auth, currentUser } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/mongodb";
import { isUserAuthorizedAdmin, requireAdminApi } from "@/lib/auth";
import { resourcePayloadSchema, slugify } from "@/lib/validation";
import { serializeResource } from "@/lib/data";
import { destroyCloudinaryMedia, extractCloudinaryPublicId } from "@/lib/cloudinary";
import ResourceItem from "@/models/ResourceItem";
import Purchase from "@/models/Purchase";

async function findByIdOrSlug(idOrSlug: string) {
    if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
        const byId = await ResourceItem.findById(idOrSlug);
        if (byId) return byId;
    }
    return ResourceItem.findOne({ slug: idOrSlug.toLowerCase() });
}

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;
        await connectDB();
        const doc = await findByIdOrSlug(slug);
        if (!doc) {
            return NextResponse.json({ error: "Resource not found." }, { status: 404 });
        }

        let isAdmin = false;
        const { userId } = await auth();
        if (userId) {
            const user = await currentUser();
            if (user) isAdmin = isUserAuthorizedAdmin(user);
        }

        if (!doc.published && !isAdmin) {
            return NextResponse.json({ error: "Resource not found." }, { status: 404 });
        }

        return NextResponse.json(
            serializeResource(doc.toObject() as unknown as Record<string, unknown>, {
                redactPaid: !isAdmin,
            })
        );
    } catch (error) {
        console.error("[api/resources/[slug]] GET error:", error);
        return NextResponse.json({ error: "Failed to fetch resource." }, { status: 500 });
    }
}

async function handleUpdate(
    req: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const { slug } = await params;
        await connectDB();
        const existing = await findByIdOrSlug(slug);
        if (!existing) {
            return NextResponse.json({ error: "Resource not found." }, { status: 404 });
        }

        const raw = await req.json();
        const nextAccess = raw.access ?? existing.access;
        const prepared = {
            title: raw.title ?? existing.title,
            slug: raw.slug ? slugify(String(raw.slug)) : existing.slug,
            summary: raw.summary ?? existing.summary,
            type: raw.type ?? existing.type,
            category: raw.category ?? existing.category,
            folderPath: raw.folderPath ?? existing.folderPath ?? "",
            access: nextAccess,
            priceINR: nextAccess === "free" ? 0 : Number(raw.priceINR ?? existing.priceINR ?? 0),
            allowDownload: raw.allowDownload ?? existing.allowDownload,
            tags: raw.tags ?? existing.tags,
            contentMarkdown: raw.contentMarkdown ?? existing.contentMarkdown,
            media: raw.media ?? existing.media,
            previewUrl: raw.previewUrl ?? existing.previewUrl,
            previewPublicId: raw.previewPublicId ?? existing.previewPublicId,
            previewExcerpt: raw.previewExcerpt ?? existing.previewExcerpt ?? "",
            purchaseCount: raw.purchaseCount ?? existing.purchaseCount ?? 0,
            pinned: raw.pinned ?? existing.pinned ?? false,
            published: raw.published ?? existing.published,
            order: raw.order ?? existing.order,
        };

        const parsed = resourcePayloadSchema.safeParse(prepared);
        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        const data = parsed.data;
        const oldMedia = existing.media;
        const oldPreviewId =
            existing.previewPublicId || extractCloudinaryPublicId(existing.previewUrl);
        const newPreviewId =
            data.previewPublicId || extractCloudinaryPublicId(data.previewUrl) || "";

        const mediaChanged =
            Boolean(oldMedia?.publicId) && oldMedia.publicId !== data.media.publicId;
        const previewChanged = Boolean(oldPreviewId) && oldPreviewId !== newPreviewId;

        existing.title = data.title;
        existing.slug = data.slug;
        existing.summary = data.summary;
        existing.type = data.type;
        existing.category = data.category;
        existing.folderPath = data.folderPath;
        existing.access = data.access;
        existing.priceINR = data.priceINR;
        existing.allowDownload = data.allowDownload;
        existing.tags = data.tags;
        existing.contentMarkdown = data.contentMarkdown;
        existing.media = data.media;
        existing.previewUrl = data.previewUrl;
        existing.previewPublicId = newPreviewId;
        existing.previewExcerpt = data.previewExcerpt;
        existing.purchaseCount = data.purchaseCount;
        existing.pinned = data.pinned;
        existing.published = data.published;
        existing.order = data.order;
        await existing.save();

        // Zero-leak cleanup for replaced main media or preview image
        if (mediaChanged && oldMedia?.publicId) {
            await destroyCloudinaryMedia({
                publicId: oldMedia.publicId,
                resourceType: oldMedia.resourceType,
                deliveryType: oldMedia.deliveryType,
            });
        }
        if (previewChanged && oldPreviewId) {
            await destroyCloudinaryMedia({
                publicId: oldPreviewId,
                resourceType: "image",
                deliveryType: "upload",
            });
        }

        return NextResponse.json(
            serializeResource(existing.toObject() as unknown as Record<string, unknown>, {
                redactPaid: false,
            })
        );
    } catch (error: unknown) {
        console.error("[api/resources/[slug]] UPDATE error:", error);
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            (error as { code?: number }).code === 11000
        ) {
            return NextResponse.json(
                { error: "Another resource already uses this slug." },
                { status: 409 }
            );
        }
        return NextResponse.json({ error: "Failed to update resource." }, { status: 500 });
    }
}

export const PUT = handleUpdate;
export const PATCH = handleUpdate;

export async function DELETE(
    _req: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const { slug } = await params;
        await connectDB();
        const existing = await findByIdOrSlug(slug);
        if (!existing) {
            return NextResponse.json({ error: "Resource not found." }, { status: 404 });
        }

        // Destroy main media asset with exact resourceType + deliveryType ('authenticated' or 'upload')
        if (existing.media?.publicId || existing.media?.url) {
            await destroyCloudinaryMedia({
                publicId: existing.media.publicId,
                resourceType: existing.media.resourceType,
                deliveryType: existing.media.deliveryType,
                fallbackUrl: existing.media.url,
            });
        }
        // Destroy public preview thumbnail
        if (existing.previewPublicId || existing.previewUrl) {
            await destroyCloudinaryMedia({
                publicId: existing.previewPublicId,
                resourceType: "image",
                deliveryType: "upload",
                fallbackUrl: existing.previewUrl,
            });
        }

        await Purchase.deleteMany({ resourceId: existing._id });
        await ResourceItem.findByIdAndDelete(existing._id);

        return NextResponse.json({ message: "Resource and associated Cloudinary assets deleted." });
    } catch (error) {
        console.error("[api/resources/[slug]] DELETE error:", error);
        return NextResponse.json({ error: "Failed to delete resource." }, { status: 500 });
    }
}
