import { connectDB, isMongoConfigured } from "@/lib/mongodb";
import Project from "@/models/Project";
import Skill from "@/models/Skill";
import GalleryItem from "@/models/GalleryItem";
import SiteProfile from "@/models/SiteProfile";
import ResourceItem from "@/models/ResourceItem";
import Purchase from "@/models/Purchase";
import PaymentSettings, { DEFAULT_PAYMENT_SETTINGS } from "@/models/PaymentSettings";
import {
    SEED_GALLERY,
    SEED_PROJECTS,
    SEED_SITE_PROFILE,
    SEED_SKILLS,
} from "@/lib/seed-data";
import {
    RESOURCES_VISIBILITY_OPTIONS,
    type GalleryItemDTO,
    type PaymentSettingsDTO,
    type ProjectDTO,
    type PurchaseDTO,
    type ResourceItemDTO,
    type ResourcesVisibility,
    type SiteProfileDTO,
    type SkillDTO,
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
        pinned: Boolean(doc.pinned),
        order: Number(doc.order ?? 0),
        createdAt: doc.createdAt ? new Date(doc.createdAt as string).toISOString() : undefined,
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string).toISOString() : undefined,
    };
}

export function serializeSiteProfile(doc: Record<string, unknown>): SiteProfileDTO {
    const rawLinks = Array.isArray(doc.socialLinks) ? doc.socialLinks : [];
    const rawSections = (doc.sections || {}) as Record<string, unknown>;
    const defaults = SEED_SITE_PROFILE.sections;
    const legacyGalleryIntro = String(doc.galleryIntro || "");

    const gallerySubtitle = String(
        rawSections.gallerySubtitle || legacyGalleryIntro || defaults.gallerySubtitle
    );

    return {
        id: String(doc._id),
        key: String(doc.key || "primary"),
        name: String(doc.name || SEED_SITE_PROFILE.name),
        headline: String(doc.headline || SEED_SITE_PROFILE.headline),
        typewriterStrings: Array.isArray(doc.typewriterStrings)
            ? doc.typewriterStrings.map(String)
            : [...SEED_SITE_PROFILE.typewriterStrings],
        bio: String(doc.bio || SEED_SITE_PROFILE.bio),
        location: String(doc.location ?? SEED_SITE_PROFILE.location),
        availabilityBadge: String(doc.availabilityBadge ?? SEED_SITE_PROFILE.availabilityBadge),
        galleryIntro: gallerySubtitle,
        avatarUrl: String(doc.avatarUrl || SEED_SITE_PROFILE.avatarUrl),
        avatarPublicId: String(doc.avatarPublicId || ""),
        heroBannerUrl: String(doc.heroBannerUrl || ""),
        heroBannerPublicId: String(doc.heroBannerPublicId || ""),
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
        sections: {
            projectsHeading: String(rawSections.projectsHeading || defaults.projectsHeading),
            projectsSubtitle: String(rawSections.projectsSubtitle || defaults.projectsSubtitle),
            skillsHeading: String(rawSections.skillsHeading || defaults.skillsHeading),
            skillsSubtitle: String(rawSections.skillsSubtitle ?? defaults.skillsSubtitle),
            galleryHeading: String(rawSections.galleryHeading || defaults.galleryHeading),
            gallerySubtitle,
            resourcesHeading: String(rawSections.resourcesHeading || defaults.resourcesHeading),
            resourcesSubtitle: String(rawSections.resourcesSubtitle || defaults.resourcesSubtitle),
            footerNote: String(rawSections.footerNote || defaults.footerNote),
        },
        resourcesVisibility: (RESOURCES_VISIBILITY_OPTIONS as readonly string[]).includes(
            String(doc.resourcesVisibility || "")
        )
            ? (doc.resourcesVisibility as ResourcesVisibility)
            : "hidden",
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string).toISOString() : undefined,
    };
}

export function serializeResource(
    doc: Record<string, unknown>,
    options?: { redactPaid?: boolean; unlocked?: boolean }
): ResourceItemDTO {
    const media = (doc.media || {}) as Record<string, unknown>;
    const access = doc.access === "paid" ? "paid" : "free";
    const shouldRedact = Boolean(options?.redactPaid && access === "paid");

    return {
        id: String(doc._id),
        title: String(doc.title || ""),
        slug: String(doc.slug || ""),
        summary: String(doc.summary || ""),
        type: (doc.type || "note") as ResourceItemDTO["type"],
        category: String(doc.category || "CS Notes"),
        folderPath: String(doc.folderPath || ""),
        access,
        priceINR: access === "free" ? 0 : Number(doc.priceINR ?? 0),
        allowDownload: Boolean(doc.allowDownload),
        tags: Array.isArray(doc.tags) ? doc.tags.map(String) : [],
        contentMarkdown: shouldRedact ? "" : String(doc.contentMarkdown || ""),
        media: {
            url: shouldRedact ? "" : String(media.url || ""),
            publicId: shouldRedact ? "" : String(media.publicId || ""),
            resourceType:
                media.resourceType === "video" || media.resourceType === "image"
                    ? media.resourceType
                    : "raw",
            deliveryType: media.deliveryType === "authenticated" ? "authenticated" : "upload",
        },
        previewUrl: String(doc.previewUrl || ""),
        previewPublicId: String(doc.previewPublicId || ""),
        published: Boolean(doc.published),
        order: Number(doc.order ?? 0),
        unlocked: options?.unlocked,
        createdAt: doc.createdAt ? new Date(doc.createdAt as string).toISOString() : undefined,
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string).toISOString() : undefined,
    };
}

export function serializePurchase(doc: Record<string, unknown>): PurchaseDTO {
    const populatedResource =
        typeof doc.resourceId === "object" && doc.resourceId !== null
            ? (doc.resourceId as Record<string, unknown>)
            : null;
    return {
        id: String(doc._id),
        clerkUserId: String(doc.clerkUserId || ""),
        userEmail: String(doc.userEmail || ""),
        resourceId: populatedResource ? String(populatedResource._id) : String(doc.resourceId || ""),
        resourceTitle: populatedResource ? String(populatedResource.title || "") : undefined,
        resourceSlug: populatedResource ? String(populatedResource.slug || "") : undefined,
        amountINR: Number(doc.amountINR ?? 0),
        status: (doc.status || "completed") as PurchaseDTO["status"],
        paymentRef: String(doc.paymentRef || ""),
        grantedByAdmin: Boolean(doc.grantedByAdmin),
        createdAt: doc.createdAt ? new Date(doc.createdAt as string).toISOString() : undefined,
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

export async function getUserUnlockedResourceIds(
    clerkUserId?: string | null,
    userEmail?: string | null
): Promise<Set<string>> {
    if (!isMongoConfigured() || (!clerkUserId && !userEmail)) {
        return new Set();
    }
    try {
        await connectDB();
        const clauses: Array<Record<string, string>> = [];
        if (clerkUserId) clauses.push({ clerkUserId });
        if (userEmail) clauses.push({ userEmail: userEmail.toLowerCase() });
        const docs = await Purchase.find({
            status: "completed",
            $or: clauses,
        })
            .select("resourceId")
            .lean();
        return new Set(docs.map((d) => String(d.resourceId)));
    } catch (err) {
        console.error("[data] getUserUnlockedResourceIds failed:", err);
        return new Set();
    }
}

export async function getResources(options?: {
    includeDrafts?: boolean;
    unlockedIds?: Set<string>;
    redactPaid?: boolean;
}): Promise<ResourceItemDTO[]> {
    if (!isMongoConfigured()) return [];
    try {
        await connectDB();
        const filter = options?.includeDrafts ? {} : { published: true };
        const docs = await ResourceItem.find(filter)
            .sort({ order: 1, createdAt: -1 })
            .lean();
        return docs.map((d) => {
            const id = String(d._id);
            const unlocked = d.access === "free" || Boolean(options?.unlockedIds?.has(id));
            return serializeResource(d as unknown as Record<string, unknown>, {
                redactPaid: options?.redactPaid ?? !options?.includeDrafts,
                unlocked,
            });
        });
    } catch (err) {
        console.error("[data] getResources failed:", err);
        return [];
    }
}

export function serializePaymentSettings(doc: Record<string, unknown>): PaymentSettingsDTO {
    return {
        id: doc._id ? String(doc._id) : undefined,
        key: String(doc.key || "primary"),
        upiId: String(doc.upiId || DEFAULT_PAYMENT_SETTINGS.upiId),
        payeeName: String(doc.payeeName || DEFAULT_PAYMENT_SETTINGS.payeeName),
        adminEmail: String(doc.adminEmail || DEFAULT_PAYMENT_SETTINGS.adminEmail),
        linkedinUrl: String(doc.linkedinUrl ?? DEFAULT_PAYMENT_SETTINGS.linkedinUrl),
        paymentInstructions: String(
            doc.paymentInstructions || DEFAULT_PAYMENT_SETTINGS.paymentInstructions
        ),
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string).toISOString() : undefined,
    };
}

export async function getPaymentSettings(): Promise<PaymentSettingsDTO> {
    if (!isMongoConfigured()) return { ...DEFAULT_PAYMENT_SETTINGS };
    try {
        await connectDB();
        const doc = await PaymentSettings.collection.findOne({ key: "primary" });
        if (!doc) return { ...DEFAULT_PAYMENT_SETTINGS };
        return serializePaymentSettings(doc as unknown as Record<string, unknown>);
    } catch (err) {
        console.error("[data] getPaymentSettings failed:", err);
        return { ...DEFAULT_PAYMENT_SETTINGS };
    }
}

export async function getResourceBySlug(
    slug: string,
    options?: { redactPaid?: boolean }
): Promise<ResourceItemDTO | null> {
    if (!isMongoConfigured()) return null;
    try {
        await connectDB();
        const doc = await ResourceItem.findOne({ slug: slug.toLowerCase() }).lean();
        if (!doc) return null;
        return serializeResource(doc as unknown as Record<string, unknown>, {
            redactPaid: options?.redactPaid ?? true,
        });
    } catch (err) {
        console.error("[data] getResourceBySlug failed:", err);
        return null;
    }
}
