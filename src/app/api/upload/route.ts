import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import {
    destroyCloudinaryMedia,
    resolveUploadFolder,
    uploadCloudinaryMedia,
    validateUploadFile,
} from "@/lib/cloudinary";
import { z } from "zod";

const targetSchema = z
    .enum([
        "project",
        "gallery",
        "video",
        "profile",
        "skill",
        "resource_public",
        "resource_protected",
        "resource_preview",
    ])
    .default("project");

const deleteSchema = z.object({
    publicId: z.string().trim().min(1, "publicId is required"),
    resourceType: z.enum(["image", "video", "raw"]).default("image"),
    deliveryType: z.enum(["upload", "authenticated"]).default("upload"),
});

export async function POST(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const formData = await req.formData();
        const targetRaw = String(formData.get("target") || "project");
        const parsedTarget = targetSchema.safeParse(targetRaw);
        const target = parsedTarget.success ? parsedTarget.data : "project";
        const slug = String(formData.get("slug") || "").trim();

        const isResourceTarget =
            target === "resource_public" || target === "resource_protected";
        const deliveryType =
            target === "resource_protected" ? "authenticated" : "upload";

        const collectedFiles: File[] = [];
        const single = formData.get("file");
        if (single instanceof File && single.size > 0) {
            collectedFiles.push(single);
        }
        for (const entry of formData.getAll("files")) {
            if (entry instanceof File && entry.size > 0) {
                collectedFiles.push(entry);
            }
        }

        if (collectedFiles.length === 0) {
            return NextResponse.json({ error: "No file(s) provided." }, { status: 400 });
        }

        const uploaded = [];
        for (const file of collectedFiles) {
            const validation = validateUploadFile(file, isResourceTarget);
            if (!validation.ok || !validation.resourceType) {
                if (uploaded.length > 0) {
                    await Promise.allSettled(
                        uploaded.map((item) =>
                            destroyCloudinaryMedia({
                                publicId: item.publicId,
                                resourceType: item.resourceType,
                                deliveryType: item.deliveryType,
                            })
                        )
                    );
                }
                return NextResponse.json(
                    { error: validation.error || "Invalid upload file." },
                    { status: 400 }
                );
            }

            const buffer = Buffer.from(await file.arrayBuffer());
            const folder = resolveUploadFolder(target, validation.resourceType, slug);
            const result = await uploadCloudinaryMedia({
                buffer,
                folder,
                resourceType: validation.resourceType,
                deliveryType,
                fileName: file.name,
            });
            uploaded.push(result);
        }

        const first = uploaded[0];
        return NextResponse.json(
            {
                ...first,
                secure_url: first.url,
                public_id: first.publicId,
                files: uploaded,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("[api/upload] POST error:", error);
        const message =
            error instanceof Error ? error.message : "Cloudinary upload failed.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function DELETE(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const body = await req.json();
        const parsed = deleteSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || "Invalid payload." },
                { status: 400 }
            );
        }

        const res = await destroyCloudinaryMedia({
            publicId: parsed.data.publicId,
            resourceType: parsed.data.resourceType,
            deliveryType: parsed.data.deliveryType,
        });

        return NextResponse.json(
            { ok: res.ok, publicId: res.publicId },
            { status: res.ok ? 200 : 502 }
        );
    } catch (error) {
        console.error("[api/upload] DELETE error:", error);
        return NextResponse.json({ error: "Failed to delete media asset." }, { status: 500 });
    }
}
