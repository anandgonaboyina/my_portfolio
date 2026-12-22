import { v2 as cloudinary } from "cloudinary";
import type { MediaResourceType } from "@/lib/types";

let configured = false;

export const ALLOWED_IMAGE_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
]);

export const ALLOWED_VIDEO_TYPES = new Set([
    "video/mp4",
    "video/webm",
    "video/quicktime",
]);

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB

function stripQuotes(value?: string): string {
    return (value || "").trim().replace(/^["']|["']$/g, "");
}

export function ensureCloudinaryConfigured(): boolean {
    const cloudName =
        stripQuotes(process.env.CLOUDINARY_CLOUD_NAME) ||
        stripQuotes(process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME);
    const apiKey = stripQuotes(process.env.CLOUDINARY_API_KEY);
    const apiSecret = stripQuotes(process.env.CLOUDINARY_API_SECRET);
    const rawUrl = stripQuotes(process.env.CLOUDINARY_URL);

    if (cloudName && apiKey && apiSecret) {
        if (!configured) {
            cloudinary.config({
                cloud_name: cloudName,
                api_key: apiKey,
                api_secret: apiSecret,
                secure: true,
            });
            configured = true;
        }
        return true;
    }

    if (rawUrl) {
        if (!configured) {
            try {
                const parsed = new URL(rawUrl);
                cloudinary.config({
                    cloud_name: parsed.hostname,
                    api_key: decodeURIComponent(parsed.username),
                    api_secret: decodeURIComponent(parsed.password),
                    secure: true,
                });
                configured = true;
            } catch {
                cloudinary.config({ url: rawUrl, secure: true });
                configured = true;
            }
        }
        return true;
    }

    return false;
}

export function sanitizeFolderSegment(input: string): string {
    return input
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "") || "general";
}

export function resolveUploadFolder(
    target: "project" | "gallery" | "video" | "profile" | "skill",
    resourceType: MediaResourceType,
    slug?: string
): string {
    if (resourceType === "video" && target === "video") {
        return "portfolio/videos";
    }
    switch (target) {
        case "project": {
            const safeSlug = sanitizeFolderSegment(slug || "unsorted");
            return resourceType === "video"
                ? `portfolio/projects/${safeSlug}/videos`
                : `portfolio/projects/${safeSlug}`;
        }
        case "gallery":
            return resourceType === "video" ? "portfolio/videos" : "portfolio/gallery";
        case "video":
            return "portfolio/videos";
        case "skill":
            return "portfolio/skills";
        case "profile":
        default:
            return "portfolio/profile";
    }
}

export function extractCloudinaryPublicId(url?: string | null): string | null {
    if (!url || !url.includes("res.cloudinary.com")) return null;
    try {
        const cleanUrl = url.split("?")[0];
        const parts = cleanUrl.split("/");
        const uploadIdx = parts.indexOf("upload");
        if (uploadIdx === -1) return null;
        const pathParts = parts.slice(uploadIdx + 1);
        // Skip transformation segments (e.g. f_auto,q_auto) and version segments (v12345)
        while (pathParts.length > 0 && !/^v\d+$/.test(pathParts[0]) && pathParts[0].includes(",")) {
            pathParts.shift();
        }
        if (pathParts[0] && /^v\d+$/.test(pathParts[0])) {
            pathParts.shift();
        }
        const joined = pathParts.join("/");
        const lastDot = joined.lastIndexOf(".");
        return lastDot > 0 ? joined.slice(0, lastDot) : joined;
    } catch {
        return null;
    }
}

export function formatAspectRatio(width?: number, height?: number): string {
    if (!width || !height || width <= 0 || height <= 0) return "4 / 3";
    return `${width} / ${height}`;
}

export function validateUploadFile(file: File): {
    ok: boolean;
    resourceType?: MediaResourceType;
    error?: string;
} {
    const mime = (file.type || "").toLowerCase();

    if (ALLOWED_IMAGE_TYPES.has(mime)) {
        if (file.size > MAX_IMAGE_BYTES) {
            return {
                ok: false,
                error: `Image "${file.name}" exceeds the ${MAX_IMAGE_BYTES / (1024 * 1024)} MB limit.`,
            };
        }
        return { ok: true, resourceType: "image" };
    }

    if (ALLOWED_VIDEO_TYPES.has(mime)) {
        if (file.size > MAX_VIDEO_BYTES) {
            return {
                ok: false,
                error: `Video "${file.name}" exceeds the ${MAX_VIDEO_BYTES / (1024 * 1024)} MB limit.`,
            };
        }
        return { ok: true, resourceType: "video" };
    }

    return {
        ok: false,
        error: `Unsupported file type "${mime || "unknown"}" for "${file.name}". Allowed: JPG, PNG, WebP, GIF, AVIF, MP4, WebM, MOV.`,
    };
}

export interface UploadedMediaResult {
    url: string;
    publicId: string;
    resourceType: MediaResourceType;
    width: number;
    height: number;
    aspectRatio: string;
    bytes: number;
    format: string;
}

export async function uploadCloudinaryMedia(params: {
    buffer: Buffer;
    folder: string;
    resourceType: MediaResourceType;
}): Promise<UploadedMediaResult> {
    if (!ensureCloudinaryConfigured()) {
        throw new Error(
            "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env."
        );
    }

    const uploadOptions: Record<string, unknown> = {
        folder: params.folder,
        resource_type: params.resourceType === "video" ? "video" : "auto",
    };

    if (params.resourceType === "image") {
        uploadOptions.transformation = [
            { width: 2000, height: 2000, crop: "limit" },
            { quality: "auto:good", fetch_format: "auto" },
        ];
    }

    const result = await new Promise<{
        secure_url: string;
        public_id: string;
        resource_type?: string;
        width?: number;
        height?: number;
        bytes?: number;
        format?: string;
    }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(uploadOptions, (err, res) => {
            if (err || !res) {
                reject(err || new Error("Cloudinary upload failed"));
            } else {
                resolve(res);
            }
        });
        stream.end(params.buffer);
    });

    const detectedType: MediaResourceType =
        result.resource_type === "video" ? "video" : "image";
    const width = result.width || 0;
    const height = result.height || 0;

    return {
        url: result.secure_url,
        publicId: result.public_id,
        resourceType: detectedType,
        width,
        height,
        aspectRatio: formatAspectRatio(width, height),
        bytes: result.bytes || 0,
        format: result.format || "",
    };
}

export async function destroyCloudinaryMedia(params: {
    publicId?: string | null;
    resourceType?: MediaResourceType;
    fallbackUrl?: string | null;
}): Promise<{ ok: boolean; publicId: string | null }> {
    if (!ensureCloudinaryConfigured()) {
        console.warn("[cloudinary] Skipping destroy — credentials not configured.");
        return { ok: false, publicId: null };
    }

    const resolvedId = params.publicId || extractCloudinaryPublicId(params.fallbackUrl);
    if (!resolvedId) {
        return { ok: true, publicId: null };
    }

    const guessedType: MediaResourceType =
        params.resourceType ||
        (params.fallbackUrl && params.fallbackUrl.includes("/video/upload/") ? "video" : "image");

    try {
        const res = await cloudinary.uploader.destroy(resolvedId, {
            resource_type: guessedType,
            invalidate: true,
        });
        if (res?.result === "ok" || res?.result === "not found") {
            return { ok: true, publicId: resolvedId };
        }
        console.warn(`[cloudinary] Unexpected destroy result for ${resolvedId}:`, res);
        return { ok: false, publicId: resolvedId };
    } catch (err) {
        console.warn(`[cloudinary] Failed to destroy ${resolvedId} (${guessedType}):`, err);
        return { ok: false, publicId: resolvedId };
    }
}

export async function destroyManyCloudinaryMedia(
    items: Array<{ publicId?: string | null; resourceType?: MediaResourceType; url?: string | null }>
): Promise<void> {
    if (items.length === 0) return;
    await Promise.allSettled(
        items.map((item) =>
            destroyCloudinaryMedia({
                publicId: item.publicId,
                resourceType: item.resourceType,
                fallbackUrl: item.url,
            })
        )
    );
}

export async function deleteEmptyCloudinaryFolder(folderPath: string): Promise<void> {
    if (!ensureCloudinaryConfigured() || !folderPath) return;
    try {
        await cloudinary.api.delete_folder(folderPath);
    } catch {
        // Folder may not exist or may still contain assets; safely ignore.
    }
}
