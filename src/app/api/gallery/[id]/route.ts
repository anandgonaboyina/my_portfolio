import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { galleryPayloadSchema } from "@/lib/validation";
import { serializeGalleryItem } from "@/lib/data";
import { destroyCloudinaryMedia, extractCloudinaryPublicId } from "@/lib/cloudinary";
import GalleryItem from "@/models/GalleryItem";

async function handleUpdate(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid gallery item ID." }, { status: 400 });
        }

        await connectDB();
        const existing = await GalleryItem.findById(id);
        if (!existing) {
            return NextResponse.json({ error: "Gallery item not found." }, { status: 404 });
        }

        const raw = await req.json();
        const parsed = galleryPayloadSchema.safeParse({
            title: raw.title ?? existing.title,
            caption: raw.caption ?? existing.caption,
            category: raw.category ?? existing.category,
            media: raw.media ?? existing.media,
            pinned: raw.pinned ?? existing.pinned ?? false,
            order: raw.order ?? existing.order,
        });

        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        const data = parsed.data;
        const oldPublicId =
            existing.media?.publicId || extractCloudinaryPublicId(existing.media?.url);
        const oldResourceType = existing.media?.resourceType || "image";
        const newPublicId =
            data.media.publicId || extractCloudinaryPublicId(data.media.url) || "";

        existing.title = data.title;
        existing.caption = data.caption;
        existing.category = data.category;
        existing.pinned = data.pinned;
        existing.order = data.order;
        existing.media = {
            ...data.media,
            publicId: newPublicId,
        };
        await existing.save();

        // Zero-leak cleanup: destroy replaced media asset in Cloudinary
        if (oldPublicId && oldPublicId !== newPublicId) {
            await destroyCloudinaryMedia({
                publicId: oldPublicId,
                resourceType: oldResourceType,
            });
        }

        revalidatePath("/");
        revalidatePath("/gallery");

        return NextResponse.json(
            serializeGalleryItem(existing.toObject() as unknown as Record<string, unknown>)
        );
    } catch (error) {
        console.error("[api/gallery/[id]] UPDATE error:", error);
        return NextResponse.json({ error: "Failed to update gallery item." }, { status: 500 });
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
            return NextResponse.json({ error: "Invalid gallery item ID." }, { status: 400 });
        }

        await connectDB();
        const existing = await GalleryItem.findById(id);
        if (!existing) {
            return NextResponse.json({ error: "Gallery item not found." }, { status: 404 });
        }

        // Destroy associated Cloudinary image or video before deleting DB record
        if (existing.media?.publicId || existing.media?.url) {
            await destroyCloudinaryMedia({
                publicId: existing.media.publicId,
                resourceType: existing.media.resourceType || "image",
                fallbackUrl: existing.media.url,
            });
        }

        await GalleryItem.findByIdAndDelete(id);
        revalidatePath("/");
        revalidatePath("/gallery");
        return NextResponse.json({ message: "Gallery item and media deleted." });
    } catch (error) {
        console.error("[api/gallery/[id]] DELETE error:", error);
        return NextResponse.json({ error: "Failed to delete gallery item." }, { status: 500 });
    }
}
