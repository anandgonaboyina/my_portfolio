export type MediaResourceType = "image" | "video";

export interface ProjectMediaDTO {
    url: string;
    publicId: string;
    resourceType: MediaResourceType;
    caption: string;
    isCover: boolean;
    width?: number;
    height?: number;
    aspectRatio?: string;
}

export interface CaseStudyDTO {
    markdown: string;
    problem: string;
    solution: string;
    architecture: string;
    challenges: string;
    outcomes: string;
}

export interface ProjectDTO {
    id: string;
    title: string;
    slug: string;
    summary: string;
    caseStudy: CaseStudyDTO;
    techStack: string[];
    category: string;
    liveUrl: string;
    repoUrl: string;
    featured: boolean;
    order: number;
    media: ProjectMediaDTO[];
    createdAt?: string;
    updatedAt?: string;
}

export const SKILL_CATEGORIES = [
    "Languages",
    "Frontend",
    "Backend & DB",
    "Hardware & IoT",
    "Tools & Creative",
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export interface SkillDTO {
    id: string;
    name: string;
    category: SkillCategory;
    iconKey: string;
    logoUrl: string;
    proficiency: number;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}

export const GALLERY_CATEGORIES = [
    "Hardware/IoT",
    "Desk Setup",
    "Editing",
    "Life/Tech",
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export interface GalleryMediaDTO {
    url: string;
    publicId: string;
    resourceType: MediaResourceType;
    width: number;
    height: number;
    aspectRatio: string;
}

export interface GalleryItemDTO {
    id: string;
    title: string;
    caption: string;
    category: GalleryCategory;
    media: GalleryMediaDTO;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}

export interface SocialLinkDTO {
    platform: "linkedin" | "github" | "telegram" | "youtube" | "twitter" | "instagram" | "website" | "email";
    label: string;
    url: string;
}

export interface SiteProfileDTO {
    id?: string;
    key: string;
    name: string;
    headline: string;
    typewriterStrings: string[];
    bio: string;
    galleryIntro: string;
    avatarUrl: string;
    avatarPublicId?: string;
    resumeUrl: string;
    email: string;
    socialLinks: SocialLinkDTO[];
    updatedAt?: string;
}
