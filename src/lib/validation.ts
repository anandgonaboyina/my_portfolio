import { z } from "zod";
import { GALLERY_CATEGORIES, SKILL_CATEGORIES } from "@/lib/types";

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
    order: z.number().int().default(0),
});

export const galleryImportSchema = z.object({
    title: z.string().trim().min(2, "Title is required").max(140),
    caption: z.string().trim().max(500).default(""),
    category: z.enum(GALLERY_CATEGORIES).default("Life/Tech"),
    order: z.number().int().default(0),
});

export const socialLinkSchema = z.object({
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
});

export const siteProfilePayloadSchema = z.object({
    name: z.string().trim().min(1).max(100),
    headline: z.string().trim().min(1).max(200),
    typewriterStrings: z.array(z.string().trim().min(1)).default([]),
    bio: z.string().trim().min(1).max(2000),
    galleryIntro: z.string().trim().max(1000).default(""),
    avatarUrl: optionalUrl,
    avatarPublicId: z.string().trim().default(""),
    resumeUrl: optionalUrl,
    email: z.string().trim().email("Must be a valid email address").or(z.literal("")).default(""),
    socialLinks: z.array(socialLinkSchema).default([]),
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
        order: 0,
    },
} as const;
