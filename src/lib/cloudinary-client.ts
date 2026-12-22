import type { CloudinaryDeliveryType, CloudinaryResourceType } from "@/lib/types";

export type DirectUploadTarget =
    | "project"
    | "gallery"
    | "video"
    | "profile"
    | "skill"
    | "resource_public"
    | "resource_protected"
    | "resource_preview";

export interface DirectUploadResult {
    url: string;
    publicId: string;
    resourceType: CloudinaryResourceType;
    deliveryType: CloudinaryDeliveryType;
    width: number;
    height: number;
    aspectRatio: string;
}

const EXTENSION_MIME_MAP: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".avif": "image/avif",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".pdf": "application/pdf",
};

/**
 * Normalizes a file's MIME type, falling back to its filename extension when browsers leave `file.type` empty.
 */
export function inferFileMimeType(fileName: string, fileType?: string): string {
    const trimmed = (fileType || "").trim().toLowerCase();
    if (trimmed) return trimmed;
    const lower = (fileName || "").toLowerCase();
    const dotIdx = lower.lastIndexOf(".");
    if (dotIdx >= 0) {
        const ext = lower.slice(dotIdx);
        if (EXTENSION_MIME_MAP[ext]) return EXTENSION_MIME_MAP[ext];
    }
    return "";
}

/**
 * Safely parses a Fetch Response body as JSON, throwing a descriptive error when the server
 * returns plain text or HTML (e.g., HTTP 413 "Request Entity Too Large" or 502 gateway pages).
 */
export async function safeJsonParse(res: Response): Promise<Record<string, unknown>> {
    const text = await res.text();
    try {
        return text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
        if (res.status === 413) {
            throw new Error(
                "Upload payload exceeded the server size limit (HTTP 413). Please retry or use a smaller file."
            );
        }
        const snippet = text.replace(/\s+/g, " ").trim().slice(0, 140);
        throw new Error(
            snippet
                ? `Server error (HTTP ${res.status}): ${snippet}`
                : `Server returned a non-JSON response (HTTP ${res.status}).`
        );
    }
}

/**
 * Direct browser -> Cloudinary signed upload.
 * Only a tiny JSON signature request touches Next.js/Vercel, completely bypassing the 4.5 MB
 * serverless body size limit for images, banners, videos, and PDFs.
 */
export async function uploadFileDirectToCloudinary(params: {
    file: File;
    target: DirectUploadTarget;
    slug?: string;
}): Promise<DirectUploadResult> {
    const mimeType = inferFileMimeType(params.file.name, params.file.type);

    const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            fileName: params.file.name,
            fileType: mimeType,
            fileSize: params.file.size,
            target: params.target,
            slug: params.slug || "",
        }),
    });

    const signData = await safeJsonParse(signRes);
    if (!signRes.ok) {
        throw new Error(String(signData.error || "Failed to prepare upload signature."));
    }

    const fd = new FormData();
    fd.append("file", params.file);
    fd.append("api_key", String(signData.apiKey));
    fd.append("timestamp", String(signData.timestamp));
    fd.append("signature", String(signData.signature));
    fd.append("folder", String(signData.folder));
    fd.append("type", String(signData.type));
    if (signData.publicId) {
        fd.append("public_id", String(signData.publicId));
    }

    const cloudRes = await fetch(String(signData.uploadUrl), {
        method: "POST",
        body: fd,
    });

    const cloudData = await safeJsonParse(cloudRes);
    if (!cloudRes.ok) {
        const errObj = cloudData.error as { message?: string } | undefined;
        throw new Error(
            errObj?.message || `Cloudinary upload failed (HTTP ${cloudRes.status}).`
        );
    }

    const rawType = String(cloudData.resource_type || signData.resourceType);
    const detectedType: CloudinaryResourceType =
        rawType === "video" ? "video" : rawType === "raw" ? "raw" : "image";

    const width = typeof cloudData.width === "number" ? cloudData.width : 0;
    const height = typeof cloudData.height === "number" ? cloudData.height : 0;
    const aspectRatio = width > 0 && height > 0 ? `${width} / ${height}` : "4 / 3";

    return {
        url: String(cloudData.secure_url || ""),
        publicId: String(cloudData.public_id || ""),
        resourceType: detectedType,
        deliveryType: signData.type === "authenticated" ? "authenticated" : "upload",
        width,
        height,
        aspectRatio,
    };
}
