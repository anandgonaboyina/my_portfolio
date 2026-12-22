import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { siteProfilePayloadSchema } from "@/lib/validation";
import { getSiteProfile, serializeSiteProfile } from "@/lib/data";
import { destroyCloudinaryMedia, extractCloudinaryPublicId } from "@/lib/cloudinary";
import SiteProfile from "@/models/SiteProfile";

export async function GET() {
    const profile = await getSiteProfile();
    return NextResponse.json(profile);
}

async function handleUpdate(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const parsed = siteProfilePayloadSchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        await connectDB();
        const existing = await SiteProfile.findOne({ key: "primary" });
        const oldAvatarPublicId =
            existing?.avatarPublicId || extractCloudinaryPublicId(existing?.avatarUrl);
        const newAvatarPublicId =
            parsed.data.avatarPublicId ||
            extractCloudinaryPublicId(parsed.data.avatarUrl) ||
            "";

        const updated = await SiteProfile.findOneAndUpdate(
            { key: "primary" },
            {
                $set: {
                    key: "primary",
                    ...parsed.data,
                    avatarPublicId: newAvatarPublicId,
                },
            },
            { upsert: true, returnDocument: "after" }
        ).lean();

        if (oldAvatarPublicId && oldAvatarPublicId !== newAvatarPublicId) {
            await destroyCloudinaryMedia({ publicId: oldAvatarPublicId, resourceType: "image" });
        }

        return NextResponse.json(
            serializeSiteProfile(updated as unknown as Record<string, unknown>)
        );
    } catch (error) {
        console.error("[api/profile] UPDATE error:", error);
        return NextResponse.json({ error: "Failed to update site profile." }, { status: 500 });
    }
}

export const PUT = handleUpdate;
export const PATCH = handleUpdate;
