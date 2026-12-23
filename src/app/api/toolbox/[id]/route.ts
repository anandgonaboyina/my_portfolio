import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { serializeToolboxItem } from "@/lib/data";
import { slugify, toolboxPayloadSchema } from "@/lib/validation";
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
            return NextResponse.json({ error: "Invalid toolbox item ID." }, { status: 400 });
        }

        await connectDB();
        const existing = await ToolboxItem.findById(id);
        if (!existing) {
            return NextResponse.json({ error: "Toolbox item not found." }, { status: 404 });
        }

        const raw = await req.json();
        const merged = {
            title: raw.title ?? existing.title,
            slug: raw.slug ? slugify(String(raw.slug)) : existing.slug,
            category: raw.category ?? existing.category,
            origin: raw.origin ?? existing.origin,
            summary: raw.summary ?? existing.summary,
            codeSnippet: raw.codeSnippet ?? existing.codeSnippet,
            repoUrl: raw.repoUrl ?? existing.repoUrl,
            downloadUrl: raw.downloadUrl ?? existing.downloadUrl,
            externalUrl: raw.externalUrl ?? existing.externalUrl,
            tags: raw.tags ?? existing.tags,
            pinned: raw.pinned ?? existing.pinned,
            order: raw.order ?? existing.order,
        };

        const parsed = toolboxPayloadSchema.safeParse(merged);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || "Invalid payload." },
                { status: 400 }
            );
        }

        Object.assign(existing, { ...parsed.data, slug: parsed.data.slug || existing.slug });
        await existing.save();

        return NextResponse.json(
            serializeToolboxItem(existing.toObject() as unknown as Record<string, unknown>)
        );
    } catch (error) {
        console.error("[api/toolbox/[id]] UPDATE error:", error);
        return NextResponse.json({ error: "Failed to update toolbox item." }, { status: 500 });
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
            return NextResponse.json({ error: "Invalid toolbox item ID." }, { status: 400 });
        }

        await connectDB();
        const deleted = await ToolboxItem.findByIdAndDelete(id);
        if (!deleted) {
            return NextResponse.json({ error: "Toolbox item not found." }, { status: 404 });
        }
        return NextResponse.json({ message: "Toolbox item deleted." });
    } catch (error) {
        console.error("[api/toolbox/[id]] DELETE error:", error);
        return NextResponse.json({ error: "Failed to delete toolbox item." }, { status: 500 });
    }
}
