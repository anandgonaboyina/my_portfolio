import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { skillPayloadSchema } from "@/lib/validation";
import { serializeSkill } from "@/lib/data";
import { destroyCloudinaryMedia, extractCloudinaryPublicId } from "@/lib/cloudinary";
import Skill from "@/models/Skill";

async function handleUpdate(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid skill ID." }, { status: 400 });
        }

        await connectDB();
        const existing = await Skill.findById(id);
        if (!existing) {
            return NextResponse.json({ error: "Skill not found." }, { status: 404 });
        }

        const raw = await req.json();
        const parsed = skillPayloadSchema.safeParse({
            name: raw.name ?? existing.name,
            category: raw.category ?? existing.category,
            iconKey: raw.iconKey ?? existing.iconKey,
            logoUrl: raw.logoUrl ?? existing.logoUrl,
            proficiency: raw.proficiency ?? existing.proficiency,
            order: raw.order ?? existing.order,
        });

        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        const oldPublicId = extractCloudinaryPublicId(existing.logoUrl);
        const newPublicId = extractCloudinaryPublicId(parsed.data.logoUrl);

        existing.name = parsed.data.name;
        existing.category = parsed.data.category;
        existing.iconKey = parsed.data.iconKey;
        existing.logoUrl = parsed.data.logoUrl;
        existing.proficiency = parsed.data.proficiency;
        existing.order = parsed.data.order;
        await existing.save();

        if (oldPublicId && oldPublicId !== newPublicId) {
            await destroyCloudinaryMedia({ publicId: oldPublicId, resourceType: "image" });
        }

        revalidatePath("/");

        return NextResponse.json(
            serializeSkill(existing.toObject() as unknown as Record<string, unknown>)
        );
    } catch (error: unknown) {
        console.error("[api/skills/[id]] UPDATE error:", error);
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            (error as { code?: number }).code === 11000
        ) {
            return NextResponse.json(
                { error: "Another skill already uses this name." },
                { status: 409 }
            );
        }
        return NextResponse.json({ error: "Failed to update skill." }, { status: 500 });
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
            return NextResponse.json({ error: "Invalid skill ID." }, { status: 400 });
        }

        await connectDB();
        const existing = await Skill.findById(id);
        if (!existing) {
            return NextResponse.json({ error: "Skill not found." }, { status: 404 });
        }

        // Destroy uploaded Cloudinary icon if this skill used one
        const oldPublicId = extractCloudinaryPublicId(existing.logoUrl);
        if (oldPublicId) {
            await destroyCloudinaryMedia({ publicId: oldPublicId, resourceType: "image" });
        }

        await Skill.findByIdAndDelete(id);
        revalidatePath("/");
        return NextResponse.json({ message: "Skill deleted." });
    } catch (error) {
        console.error("[api/skills/[id]] DELETE error:", error);
        return NextResponse.json({ error: "Failed to delete skill." }, { status: 500 });
    }
}
