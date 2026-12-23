import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { galleryPayloadSchema } from "@/lib/validation";
import { serializeGalleryItem } from "@/lib/data";
import { extractCloudinaryPublicId } from "@/lib/cloudinary";
import { GALLERY_CATEGORIES, type GalleryCategory } from "@/lib/types";
import GalleryItem from "@/models/GalleryItem";

export async function GET(req: Request) {
    try {
        await connectDB();
        const { searchParams } = new URL(req.url);
        const categoryParam = searchParams.get("category");
        const isValidCategory = (val: string): val is GalleryCategory =>
            (GALLERY_CATEGORIES as readonly string[]).includes(val);
        const filter =
            categoryParam && categoryParam !== "All" && isValidCategory(categoryParam)
                ? { category: categoryParam }
                : {};
        const docs = await GalleryItem.find(filter).sort({ order: 1, createdAt: -1 }).lean();
        return NextResponse.json(
            docs.map((doc) => serializeGalleryItem(doc as unknown as Record<string, unknown>))
        );
    } catch (error) {
        console.error("[api/gallery] GET error:", error);
        return NextResponse.json({ error: "Failed to fetch gallery items." }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const parsed = galleryPayloadSchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        await connectDB();
        const data = parsed.data;
        const created = await GalleryItem.create({
            ...data,
            media: {
                ...data.media,
                publicId: data.media.publicId || extractCloudinaryPublicId(data.media.url) || "",
            },
        });

        revalidatePath("/");
        revalidatePath("/gallery");

        return NextResponse.json(
            serializeGalleryItem(created.toObject() as unknown as Record<string, unknown>),
            { status: 201 }
        );
    } catch (error) {
        console.error("[api/gallery] POST error:", error);
        return NextResponse.json({ error: "Failed to create gallery item." }, { status: 500 });
    }
}
