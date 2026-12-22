import { connectDB, isMongoConfigured } from "@/lib/mongodb";
import Project from "@/models/Project";
import Skill from "@/models/Skill";
import GalleryItem from "@/models/GalleryItem";
import SiteProfile from "@/models/SiteProfile";
import {
    SEED_GALLERY,
    SEED_PROJECTS,
    SEED_SITE_PROFILE,
    SEED_SKILLS,
} from "@/lib/seed-data";
import type {
    GalleryItemDTO,
    ProjectDTO,
    SiteProfileDTO,
    SkillDTO,
} from "@/lib/types";

export function serializeProject(doc: Record<string, unknown>): ProjectDTO {
    const cs = (doc.caseStudy || {}) as Partial<ProjectDTO["caseStudy"]>;
    const rawMedia = Array.isArray(doc.media) ? doc.media : [];

    return {
        id: String(doc._id),
        title: String(doc.title || ""),
        slug: String(doc.slug || ""),
        summary: String(doc.summary || ""),
        caseStudy: {
            markdown: String(cs.markdown || ""),
            problem: String(cs.problem || ""),
            solution: String(cs.solution || ""),
            architecture: String(cs.architecture || ""),
            challenges: String(cs.challenges || ""),
            outcomes: String(cs.outcomes || ""),
        },
        techStack: Array.isArray(doc.techStack) ? doc.techStack.map(String) : [],
        category: String(doc.category || "Full-Stack Web"),
        liveUrl: String(doc.liveUrl || ""),
        repoUrl: String(doc.repoUrl || ""),
        featured: Boolean(doc.featured),
        order: Number(doc.order ?? 0),
        media: rawMedia.map((m) => {
            const item = m as Record<string, unknown>;
            return {
                url: String(item.url || ""),
                publicId: String(item.publicId || ""),
                resourceType: item.resourceType === "video" ? "video" : "image",
                caption: String(item.caption || ""),
                isCover: Boolean(item.isCover),
                width: typeof item.width === "number" ? item.width : undefined,
                height: typeof item.height === "number" ? item.height : undefined,
                aspectRatio: typeof item.aspectRatio === "string" ? item.aspectRatio : undefined,
            };
        }),
        createdAt: doc.createdAt ? new Date(doc.createdAt as string).toISOString() : undefined,
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string).toISOString() : undefined,
    };
}

export function serializeSkill(doc: Record<string, unknown>): SkillDTO {
    return {
        id: String(doc._id),
        name: String(doc.name || ""),
        category: doc.category as SkillDTO["category"],
        iconKey: String(doc.iconKey || ""),
        logoUrl: String(doc.logoUrl || ""),
        proficiency: Number(doc.proficiency ?? 80),
        order: Number(doc.order ?? 0),
        createdAt: doc.createdAt ? new Date(doc.createdAt as string).toISOString() : undefined,
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string).toISOString() : undefined,
    };
}

export function serializeGalleryItem(doc: Record<string, unknown>): GalleryItemDTO {
    const media = (doc.media || {}) as Record<string, unknown>;
    return {
        id: String(doc._id),
        title: String(doc.title || ""),
        caption: String(doc.caption || ""),
        category: (doc.category || "Life/Tech") as GalleryItemDTO["category"],
        media: {
            url: String(media.url || ""),
            publicId: String(media.publicId || ""),
            resourceType: media.resourceType === "video" ? "video" : "image",
            width: Number(media.width ?? 0),
            height: Number(media.height ?? 0),
            aspectRatio: String(media.aspectRatio || "4 / 3"),
        },
        order: Number(doc.order ?? 0),
        createdAt: doc.createdAt ? new Date(doc.createdAt as string).toISOString() : undefined,
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string).toISOString() : undefined,
    };
}

export function serializeSiteProfile(doc: Record<string, unknown>): SiteProfileDTO {
    const rawLinks = Array.isArray(doc.socialLinks) ? doc.socialLinks : [];
    return {
        id: String(doc._id),
        key: String(doc.key || "primary"),
        name: String(doc.name || SEED_SITE_PROFILE.name),
        headline: String(doc.headline || SEED_SITE_PROFILE.headline),
        typewriterStrings: Array.isArray(doc.typewriterStrings)
            ? doc.typewriterStrings.map(String)
            : [...SEED_SITE_PROFILE.typewriterStrings],
        bio: String(doc.bio || SEED_SITE_PROFILE.bio),
        galleryIntro: String(doc.galleryIntro || SEED_SITE_PROFILE.galleryIntro),
        avatarUrl: String(doc.avatarUrl || SEED_SITE_PROFILE.avatarUrl),
        avatarPublicId: String(doc.avatarPublicId || ""),
        resumeUrl: String(doc.resumeUrl || ""),
        email: String(doc.email || SEED_SITE_PROFILE.email),
        socialLinks: rawLinks.map((l) => {
            const link = l as Record<string, unknown>;
            return {
                platform: link.platform as SiteProfileDTO["socialLinks"][number]["platform"],
                label: String(link.label || ""),
                url: String(link.url || ""),
            };
        }),
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string).toISOString() : undefined,
    };
}

export async function getSiteProfile(): Promise<SiteProfileDTO> {
    if (!isMongoConfigured()) return SEED_SITE_PROFILE;
    try {
        await connectDB();
        const doc = await SiteProfile.findOne({ key: "primary" }).lean();
        if (!doc) return SEED_SITE_PROFILE;
        return serializeSiteProfile(doc as unknown as Record<string, unknown>);
    } catch (err) {
        console.error("[data] getSiteProfile failed, using seed fallback:", err);
        return SEED_SITE_PROFILE;
    }
}

export async function getSkills(): Promise<SkillDTO[]> {
    if (!isMongoConfigured()) {
        return SEED_SKILLS.map((s, idx) => ({ ...s, id: `seed-skill-${idx}` }));
    }
    try {
        await connectDB();
        const docs = await Skill.find().sort({ order: 1, name: 1 }).lean();
        return docs.map((d) => serializeSkill(d as unknown as Record<string, unknown>));
    } catch (err) {
        console.error("[data] getSkills failed, using seed fallback:", err);
        return SEED_SKILLS.map((s, idx) => ({ ...s, id: `seed-skill-${idx}` }));
    }
}

export async function getProjects(options?: { featuredOnly?: boolean; limit?: number }): Promise<ProjectDTO[]> {
    if (!isMongoConfigured()) {
        let items = SEED_PROJECTS.map((p, idx) => ({ ...p, id: `seed-project-${idx}` }));
        if (options?.featuredOnly) items = items.filter((p) => p.featured);
        if (options?.limit) items = items.slice(0, options.limit);
        return items;
    }
    try {
        await connectDB();
        const filter = options?.featuredOnly ? { featured: true } : {};
        let query = Project.find(filter).sort({ order: 1, createdAt: -1 });
        if (options?.limit) query = query.limit(options.limit);
        const docs = await query.lean();
        return docs.map((d) => serializeProject(d as unknown as Record<string, unknown>));
    } catch (err) {
        console.error("[data] getProjects failed, using seed fallback:", err);
        let items = SEED_PROJECTS.map((p, idx) => ({ ...p, id: `seed-project-${idx}` }));
        if (options?.featuredOnly) items = items.filter((p) => p.featured);
        if (options?.limit) items = items.slice(0, options.limit);
        return items;
    }
}

export async function getProjectBySlug(slug: string): Promise<ProjectDTO | null> {
    if (!isMongoConfigured()) {
        const idx = SEED_PROJECTS.findIndex((p) => p.slug === slug);
        if (idx === -1) return null;
        return { ...SEED_PROJECTS[idx], id: `seed-project-${idx}` };
    }
    try {
        await connectDB();
        const doc = await Project.findOne({ slug: slug.toLowerCase() }).lean();
        if (!doc) return null;
        return serializeProject(doc as unknown as Record<string, unknown>);
    } catch (err) {
        console.error("[data] getProjectBySlug failed:", err);
        const idx = SEED_PROJECTS.findIndex((p) => p.slug === slug);
        if (idx === -1) return null;
        return { ...SEED_PROJECTS[idx], id: `seed-project-${idx}` };
    }
}

export async function getGalleryItems(): Promise<GalleryItemDTO[]> {
    if (!isMongoConfigured()) {
        return SEED_GALLERY.map((g, idx) => ({ ...g, id: `seed-gallery-${idx}` }));
    }
    try {
        await connectDB();
        const docs = await GalleryItem.find().sort({ order: 1, createdAt: -1 }).lean();
        return docs.map((d) => serializeGalleryItem(d as unknown as Record<string, unknown>));
    } catch (err) {
        console.error("[data] getGalleryItems failed, using seed fallback:", err);
        return SEED_GALLERY.map((g, idx) => ({ ...g, id: `seed-gallery-${idx}` }));
    }
}
