import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { serializeToolkitCategory } from "@/lib/data";
import { toolkitCategorySchema } from "@/lib/validation";
import ToolkitCategory from "@/models/ToolkitCategory";
import ToolboxItem from "@/models/ToolboxItem";

async function handleUpdate(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid category ID." }, { status: 400 });
        }

        await connectDB();
        const existing = await ToolkitCategory.findById(id);
        if (!existing) {
            return NextResponse.json({ error: "Category not found." }, { status: 404 });
        }

        const raw = await req.json();
        const parsed = toolkitCategorySchema.safeParse({
            name: raw.name ?? existing.name,
            order: raw.order ?? existing.order,
        });
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || "Invalid payload." },
                { status: 400 }
            );
        }

        const oldName = existing.name;
        const newName = parsed.data.name;
        existing.name = newName;
        existing.order = parsed.data.order ?? existing.order;
        await existing.save();

        // Keep existing items linked if category was renamed
        if (oldName !== newName) {
            await ToolboxItem.updateMany(
                { category: oldName },
                { $set: { category: newName } }
            );
        }

        return NextResponse.json(
            serializeToolkitCategory(existing.toObject() as unknown as Record<string, unknown>)
        );
    } catch (error) {
        console.error("[api/toolkit-categories/[id]] UPDATE error:", error);
        return NextResponse.json({ error: "Failed to update category." }, { status: 500 });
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
            return NextResponse.json({ error: "Invalid category ID." }, { status: 400 });
        }

        await connectDB();
        const deleted = await ToolkitCategory.findByIdAndDelete(id);
        if (!deleted) {
            return NextResponse.json({ error: "Category not found." }, { status: 404 });
        }
        return NextResponse.json({ message: "Category deleted." });
    } catch (error) {
        console.error("[api/toolkit-categories/[id]] DELETE error:", error);
        return NextResponse.json({ error: "Failed to delete category." }, { status: 500 });
    }
}
