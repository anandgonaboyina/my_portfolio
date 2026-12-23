import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { reorderSchema } from "@/lib/validation";
import GalleryItem from "@/models/GalleryItem";

export async function PATCH(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const body = await req.json();
        const parsed = reorderSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: "Invalid reorder payload." }, { status: 400 });
        }

        await connectDB();
        const ops = parsed.data.items
            .filter((item) => mongoose.Types.ObjectId.isValid(item.id))
            .map((item) => ({
                updateOne: {
                    filter: { _id: item.id },
                    update: { $set: { order: item.order } },
                },
            }));

        if (ops.length > 0) {
            await GalleryItem.bulkWrite(ops);
        }

        revalidatePath("/");
        revalidatePath("/gallery");

        return NextResponse.json({ message: "Gallery items reordered." });
    } catch (error) {
        console.error("[api/gallery/reorder] PATCH error:", error);
        return NextResponse.json({ error: "Failed to reorder gallery items." }, { status: 500 });
    }
}
