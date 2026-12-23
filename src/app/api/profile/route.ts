import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { siteProfilePayloadSchema } from "@/lib/validation";
import { getSiteProfile, serializeSiteProfile } from "@/lib/data";
import { destroyCloudinaryMedia, extractCloudinaryPublicId } from "@/lib/cloudinary";
import { RESOURCES_VISIBILITY_OPTIONS } from "@/lib/types";
import { SEED_SITE_PROFILE } from "@/lib/seed-data";
import SiteProfile from "@/models/SiteProfile";

export const dynamic = "force-dynamic";

export async function GET() {
    const profile = await getSiteProfile();
    return NextResponse.json(profile, {
        headers: { "Cache-Control": "no-store, max-age=0" },
    });
}

export async function PUT(req: Request) {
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
        const oldBannerPublicId =
            existing?.heroBannerPublicId || extractCloudinaryPublicId(existing?.heroBannerUrl);
        const newBannerPublicId =
            parsed.data.heroBannerPublicId ||
            extractCloudinaryPublicId(parsed.data.heroBannerUrl) ||
            "";

        const updated = await SiteProfile.findOneAndUpdate(
            { key: "primary" },
            {
                $set: {
                    key: "primary",
                    ...parsed.data,
                    galleryIntro: parsed.data.sections.gallerySubtitle || parsed.data.galleryIntro,
                    avatarPublicId: newAvatarPublicId,
                    heroBannerPublicId: newBannerPublicId,
                },
            },
            { upsert: true, returnDocument: "after", strict: false }
        ).lean();

        if (oldAvatarPublicId && oldAvatarPublicId !== newAvatarPublicId) {
            await destroyCloudinaryMedia({ publicId: oldAvatarPublicId, resourceType: "image" });
        }
        if (oldBannerPublicId && oldBannerPublicId !== newBannerPublicId) {
            await destroyCloudinaryMedia({ publicId: oldBannerPublicId, resourceType: "image" });
        }

        revalidateTag("site-profile", { expire: 0 });
        revalidatePath("/", "layout");
        revalidatePath("/projects");
        revalidatePath("/resources");

        return NextResponse.json(
            serializeSiteProfile(updated as unknown as Record<string, unknown>),
            { headers: { "Cache-Control": "no-store, max-age=0" } }
        );
    } catch (error) {
        console.error("[api/profile] PUT error:", error);
        return NextResponse.json({ error: "Failed to update site profile." }, { status: 500 });
    }
}

const patchVisibilitySchema = z.object({
    resourcesVisibility: z.enum(RESOURCES_VISIBILITY_OPTIONS),
});

export async function PATCH(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const parsed = patchVisibilitySchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: "Invalid resourcesVisibility value." },
                { status: 400 }
            );
        }

        await connectDB();
        const existing = await SiteProfile.collection.findOne({ key: "primary" });
        if (!existing) {
            await SiteProfile.create({
                ...SEED_SITE_PROFILE,
                resourcesVisibility: parsed.data.resourcesVisibility,
            });
        } else {
            await SiteProfile.collection.updateOne(
                { key: "primary" },
                {
                    $set: {
                        resourcesVisibility: parsed.data.resourcesVisibility,
                        updatedAt: new Date(),
                    },
                }
            );
        }

        const fresh = await SiteProfile.collection.findOne({ key: "primary" });
        revalidateTag("site-profile", { expire: 0 });
        revalidatePath("/", "layout");
        revalidatePath("/resources");

        return NextResponse.json(
            serializeSiteProfile(fresh as unknown as Record<string, unknown>),
            { headers: { "Cache-Control": "no-store, max-age=0" } }
        );
    } catch (error) {
        console.error("[api/profile] PATCH error:", error);
        return NextResponse.json({ error: "Failed to update visibility." }, { status: 500 });
    }
}
