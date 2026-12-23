/**
 * Pure (browser- and server-safe) Cloudinary delivery URL optimizer.
 * Safely injects transformation params right after `/upload/` only for `res.cloudinary.com`
 * URLs. Skips URLs that already contain a transformation segment or are not public uploads.
 */
export interface CloudinaryTransformOptions {
    width?: number;
    height?: number;
    crop?: "limit" | "fill" | "fit" | "scale" | "thumb";
    gravity?: "face" | "auto" | "center";
    quality?: "auto" | "auto:good" | "auto:eco" | "auto:best";
    format?: "auto";
}

export function optimizeCloudinaryUrl(
    url?: string | null,
    options?: CloudinaryTransformOptions | string
): string {
    if (!url || typeof url !== "string") return "";
    if (!url.includes("res.cloudinary.com")) return url;

    const marker = "/upload/";
    const idx = url.indexOf(marker);
    if (idx === -1) return url;

    const afterUpload = url.slice(idx + marker.length);
    const firstSegment = afterUpload.split("/")[0] || "";

    // Skip if already transformed (e.g. f_auto,q_auto..., w_1920..., s--sig--)
    if (
        firstSegment.startsWith("s--") ||
        (firstSegment.includes(",") && !/^v\d+$/.test(firstSegment)) ||
        /^(?:f_|q_|w_|h_|c_|g_)/.test(firstSegment)
    ) {
        return url;
    }

    let transformStr = "";
    if (typeof options === "string") {
        transformStr = options.trim().replace(/^\/+|\/+$/g, "");
    } else if (options) {
        const parts: string[] = [];
        parts.push(`f_${options.format || "auto"}`);
        parts.push(`q_${options.quality || "auto"}`);
        if (options.width) parts.push(`w_${Math.round(options.width)}`);
        if (options.height) parts.push(`h_${Math.round(options.height)}`);
        if (options.crop) parts.push(`c_${options.crop}`);
        if (options.gravity) parts.push(`g_${options.gravity}`);
        transformStr = parts.join(",");
    }

    if (!transformStr) return url;

    return `${url.slice(0, idx + marker.length)}${transformStr}/${afterUpload}`;
}

export const HERO_BANNER_TRANSFORM = "f_auto,q_auto:good,w_1920,c_limit";
export const HERO_AVATAR_TRANSFORM = "f_auto,q_auto,w_640,h_640,c_fill,g_face";
export const NAV_AVATAR_TRANSFORM = "f_auto,q_auto,w_128,h_128,c_fill,g_face";
export const RESOURCE_PREVIEW_TRANSFORM = "f_auto,q_auto,w_800,c_limit";
