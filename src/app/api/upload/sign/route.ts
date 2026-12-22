import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import {
    ALLOWED_IMAGE_TYPES,
    ALLOWED_PDF_TYPES,
    ALLOWED_VIDEO_TYPES,
    MAX_IMAGE_BYTES,
    MAX_PDF_BYTES,
    MAX_VIDEO_BYTES,
    createSignedDirectUploadParams,
    resolveUploadFolder,
} from "@/lib/cloudinary";
import type { CloudinaryResourceType } from "@/lib/types";

const signSchema = z.object({
    fileName: z.string().trim().min(1),
    fileType: z.string().trim().default(""),
    fileSize: z.number().nonnegative().default(0),
    target: z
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
        .default("resource_public"),
    slug: z.string().trim().default(""),
});

export async function POST(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const parsed = signSchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: "Invalid upload signature request." },
                { status: 400 }
            );
        }

        const { fileName, fileType, fileSize, target, slug } = parsed.data;
        const mime = fileType.toLowerCase();
        const lowerName = fileName.toLowerCase();
        const isPdf = ALLOWED_PDF_TYPES.has(mime) || lowerName.endsWith(".pdf");
        const isVideo =
            ALLOWED_VIDEO_TYPES.has(mime) ||
            (!mime && /\.(mp4|webm|mov)$/i.test(lowerName));
        const isImage =
            ALLOWED_IMAGE_TYPES.has(mime) ||
            (!mime && /\.(jpe?g|png|webp|gif|avif)$/i.test(lowerName));
        const allowPdf = target === "resource_public" || target === "resource_protected";

        let resourceType: CloudinaryResourceType;
        if (isImage) {
            if (fileSize > MAX_IMAGE_BYTES) {
                return NextResponse.json(
                    { error: `Image exceeds ${MAX_IMAGE_BYTES / (1024 * 1024)} MB limit.` },
                    { status: 400 }
                );
            }
            resourceType = "image";
        } else if (isVideo) {
            if (fileSize > MAX_VIDEO_BYTES) {
                return NextResponse.json(
                    { error: `Video exceeds ${MAX_VIDEO_BYTES / (1024 * 1024)} MB limit.` },
                    { status: 400 }
                );
            }
            resourceType = "video";
        } else if (allowPdf && isPdf) {
            if (fileSize > MAX_PDF_BYTES) {
                return NextResponse.json(
                    { error: `PDF exceeds ${MAX_PDF_BYTES / (1024 * 1024)} MB limit.` },
                    { status: 400 }
                );
            }
            resourceType = "raw";
        } else {
            return NextResponse.json(
                { error: `Unsupported file type: ${mime || fileName}` },
                { status: 400 }
            );
        }

        const deliveryType = target === "resource_protected" ? "authenticated" : "upload";
        const folder = resolveUploadFolder(target, resourceType, slug);

        let publicId: string | undefined;
        if (resourceType === "raw") {
            const base = fileName
                .replace(/\.[^.]+$/, "")
                .replace(/[^a-zA-Z0-9-_]+/g, "-")
                .slice(0, 60);
            const ext = fileName.toLowerCase().endsWith(".pdf") ? ".pdf" : "";
            publicId = `${base || "file"}-${Date.now()}${ext}`;
        }

        const signed = createSignedDirectUploadParams({
            folder,
            resourceType,
            deliveryType,
            publicId,
        });

        return NextResponse.json({
            ...signed,
            uploadUrl: `https://api.cloudinary.com/v1_1/${signed.cloudName}/${signed.resourceType}/upload`,
        });
    } catch (error) {
        console.error("[api/upload/sign] POST error:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Failed to sign upload." },
            { status: 500 }
        );
    }
}
