import { z } from "zod";
import {
    GALLERY_CATEGORIES,
    PLAN_DURATION_UNITS,
    PURCHASE_SCOPES,
    PURCHASE_STATUSES,
    RESOURCE_ACCESS_TYPES,
    RESOURCE_TYPES,
    RESOURCES_VISIBILITY_OPTIONS,
    SKILL_CATEGORIES,
    TOOLBOX_ORIGINS,
} from "@/lib/types";

export function slugify(input: string): string {
    return input
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
}

const optionalUrl = z
    .string()
    .trim()
    .refine(
        (val) => {
            if (!val) return true;
            if (val.startsWith("/")) return true;
            try {
                const parsed = new URL(val);
                return parsed.protocol === "http:" || parsed.protocol === "https:";
            } catch {
                return false;
            }
        },
        { message: "Must be a valid http(s) URL or relative path starting with /" }
    )
    .default("");

export const projectMediaSchema = z.object({
    url: z.string().trim().min(1, "Media URL is required"),
    publicId: z.string().trim().default(""),
    resourceType: z.enum(["image", "video"]).default("image"),
    caption: z.string().trim().max(300).default(""),
    isCover: z.boolean().default(false),
    width: z.number().nonnegative().optional(),
    height: z.number().nonnegative().optional(),
    aspectRatio: z.string().trim().optional(),
});

export const caseStudyObjectSchema = z.object({
    markdown: z.string().default(""),
    problem: z.string().default(""),
    solution: z.string().default(""),
    architecture: z.string().default(""),
    challenges: z.string().default(""),
    outcomes: z.string().default(""),
});

export const caseStudyInputSchema = z.union([
    z.string().transform((md) => ({
        markdown: md,
        problem: "",
        solution: "",
        architecture: "",
        challenges: "",
        outcomes: "",
    })),
    caseStudyObjectSchema,
]);

export const projectPayloadSchema = z.object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(160),
    slug: z
        .string()
        .trim()
        .transform((v) => slugify(v))
        .refine((v) => v.length >= 2, "Slug must contain at least 2 alphanumeric characters"),
    summary: z.string().trim().min(5, "Summary must be at least 5 characters").max(1000),
    caseStudy: caseStudyInputSchema.default({
        markdown: "",
        problem: "",
        solution: "",
        architecture: "",
        challenges: "",
        outcomes: "",
    }),
    techStack: z.array(z.string().trim().min(1)).default([]),
    category: z.string().trim().min(1).max(80).default("Full-Stack Web"),
    liveUrl: optionalUrl,
    repoUrl: optionalUrl,
    featured: z.boolean().default(false),
    order: z.number().int().default(0),
    media: z.array(projectMediaSchema).default([]),
});

export const projectImportSchema = z.object({
    title: z.string().trim().min(2, "Title is required").max(160),
    slug: z
        .string()
        .trim()
        .optional()
        .transform((v) => (v ? slugify(v) : "")),
    summary: z.string().trim().min(5, "Summary is required").max(1000),
    caseStudy: caseStudyInputSchema.default({
        markdown: "",
        problem: "",
        solution: "",
        architecture: "",
        challenges: "",
        outcomes: "",
    }),
    techStack: z.array(z.string().trim().min(1)).default([]),
    category: z.string().trim().min(1).max(80).default("Full-Stack Web"),
    liveUrl: optionalUrl,
    repoUrl: optionalUrl,
    featured: z.boolean().default(false),
    order: z.number().int().default(0),
});

export const skillPayloadSchema = z.object({
    name: z.string().trim().min(1, "Skill name is required").max(80),
    category: z.enum(SKILL_CATEGORIES),
    iconKey: z.string().trim().max(80).default(""),
    logoUrl: optionalUrl,
    proficiency: z.number().int().min(0).max(100).default(80),
    order: z.number().int().default(0),
});

export const skillImportSchema = skillPayloadSchema;

export const galleryMediaSchema = z.object({
    url: z.string().trim().min(1, "Media URL is required"),
    publicId: z.string().trim().default(""),
    resourceType: z.enum(["image", "video"]).default("image"),
    width: z.number().nonnegative().default(0),
    height: z.number().nonnegative().default(0),
    aspectRatio: z.string().trim().default("4 / 3"),
});

export const galleryPayloadSchema = z.object({
    title: z.string().trim().min(2, "Title is required").max(140),
    caption: z.string().trim().max(500).default(""),
    category: z.enum(GALLERY_CATEGORIES).default("Life/Tech"),
    media: galleryMediaSchema,
    pinned: z.boolean().default(false),
    order: z.number().int().default(0),
});

export const galleryImportSchema = z.object({
    title: z.string().trim().min(2, "Title is required").max(140),
    caption: z.string().trim().max(500).default(""),
    category: z.enum(GALLERY_CATEGORIES).default("Life/Tech"),
    pinned: z.boolean().default(false),
    order: z.number().int().default(0),
});

export const socialLinkSchema = z.object({
    id: z.string().trim().max(80).optional(),
    platform: z.enum([
        "linkedin",
        "github",
        "telegram",
        "youtube",
        "twitter",
        "instagram",
        "website",
        "email",
    ]),
    label: z.string().trim().min(1).max(60),
    url: z.string().trim().min(1).max(500),
    order: z.number().int().optional(),
});

export const siteSectionsSchema = z.object({
    projectsHeading: z.string().trim().max(120).default("Featured Projects"),
    projectsSubtitle: z.string().trim().max(500).default(""),
    skillsHeading: z.string().trim().max(120).default("My Tech Stack"),
    skillsSubtitle: z.string().trim().max(500).default(""),
    galleryHeading: z.string().trim().max(120).default("Beyond Code"),
    gallerySubtitle: z.string().trim().max(1000).default(""),
    resourcesHeading: z.string().trim().max(120).default("Resources & Courses"),
    resourcesSubtitle: z.string().trim().max(500).default(""),
    footerNote: z.string().trim().max(300).default(""),
});

export const siteProfilePayloadSchema = z.object({
    name: z.string().trim().min(1).max(100),
    headline: z.string().trim().min(1).max(200),
    typewriterStrings: z.array(z.string().trim().min(1)).default([]),
    bio: z.string().trim().min(1).max(2000),
    location: z.string().trim().max(120).default(""),
    availabilityBadge: z.string().trim().max(120).default(""),
    galleryIntro: z.string().trim().max(1000).default(""),
    avatarUrl: optionalUrl,
    avatarPublicId: z.string().trim().default(""),
    heroBannerUrl: optionalUrl,
    heroBannerPublicId: z.string().trim().default(""),
    resumeUrl: optionalUrl,
    email: z.string().trim().email("Must be a valid email address").or(z.literal("")).default(""),
    socialLinks: z.array(socialLinkSchema).default([]),
    sections: siteSectionsSchema.default({
        projectsHeading: "Featured Projects",
        projectsSubtitle: "",
        skillsHeading: "My Tech Stack",
        skillsSubtitle: "",
        galleryHeading: "Beyond Code",
        gallerySubtitle: "",
        resourcesHeading: "Resources & Courses",
        resourcesSubtitle: "",
        footerNote: "",
    }),
    resourcesVisibility: z.enum(RESOURCES_VISIBILITY_OPTIONS).default("hidden"),
});

export const resourceMediaSchema = z.object({
    url: z.string().trim().default(""),
    publicId: z.string().trim().default(""),
    resourceType: z.enum(["image", "video", "raw"]).default("raw"),
    deliveryType: z.enum(["upload", "authenticated"]).default("upload"),
});

export function normalizeFolderPath(raw?: string): string {
    if (!raw) return "";
    return raw
        .split("/")
        .map((seg) => seg.trim())
        .filter(Boolean)
        .join("/");
}

export const resourcePayloadSchema = z.object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(160),
    slug: z
        .string()
        .trim()
        .transform((v) => slugify(v))
        .refine((v) => v.length >= 2, "Slug must contain at least 2 alphanumeric characters"),
    summary: z.string().trim().min(5, "Summary must be at least 5 characters").max(1000),
    type: z.enum(RESOURCE_TYPES).default("note"),
    category: z.string().trim().min(1).max(80).default("CS Notes"),
    folderPath: z
        .string()
        .trim()
        .max(200)
        .default("")
        .transform((v) => normalizeFolderPath(v)),
    access: z.enum(RESOURCE_ACCESS_TYPES).default("free"),
    priceINR: z.number().nonnegative().default(0),
    allowDownload: z.boolean().default(false),
    tags: z.array(z.string().trim().min(1)).default([]),
    contentMarkdown: z.string().default(""),
    media: resourceMediaSchema.default({
        url: "",
        publicId: "",
        resourceType: "raw",
        deliveryType: "upload",
    }),
    previewUrl: optionalUrl,
    previewPublicId: z.string().trim().default(""),
    previewExcerpt: z.string().trim().max(1500).default(""),
    purchaseCount: z.number().int().min(0).default(0),
    pinned: z.boolean().default(false),
    published: z.boolean().default(false),
    order: z.number().int().default(0),
});

export const resourceImportSchema = z.object({
    title: z.string().trim().min(2, "Title is required").max(160),
    slug: z
        .string()
        .trim()
        .optional()
        .transform((v) => (v ? slugify(v) : "")),
    summary: z.string().trim().min(5, "Summary is required").max(1000),
    type: z.enum(RESOURCE_TYPES).default("note"),
    category: z.string().trim().min(1).max(80).default("CS Notes"),
    folderPath: z
        .string()
        .trim()
        .max(200)
        .optional()
        .transform((v) => normalizeFolderPath(v)),
    access: z.enum(RESOURCE_ACCESS_TYPES).default("free"),
    priceINR: z.number().nonnegative().default(0),
    allowDownload: z.boolean().default(false),
    tags: z.array(z.string().trim().min(1)).default([]),
    contentMarkdown: z.string().default(""),
    previewExcerpt: z.string().trim().max(1500).default(""),
    purchaseCount: z.number().int().min(0).optional(),
    pinned: z.boolean().default(false),
    published: z.boolean().default(false),
    order: z.number().int().default(0),
});

export const siteProfileImportSchema = z.object({
    name: z.string().trim().min(1).max(100).optional(),
    headline: z.string().trim().min(1).max(200).optional(),
    typewriterStrings: z.array(z.string().trim().min(1)).optional(),
    bio: z.string().trim().min(1).max(2000).optional(),
    location: z.string().trim().max(120).optional(),
    availabilityBadge: z.string().trim().max(120).optional(),
    resumeUrl: optionalUrl.optional(),
    email: z.string().trim().email("Must be a valid email address").or(z.literal("")).optional(),
    socialLinks: z.array(socialLinkSchema).optional(),
    sections: siteSectionsSchema.partial().optional(),
    footerNote: z.string().trim().max(300).optional(),
});

export const accessPlanSchema = z.object({
    id: z.string().trim().min(1).max(60),
    name: z.string().trim().min(2, "Plan name is required").max(80),
    description: z.string().trim().max(300).default(""),
    durationValue: z.number().int().positive().nullable().default(null),
    durationUnit: z.enum(PLAN_DURATION_UNITS).default("months"),
    durationDays: z.number().int().positive().nullable().optional(),
    priceINR: z.number().nonnegative(),
    specialPriceINR: z.number().nonnegative().nullable().optional(),
    specialPriceLabel: z.string().trim().max(60).optional().default(""),
    specialPriceExpiresAt: z.string().trim().nullable().optional(),
    highlighted: z.boolean().optional().default(false),
    active: z.boolean().default(true),
    order: z.number().int().optional().default(0),
});

export const paymentSettingsSchema = z.object({
    upiId: z.string().trim().min(3, "UPI ID is required").max(120),
    payeeName: z.string().trim().min(2, "Payee name is required").max(120),
    adminEmail: z.string().trim().email("Enter a valid verification email"),
    linkedinUrl: optionalUrl,
    paymentInstructions: z.string().trim().max(1200).default(""),
    allAccessPlans: z.array(accessPlanSchema).optional(),
});

export const purchaseRequestSchema = z
    .object({
        scope: z.enum(PURCHASE_SCOPES).default("single"),
        resourceId: z.string().trim().optional().default(""),
        planId: z.string().trim().optional().default(""),
        paymentRef: z.string().trim().max(100).default(""),
    })
    .refine(
        (d) => (d.scope === "all_access" ? Boolean(d.planId) : Boolean(d.resourceId)),
        { message: "Provide a resourceId for single unlock or planId for All-Access Pass." }
    );

export const purchaseGrantSchema = z
    .object({
        clerkUserId: z.string().trim().default(""),
        userEmail: z.string().trim().toLowerCase().email("Valid email required").or(z.literal("")).default(""),
        scope: z.enum(PURCHASE_SCOPES).default("single"),
        resourceId: z.string().trim().optional().default(""),
        planId: z.string().trim().optional().default(""),
        planName: z.string().trim().max(80).optional().default(""),
        durationDays: z.number().int().positive().nullable().optional(),
        amountINR: z.number().nonnegative().default(0),
        status: z.enum(PURCHASE_STATUSES).default("completed"),
        paymentRef: z.string().trim().default("admin-grant"),
        adminNote: z.string().trim().max(600).default(""),
        grantedByAdmin: z.boolean().default(true),
    })
    .refine((data) => Boolean(data.clerkUserId || data.userEmail), {
        message: "Provide at least a user email or Clerk user ID.",
        path: ["userEmail"],
    })
    .refine((data) => data.scope === "all_access" || Boolean(data.resourceId), {
        message: "Select a resource for single-item grants.",
        path: ["resourceId"],
    });

export const toolkitCategorySchema = z.object({
    name: z.string().trim().min(1, "Category name is required").max(80),
    order: z.number().int().optional().default(0),
});

export const toolboxPayloadSchema = z.object({
    title: z.string().trim().min(2, "Title is required").max(140),
    slug: z
        .string()
        .trim()
        .optional()
        .transform((v) => (v ? slugify(v) : "")),
    category: z.string().trim().min(1, "Category is required").max(80),
    origin: z.enum(TOOLBOX_ORIGINS).default("Built by Me"),
    summary: z.string().trim().min(5, "Summary is required").max(800),
    codeSnippet: z.string().max(10000).default(""),
    repoUrl: optionalUrl,
    downloadUrl: optionalUrl,
    externalUrl: optionalUrl,
    tags: z.array(z.string().trim().min(1)).default([]),
    pinned: z.boolean().default(false),
    order: z.number().int().default(0),
});

export const reorderSchema = z.object({
    items: z
        .array(
            z.object({
                id: z.string().trim().min(1),
                order: z.number().int(),
            })
        )
        .min(1),
});

export const SCHEMA_TEMPLATES = {
    project: {
        title: "Smart Desk Controller",
        slug: "smart-desk-controller",
        summary: "Concise 1-2 sentence summary shown on the project card.",
        category: "Full-Stack Web",
        techStack: ["Next.js", "TypeScript", "MongoDB", "Tailwind CSS"],
        liveUrl: "https://example.com",
        repoUrl: "https://github.com/anandgonaboyina/example",
        featured: true,
        order: 0,
        caseStudy: {
            problem: "What real-world problem or bottleneck this project solved.",
            solution: "How you approached and solved it end-to-end.",
            architecture: "High-level architecture, APIs, DB schema, or hardware layout.",
            challenges: "Key technical obstacles and how you debugged or overcame them.",
            outcomes: "Tangible results, performance gains, or lessons learned.",
            markdown: "## Deep Dive\n\nOptional freeform **Markdown** notes, lists, or code snippets.",
        },
    },
    skill: {
        name: "Docker",
        category: "Tools & Creative",
        iconKey: "docker",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/docker/docker-original.svg",
        proficiency: 75,
        order: 15,
    },
    gallery: {
        title: "ESP32 OLED Desk Monitor Build",
        caption: "Custom soldered enclosure wired to live weather and system stats.",
        category: "Hardware/IoT",
        pinned: false,
        order: 0,
    },
    resource: {
        title: "OS Deadlocks & Scheduling Cheat Sheet",
        slug: "os-deadlocks-scheduling-cheat-sheet",
        summary: "Concise revision notes covering Banker's algorithm, scheduling queues, and exam shortcuts.",
        type: "note",
        category: "CS Notes",
        folderPath: "CS Notes/Operating Systems",
        access: "free",
        priceINR: 0,
        allowDownload: false,
        tags: ["OS", "CSE", "Exam Prep"],
        contentMarkdown: "## Deadlock Conditions\n\n1. Mutual Exclusion\n2. Hold and Wait\n3. No Preemption\n4. Circular Wait",
        published: true,
        order: 1,
    },
} as const;
