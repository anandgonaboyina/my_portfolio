import { v2 as cloudinary } from "cloudinary";
import type {
    CloudinaryDeliveryType,
    CloudinaryResourceType,
    MediaResourceType,
} from "@/lib/types";
export {
    optimizeCloudinaryUrl,
    HERO_BANNER_TRANSFORM,
    HERO_AVATAR_TRANSFORM,
    NAV_AVATAR_TRANSFORM,
    RESOURCE_PREVIEW_TRANSFORM,
} from "@/lib/cloudinary-url";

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

export const ALLOWED_PDF_TYPES = new Set(["application/pdf"]);

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB
export const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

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
    return (
        input
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9-_]+/g, "-")
            .replace(/-+/g, "-")
            .replace(/^-|-$/g, "") || "general"
    );
}

export type UploadTarget =
    | "project"
    | "gallery"
    | "video"
    | "profile"
    | "skill"
    | "resource_public"
    | "resource_protected"
    | "resource_preview";

export function resolveUploadFolder(
    target: UploadTarget,
    resourceType: CloudinaryResourceType,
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
        case "resource_protected":
            return "portfolio/resources/protected";
        case "resource_public":
        case "resource_preview":
            return "portfolio/resources/public";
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
        const uploadIdx = parts.indexOf("upload") !== -1 ? parts.indexOf("upload") : parts.indexOf("authenticated");
        if (uploadIdx === -1) return null;
        const pathParts = parts.slice(uploadIdx + 1);
        while (pathParts.length > 0 && pathParts[0].startsWith("s--")) {
            pathParts.shift();
        }
        while (
            pathParts.length > 0 &&
            !/^v\d+$/.test(pathParts[0]) &&
            pathParts[0].includes(",")
        ) {
            pathParts.shift();
        }
        if (pathParts[0] && /^v\d+$/.test(pathParts[0])) {
            pathParts.shift();
        }
        const joined = pathParts.join("/");
        // Keep extension for raw assets when unknown; strip only standard image/video extensions
        if (parts.includes("raw")) {
            return joined;
        }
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

export function validateUploadFile(
    file: File,
    allowPdf = false
): {
    ok: boolean;
    resourceType?: CloudinaryResourceType;
    error?: string;
} {
    const mime = (file.type || "").toLowerCase();
    const nameLower = (file.name || "").toLowerCase();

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

    if (allowPdf && (ALLOWED_PDF_TYPES.has(mime) || nameLower.endsWith(".pdf"))) {
        if (file.size > MAX_PDF_BYTES) {
            return {
                ok: false,
                error: `PDF "${file.name}" exceeds the ${MAX_PDF_BYTES / (1024 * 1024)} MB limit.`,
            };
        }
        return { ok: true, resourceType: "raw" };
    }

    return {
        ok: false,
        error: `Unsupported file type "${mime || "unknown"}" for "${file.name}". Allowed: JPG, PNG, WebP, GIF, AVIF, MP4, WebM, MOV${allowPdf ? ", PDF" : ""}.`,
    };
}

export interface UploadedMediaResult {
    url: string;
    publicId: string;
    resourceType: CloudinaryResourceType;
    deliveryType: CloudinaryDeliveryType;
    width: number;
    height: number;
    aspectRatio: string;
    bytes: number;
    format: string;
}

export async function uploadCloudinaryMedia(params: {
    buffer: Buffer;
    folder: string;
    resourceType: CloudinaryResourceType;
    deliveryType?: CloudinaryDeliveryType;
    fileName?: string;
}): Promise<UploadedMediaResult> {
    if (!ensureCloudinaryConfigured()) {
        throw new Error(
            "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env."
        );
    }

    const deliveryType: CloudinaryDeliveryType = params.deliveryType || "upload";
    const uploadOptions: Record<string, unknown> = {
        folder: params.folder,
        resource_type: params.resourceType === "raw" ? "raw" : params.resourceType === "video" ? "video" : "auto",
        type: deliveryType,
    };

    if (params.resourceType === "raw" && params.fileName) {
        const base = params.fileName
            .replace(/\.[^.]+$/, "")
            .replace(/[^a-zA-Z0-9-_]+/g, "-")
            .slice(0, 60);
        const ext = params.fileName.toLowerCase().endsWith(".pdf") ? "pdf" : "";
        uploadOptions.public_id = `${base || "file"}-${Date.now()}${ext ? `.${ext}` : ""}`;
    }

    if (params.resourceType === "image" && deliveryType === "upload") {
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

    const detectedType: CloudinaryResourceType =
        result.resource_type === "video"
            ? "video"
            : result.resource_type === "raw"
            ? "raw"
            : "image";
    const width = result.width || 0;
    const height = result.height || 0;

    return {
        url: result.secure_url,
        publicId: result.public_id,
        resourceType: detectedType,
        deliveryType,
        width,
        height,
        aspectRatio: formatAspectRatio(width, height),
        bytes: result.bytes || 0,
        format: result.format || "",
    };
}

export function generateSignedMediaUrl(params: {
    publicId: string;
    resourceType: CloudinaryResourceType;
    deliveryType: CloudinaryDeliveryType;
    expiresInSeconds?: number;
    attachment?: boolean;
}): { url: string; expiresAt: string } {
    if (!ensureCloudinaryConfigured()) {
        throw new Error("Cloudinary is not configured on the server.");
    }

    const expiresInSeconds = params.expiresInSeconds ?? 600; // 10 minutes
    const expiresAtUnix = Math.floor(Date.now() / 1000) + expiresInSeconds;

    if (params.attachment && params.resourceType === "raw") {
        // private_download_url provides an expiring download URL for raw/PDF files
        const dotIdx = params.publicId.lastIndexOf(".");
        const ext = dotIdx > 0 ? params.publicId.slice(dotIdx + 1) : "pdf";
        const url = cloudinary.utils.private_download_url(params.publicId, ext, {
            resource_type: "raw",
            type: params.deliveryType,
            expires_at: expiresAtUnix,
            attachment: true,
        });
        return { url, expiresAt: new Date(expiresAtUnix * 1000).toISOString() };
    }

    const url = cloudinary.url(params.publicId, {
        resource_type: params.resourceType,
        type: params.deliveryType,
        sign_url: true,
        secure: true,
        ...(params.attachment ? { flags: "attachment" } : {}),
    });

    return { url, expiresAt: new Date(expiresAtUnix * 1000).toISOString() };
}

export async function destroyCloudinaryMedia(params: {
    publicId?: string | null;
    resourceType?: CloudinaryResourceType | MediaResourceType;
    deliveryType?: CloudinaryDeliveryType;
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

    const guessedType: CloudinaryResourceType =
        params.resourceType ||
        (params.fallbackUrl?.includes("/video/")
            ? "video"
            : params.fallbackUrl?.includes("/raw/")
            ? "raw"
            : "image");

    const guessedDelivery: CloudinaryDeliveryType =
        params.deliveryType ||
        (params.fallbackUrl?.includes("/authenticated/") ? "authenticated" : "upload");

    try {
        const res = await cloudinary.uploader.destroy(resolvedId, {
            resource_type: guessedType,
            type: guessedDelivery,
            invalidate: true,
        });
        if (res?.result === "ok" || res?.result === "not found") {
            return { ok: true, publicId: resolvedId };
        }
        console.warn(`[cloudinary] Unexpected destroy result for ${resolvedId}:`, res);
        return { ok: false, publicId: resolvedId };
    } catch (err) {
        console.warn(
            `[cloudinary] Failed to destroy ${resolvedId} (${guessedType}/${guessedDelivery}):`,
            err
        );
        return { ok: false, publicId: resolvedId };
    }
}

export async function destroyManyCloudinaryMedia(
    items: Array<{
        publicId?: string | null;
        resourceType?: CloudinaryResourceType | MediaResourceType;
        deliveryType?: CloudinaryDeliveryType;
        url?: string | null;
    }>
): Promise<void> {
    if (items.length === 0) return;
    await Promise.allSettled(
        items.map((item) =>
            destroyCloudinaryMedia({
                publicId: item.publicId,
                resourceType: item.resourceType,
                deliveryType: item.deliveryType,
                fallbackUrl: item.url,
            })
        )
    );
}

export function createSignedDirectUploadParams(params: {
    folder: string;
    resourceType: CloudinaryResourceType;
    deliveryType: CloudinaryDeliveryType;
    publicId?: string;
}): {
    cloudName: string;
    apiKey: string;
    timestamp: number;
    signature: string;
    folder: string;
    type: CloudinaryDeliveryType;
    resourceType: CloudinaryResourceType;
    publicId?: string;
} {
    if (!ensureCloudinaryConfigured()) {
        throw new Error(
            "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env."
        );
    }

    const cfg = cloudinary.config();
    const cloudName = String(cfg.cloud_name || "");
    const apiKey = String(cfg.api_key || "");
    const apiSecret = String(cfg.api_secret || "");
    if (!cloudName || !apiKey || !apiSecret) {
        throw new Error("Cloudinary credentials are incomplete.");
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign: Record<string, string | number> = {
        folder: params.folder,
        timestamp,
        type: params.deliveryType,
    };
    if (params.publicId) {
        paramsToSign.public_id = params.publicId;
    }

    const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

    return {
        cloudName,
        apiKey,
        timestamp,
        signature,
        folder: params.folder,
        type: params.deliveryType,
        resourceType: params.resourceType,
        ...(params.publicId ? { publicId: params.publicId } : {}),
    };
}

export async function deleteEmptyCloudinaryFolder(folderPath: string): Promise<void> {
    if (!ensureCloudinaryConfigured() || !folderPath) return;
    try {
        await cloudinary.api.delete_folder(folderPath);
    } catch {
        // Folder may not exist or may still contain assets; safely ignore.
    }
}
