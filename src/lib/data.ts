import { unstable_cache } from "next/cache";
import { connectDB, isMongoConfigured } from "@/lib/mongodb";
import Project from "@/models/Project";
import Skill from "@/models/Skill";
import GalleryItem from "@/models/GalleryItem";
import SiteProfile from "@/models/SiteProfile";
import ResourceItem from "@/models/ResourceItem";
import Purchase from "@/models/Purchase";
import PaymentSettings, {
    DEFAULT_ALL_ACCESS_PLANS,
    DEFAULT_PAYMENT_SETTINGS,
} from "@/models/PaymentSettings";
import ToolboxItem from "@/models/ToolboxItem";
import ToolkitCategory from "@/models/ToolkitCategory";
import { computePlanDurationDays } from "@/lib/pricing";
import {
    SEED_GALLERY,
    SEED_PROJECTS,
    SEED_SITE_PROFILE,
    SEED_SKILLS,
} from "@/lib/seed-data";
import {
    DEFAULT_TOOLKIT_CATEGORIES,
    RESOURCES_VISIBILITY_OPTIONS,
    type AccessPlanDTO,
    type ActiveAllAccessDTO,
    type FolderCountDTO,
    type GalleryItemDTO,
    type PaymentProvider,
    type PaymentSettingsDTO,
    type PlanDurationUnit,
    type ProjectDTO,
    type PurchaseDTO,
    type PurchaseScope,
    type ResourceAccess,
    type ResourceHighlightsDTO,
    type ResourceItemDTO,
    type ResourceType,
    type ResourcesPageDTO,
    type ResourcesVisibility,
    type SiteProfileDTO,
    type SkillDTO,
    type ToolboxItemDTO,
    type ToolkitCategoryDTO,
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
        socialLinks: rawLinks
            .map((l, idx) => {
                const link = l as Record<string, unknown>;
                return {
                    id: String(link.id || `social-${idx}`),
                    platform: link.platform as SiteProfileDTO["socialLinks"][number]["platform"],
                    label: String(link.label || ""),
                    url: String(link.url || ""),
                    order: typeof link.order === "number" ? link.order : idx,
                };
            })
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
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
    options?: { redactPaid?: boolean; unlocked?: boolean; compact?: boolean }
): ResourceItemDTO {
    const media = (doc.media || {}) as Record<string, unknown>;
    const access = doc.access === "paid" ? "paid" : "free";
    const isUnlocked = Boolean(options?.unlocked);
    const shouldRedact = Boolean(options?.redactPaid && access === "paid" && !isUnlocked);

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
        contentMarkdown:
            shouldRedact || options?.compact ? "" : String(doc.contentMarkdown || ""),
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
        previewExcerpt: String(doc.previewExcerpt || ""),
        purchaseCount: Number(doc.purchaseCount ?? 0),
        pinned: Boolean(doc.pinned),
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
        scope: (doc.scope === "all_access" ? "all_access" : "single") as PurchaseScope,
        resourceId: populatedResource ? String(populatedResource._id) : String(doc.resourceId || ""),
        resourceTitle: populatedResource ? String(populatedResource.title || "") : undefined,
        resourceSlug: populatedResource ? String(populatedResource.slug || "") : undefined,
        resourceType: populatedResource
            ? (populatedResource.type as ResourceType | undefined)
            : undefined,
        planId: doc.planId ? String(doc.planId) : undefined,
        planName: doc.planName ? String(doc.planName) : undefined,
        amountINR: Number(doc.amountINR ?? 0),
        status: (doc.status || "completed") as PurchaseDTO["status"],
        paymentRef: String(doc.paymentRef || ""),
        provider: (doc.provider === "razorpay" ? "razorpay" : "manual") as PaymentProvider,
        razorpayOrderId: doc.razorpayOrderId ? String(doc.razorpayOrderId) : undefined,
        razorpayPaymentId: doc.razorpayPaymentId ? String(doc.razorpayPaymentId) : undefined,
        expiresAt: doc.expiresAt ? new Date(doc.expiresAt as string).toISOString() : null,
        adminNote: doc.adminNote ? String(doc.adminNote) : "",
        grantedByAdmin: Boolean(doc.grantedByAdmin),
        createdAt: doc.createdAt ? new Date(doc.createdAt as string).toISOString() : undefined,
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string).toISOString() : undefined,
    };
}

const fetchCachedSiteProfile = unstable_cache(
    async (): Promise<SiteProfileDTO> => {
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
    },
    ["site-profile"],
    { tags: ["site-profile"], revalidate: 3600 }
);

export async function getSiteProfile(): Promise<SiteProfileDTO> {
    return fetchCachedSiteProfile();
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

export async function getUserAccessState(
    clerkUserId?: string | null,
    userEmail?: string | null
): Promise<{
    unlockedIds: Set<string>;
    allAccess: ActiveAllAccessDTO | null;
}> {
    if (!isMongoConfigured() || (!clerkUserId && !userEmail)) {
        return { unlockedIds: new Set(), allAccess: null };
    }
    try {
        await connectDB();
        const clauses: Array<Record<string, string>> = [];
        if (clerkUserId) clauses.push({ clerkUserId });
        if (userEmail) clauses.push({ userEmail: userEmail.toLowerCase() });
        const now = new Date();

        const docs = await Purchase.find({
            status: "completed",
            $or: clauses,
        })
            .select("resourceId scope planName expiresAt")
            .lean();

        const unlockedIds = new Set<string>();
        let allAccess: ActiveAllAccessDTO | null = null;

        for (const d of docs) {
            const exp = d.expiresAt ? new Date(d.expiresAt) : null;
            const isActive = !exp || exp > now;
            if (!isActive) continue;

            if (d.scope === "all_access") {
                const daysLeft = exp
                    ? Math.max(0, Math.ceil((exp.getTime() - now.getTime()) / 86400000))
                    : null;
                // Prefer lifetime (null) or longest remaining duration
                if (
                    !allAccess ||
                    (exp === null && allAccess.expiresAt !== null) ||
                    (exp !== null &&
                        allAccess.expiresAt !== null &&
                        exp > new Date(allAccess.expiresAt))
                ) {
                    allAccess = {
                        active: true,
                        planName: d.planName || "All-Access Pass",
                        expiresAt: exp ? exp.toISOString() : null,
                        daysLeft,
                    };
                }
            } else if (d.resourceId) {
                unlockedIds.add(String(d.resourceId));
            }
        }

        return { unlockedIds, allAccess };
    } catch (err) {
        console.error("[data] getUserAccessState failed:", err);
        return { unlockedIds: new Set(), allAccess: null };
    }
}

export async function getUserUnlockedResourceIds(
    clerkUserId?: string | null,
    userEmail?: string | null
): Promise<Set<string>> {
    const state = await getUserAccessState(clerkUserId, userEmail);
    return state.unlockedIds;
}

export async function getResourceHighlights(options?: {
    unlockedIds?: Set<string>;
    hasAllAccess?: boolean;
    isAdmin?: boolean;
}): Promise<ResourceHighlightsDTO> {
    if (!isMongoConfigured()) return { pinned: [], recent: [] };
    try {
        await connectDB();
        const projection =
            "title slug summary type category folderPath access priceINR previewUrl purchaseCount pinned published order createdAt";

        const [pinnedDocs, recentDocs] = await Promise.all([
            ResourceItem.find({ published: true, pinned: true })
                .select(projection)
                .sort({ order: 1, createdAt: -1 })
                .limit(6)
                .lean(),
            ResourceItem.find({ published: true })
                .select(projection)
                .sort({ createdAt: -1 })
                .limit(8)
                .lean(),
        ]);

        const mapCard = (d: Record<string, unknown>) => {
            const id = String(d._id);
            const unlocked =
                Boolean(options?.isAdmin) ||
                Boolean(options?.hasAllAccess) ||
                d.access === "free" ||
                Boolean(options?.unlockedIds?.has(id));
            return serializeResource(d, {
                redactPaid: !options?.isAdmin,
                unlocked,
                compact: true,
            });
        };

        return {
            pinned: pinnedDocs.map((d) => mapCard(d as unknown as Record<string, unknown>)),
            recent: recentDocs.map((d) => mapCard(d as unknown as Record<string, unknown>)),
        };
    } catch (err) {
        console.error("[data] getResourceHighlights failed:", err);
        return { pinned: [], recent: [] };
    }
}

export async function getResourceFolderCounts(options?: {
    includeDrafts?: boolean;
}): Promise<{ folders: FolderCountDTO[]; total: number }> {
    if (!isMongoConfigured()) return { folders: [], total: 0 };
    try {
        await connectDB();
        const matchStage = options?.includeDrafts ? {} : { published: true };
        const rows = await ResourceItem.aggregate<{ _id: string; count: number }>([
            { $match: matchStage },
            {
                $project: {
                    effectiveFolder: {
                        $cond: [
                            { $gt: [{ $strLenCP: { $ifNull: ["$folderPath", ""] } }, 0] },
                            "$folderPath",
                            { $ifNull: ["$category", "General"] },
                        ],
                    },
                },
            },
            { $group: { _id: "$effectiveFolder", count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
        ]);

        const folders = rows.map((r) => ({
            folderPath: String(r._id || "General"),
            count: Number(r.count || 0),
        }));
        const total = folders.reduce((acc, f) => acc + f.count, 0);
        return { folders, total };
    } catch (err) {
        console.error("[data] getResourceFolderCounts failed:", err);
        return { folders: [], total: 0 };
    }
}

function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getResourcesPage(options?: {
    folder?: string;
    access?: "all" | ResourceAccess | "library";
    type?: "all" | ResourceType;
    q?: string;
    sort?: "newest" | "price_asc" | "title";
    page?: number;
    limit?: number;
    unlockedIds?: Set<string>;
    hasAllAccess?: boolean;
    isAdmin?: boolean;
}): Promise<ResourcesPageDTO> {
    const limit = Math.min(Math.max(Number(options?.limit ?? 12), 1), 48);
    const page = Math.max(Number(options?.page ?? 1), 1);

    if (!isMongoConfigured()) {
        return { items: [], page, limit, total: 0, totalPages: 1 };
    }

    try {
        await connectDB();
        const clauses: Array<Record<string, unknown>> = [{ published: true }];

        if (options?.access === "free" || options?.access === "paid") {
            clauses.push({ access: options.access });
        } else if (options?.access === "library") {
            if (options?.isAdmin || options?.hasAllAccess) {
                // Admins and All-Access Pass holders see every published resource
            } else {
                const ids = Array.from(options?.unlockedIds || []);
                if (ids.length === 0) {
                    return { items: [], page, limit, total: 0, totalPages: 1 };
                }
                clauses.push({ _id: { $in: ids } });
            }
        }

        if (options?.type && options.type !== "all") {
            clauses.push({ type: options.type });
        }

        const folder = (options?.folder || "").trim().replace(/^\/+|\/+$/g, "");
        if (folder) {
            const safe = escapeRegex(folder);
            clauses.push({
                $or: [
                    { folderPath: folder },
                    { folderPath: { $regex: `^${safe}/` } },
                    {
                        $and: [
                            { $or: [{ folderPath: "" }, { folderPath: { $exists: false } }] },
                            { category: folder },
                        ],
                    },
                ],
            });
        }

        const q = (options?.q || "").trim();
        if (q) {
            const safeQ = escapeRegex(q);
            clauses.push({
                $or: [
                    { title: { $regex: safeQ, $options: "i" } },
                    { summary: { $regex: safeQ, $options: "i" } },
                    { category: { $regex: safeQ, $options: "i" } },
                    { folderPath: { $regex: safeQ, $options: "i" } },
                    { tags: { $regex: safeQ, $options: "i" } },
                ],
            });
        }

        const filter = clauses.length === 1 ? clauses[0] : { $and: clauses };
        let sortSpec: Record<string, 1 | -1> = { order: 1, createdAt: -1 };
        if (options?.sort === "price_asc") {
            sortSpec = { priceINR: 1, order: 1 };
        } else if (options?.sort === "title") {
            sortSpec = { title: 1 };
        }

        const [total, docs] = await Promise.all([
            ResourceItem.countDocuments(filter),
            ResourceItem.find(filter)
                .select("-contentMarkdown -media")
                .sort(sortSpec)
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
        ]);

        const items = docs.map((d) => {
            const id = String(d._id);
            const unlocked =
                Boolean(options?.isAdmin) ||
                Boolean(options?.hasAllAccess) ||
                d.access === "free" ||
                Boolean(options?.unlockedIds?.has(id));
            return serializeResource(d as unknown as Record<string, unknown>, {
                redactPaid: !options?.isAdmin,
                unlocked,
                compact: true,
            });
        });

        return {
            items,
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        };
    } catch (err) {
        console.error("[data] getResourcesPage failed:", err);
        return { items: [], page, limit, total: 0, totalPages: 1 };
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

export function serializeToolboxItem(doc: Record<string, unknown>): ToolboxItemDTO {
    return {
        id: String(doc._id),
        title: String(doc.title || ""),
        slug: String(doc.slug || ""),
        category: (doc.category || "Dev Modules") as ToolboxItemDTO["category"],
        origin: (doc.origin || "Built by Me") as ToolboxItemDTO["origin"],
        summary: String(doc.summary || ""),
        codeSnippet: String(doc.codeSnippet || ""),
        repoUrl: String(doc.repoUrl || ""),
        downloadUrl: String(doc.downloadUrl || ""),
        externalUrl: String(doc.externalUrl || ""),
        tags: Array.isArray(doc.tags) ? doc.tags.map(String) : [],
        pinned: Boolean(doc.pinned),
        order: Number(doc.order ?? 0),
        createdAt: doc.createdAt ? new Date(doc.createdAt as string).toISOString() : undefined,
        updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string).toISOString() : undefined,
    };
}

export async function getToolboxItems(options?: {
    category?: string;
    q?: string;
}): Promise<ToolboxItemDTO[]> {
    if (!isMongoConfigured()) return [];
    try {
        await connectDB();
        const clauses: Array<Record<string, unknown>> = [];
        if (options?.category && options.category !== "all") {
            clauses.push({ category: options.category });
        }
        if (options?.q?.trim()) {
            const safeQ = escapeRegex(options.q.trim());
            clauses.push({
                $or: [
                    { title: { $regex: safeQ, $options: "i" } },
                    { summary: { $regex: safeQ, $options: "i" } },
                    { category: { $regex: safeQ, $options: "i" } },
                    { tags: { $regex: safeQ, $options: "i" } },
                ],
            });
        }
        const filter =
            clauses.length === 0 ? {} : clauses.length === 1 ? clauses[0] : { $and: clauses };
        const docs = await ToolboxItem.find(filter)
            .sort({ pinned: -1, order: 1, createdAt: -1 })
            .lean();
        return docs.map((d) => serializeToolboxItem(d as unknown as Record<string, unknown>));
    } catch (err) {
        console.error("[data] getToolboxItems failed:", err);
        return [];
    }
}

export function serializeToolkitCategory(doc: Record<string, unknown>): ToolkitCategoryDTO {
    return {
        id: String(doc._id),
        name: String(doc.name || ""),
        order: Number(doc.order ?? 0),
    };
}

export async function getToolkitCategories(): Promise<ToolkitCategoryDTO[]> {
    if (!isMongoConfigured()) {
        return DEFAULT_TOOLKIT_CATEGORIES.map((name, idx) => ({
            id: `seed-cat-${idx}`,
            name,
            order: idx,
        }));
    }
    try {
        await connectDB();
        const existingCount = await ToolkitCategory.countDocuments();
        if (existingCount === 0) {
            // One-time seed of starter categories into MongoDB so they remain fully editable/deletable
            await ToolkitCategory.insertMany(
                DEFAULT_TOOLKIT_CATEGORIES.map((name, order) => ({ name, order })),
                { ordered: false }
            ).catch(() => {});
        }
        const docs = await ToolkitCategory.find().sort({ order: 1, name: 1 }).lean();
        return docs.map((d) =>
            serializeToolkitCategory(d as unknown as Record<string, unknown>)
        );
    } catch (err) {
        console.error("[data] getToolkitCategories failed:", err);
        return DEFAULT_TOOLKIT_CATEGORIES.map((name, idx) => ({
            id: `seed-cat-${idx}`,
            name,
            order: idx,
        }));
    }
}

export function serializePaymentSettings(doc: Record<string, unknown>): PaymentSettingsDTO {
    const rawPlans = Array.isArray(doc.allAccessPlans) ? doc.allAccessPlans : null;
    const plans: AccessPlanDTO[] = rawPlans
        ? rawPlans
              .map((p, idx) => {
                  const plan = p as Record<string, unknown>;
                  const rawLegacyDays = plan.durationDays;
                  const legacyDays =
                      rawLegacyDays === null ||
                      rawLegacyDays === undefined ||
                      rawLegacyDays === ""
                          ? null
                          : Number(rawLegacyDays);
                  const rawUnit = String(plan.durationUnit || "");
                  const durationUnit: PlanDurationUnit =
                      rawUnit === "days" ||
                      rawUnit === "months" ||
                      rawUnit === "years" ||
                      rawUnit === "lifetime"
                          ? rawUnit
                          : legacyDays === null
                          ? "lifetime"
                          : "days";
                  const durationValue =
                      durationUnit === "lifetime"
                          ? null
                          : plan.durationValue !== undefined &&
                            plan.durationValue !== null &&
                            plan.durationValue !== ""
                          ? Number(plan.durationValue)
                          : legacyDays;

                  const mapped: AccessPlanDTO = {
                      id: String(plan.id || `plan-${idx}`),
                      name: String(plan.name || ""),
                      description: String(plan.description || ""),
                      durationValue,
                      durationUnit,
                      durationDays: computePlanDurationDays({
                          durationValue,
                          durationUnit,
                          durationDays: legacyDays,
                      }),
                      priceINR: Number(plan.priceINR ?? 0),
                      specialPriceINR:
                          plan.specialPriceINR === null ||
                          plan.specialPriceINR === undefined ||
                          plan.specialPriceINR === ""
                              ? null
                              : Number(plan.specialPriceINR),
                      specialPriceLabel: plan.specialPriceLabel
                          ? String(plan.specialPriceLabel)
                          : "",
                      specialPriceExpiresAt: plan.specialPriceExpiresAt
                          ? String(plan.specialPriceExpiresAt)
                          : null,
                      highlighted: Boolean(plan.highlighted),
                      active: Boolean(plan.active ?? true),
                      order: typeof plan.order === "number" ? plan.order : idx,
                  };
                  return mapped;
              })
              .sort((a, b) => a.order - b.order)
        : [...DEFAULT_ALL_ACCESS_PLANS];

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
        allAccessPlans: plans,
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
