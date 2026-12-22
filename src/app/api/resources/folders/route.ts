import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { normalizeFolderPath } from "@/lib/validation";
import { destroyManyCloudinaryMedia } from "@/lib/cloudinary";
import ResourceItem from "@/models/ResourceItem";
import Purchase from "@/models/Purchase";

const renameFolderSchema = z.object({
    oldPath: z.string().trim().min(1, "Current folder path is required"),
    newPath: z.string().trim().max(200),
});

const deleteFolderSchema = z.object({
    folderPath: z.string().trim().min(1, "Folder path is required"),
    mode: z.enum(["uncategorize", "delete_all"]).default("uncategorize"),
});

function matchesFolder(itemPath: string, target: string): boolean {
    const norm = normalizeFolderPath(itemPath);
    return norm === target || norm.startsWith(`${target}/`);
}

function getParentFolder(folderPath: string): string {
    const parts = normalizeFolderPath(folderPath).split("/").filter(Boolean);
    if (parts.length <= 1) return "";
    return parts.slice(0, -1).join("/");
}

/**
 * PATCH /api/resources/folders
 * Renames or moves an entire folder tree (and every subfolder/item inside it).
 */
export async function PATCH(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const parsed = renameFolderSchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || "Invalid payload." },
                { status: 400 }
            );
        }

        const oldPath = normalizeFolderPath(parsed.data.oldPath);
        const newPath = normalizeFolderPath(parsed.data.newPath);

        if (!oldPath) {
            return NextResponse.json({ error: "Invalid source folder." }, { status: 400 });
        }
        if (oldPath === newPath) {
            return NextResponse.json({ message: "Folder path unchanged.", updatedCount: 0 });
        }

        await connectDB();
        const allItems = await ResourceItem.find().select("_id folderPath").lean();
        const matched = allItems.filter((item) => matchesFolder(item.folderPath || "", oldPath));

        if (matched.length === 0) {
            return NextResponse.json(
                { error: "No items found in that folder." },
                { status: 404 }
            );
        }

        const ops = matched.map((item) => {
            const currentNorm = normalizeFolderPath(item.folderPath || "");
            const suffix = currentNorm.slice(oldPath.length); // "" or "/Subfolder"
            const updatedPath = newPath
                ? `${newPath}${suffix}`
                : suffix.replace(/^\/+/, "");
            return {
                updateOne: {
                    filter: { _id: item._id },
                    update: { $set: { folderPath: updatedPath } },
                },
            };
        });

        await ResourceItem.bulkWrite(ops);
        revalidatePath("/resources");

        return NextResponse.json({
            message: `Moved ${matched.length} item(s) from "${oldPath}" to "${newPath || "Root"}".`,
            updatedCount: matched.length,
        });
    } catch (error) {
        console.error("[api/resources/folders] PATCH error:", error);
        return NextResponse.json({ error: "Failed to rename/move folder." }, { status: 500 });
    }
}

/**
 * DELETE /api/resources/folders
 * mode: "uncategorize" -> moves items up to parent folder (or root "")
 * mode: "delete_all"   -> deletes items, linked purchases & Cloudinary media
 */
export async function DELETE(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const parsed = deleteFolderSchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || "Invalid payload." },
                { status: 400 }
            );
        }

        const folderPath = normalizeFolderPath(parsed.data.folderPath);
        const { mode } = parsed.data;

        await connectDB();
        const allItems = await ResourceItem.find().lean();
        const matched = allItems.filter((item) => matchesFolder(item.folderPath || "", folderPath));

        if (matched.length === 0) {
            return NextResponse.json(
                { error: "No items found in that folder." },
                { status: 404 }
            );
        }

        if (mode === "uncategorize") {
            const parent = getParentFolder(folderPath);
            const ops = matched.map((item) => ({
                updateOne: {
                    filter: { _id: item._id },
                    update: { $set: { folderPath: parent } },
                },
            }));
            await ResourceItem.bulkWrite(ops);
            revalidatePath("/resources");
            return NextResponse.json({
                message: `Moved ${matched.length} item(s) to "${parent || "Uncategorized"}".`,
                affectedCount: matched.length,
            });
        }

        // mode === "delete_all": destroy all attached Cloudinary assets + purchases + documents
        const assetsToDestroy: Array<{
            publicId?: string | null;
            resourceType?: "image" | "video" | "raw";
            deliveryType?: "upload" | "authenticated";
            url?: string | null;
        }> = [];
        for (const item of matched) {
            if (item.media?.publicId || item.media?.url) {
                assetsToDestroy.push({
                    publicId: item.media.publicId,
                    resourceType: item.media.resourceType,
                    deliveryType: item.media.deliveryType,
                    url: item.media.url,
                });
            }
            if (item.previewPublicId || item.previewUrl) {
                assetsToDestroy.push({
                    publicId: item.previewPublicId,
                    resourceType: "image",
                    deliveryType: "upload",
                    url: item.previewUrl,
                });
            }
        }

        await destroyManyCloudinaryMedia(assetsToDestroy);
        const ids = matched.map((item) => item._id);
        await Purchase.deleteMany({ resourceId: { $in: ids } });
        await ResourceItem.deleteMany({ _id: { $in: ids } });

        revalidatePath("/resources");
        return NextResponse.json({
            message: `Deleted folder "${folderPath}" and ${matched.length} item(s) with Cloudinary cleanup.`,
            affectedCount: matched.length,
        });
    } catch (error) {
        console.error("[api/resources/folders] DELETE error:", error);
        return NextResponse.json({ error: "Failed to delete folder." }, { status: 500 });
    }
}
