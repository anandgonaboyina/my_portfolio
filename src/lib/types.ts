export type MediaResourceType = "image" | "video";
export type CloudinaryResourceType = "image" | "video" | "raw";
export type CloudinaryDeliveryType = "upload" | "authenticated";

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
    pinned: boolean;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}

export interface SocialLinkDTO {
    id?: string;
    platform: "linkedin" | "github" | "telegram" | "youtube" | "twitter" | "instagram" | "website" | "email";
    label: string;
    url: string;
    order?: number;
}

export const RESOURCES_VISIBILITY_OPTIONS = [
    "hidden",
    "coming_soon",
    "visible",
] as const;

export type ResourcesVisibility = (typeof RESOURCES_VISIBILITY_OPTIONS)[number];

export interface SiteSectionsDTO {
    projectsHeading: string;
    projectsSubtitle: string;
    skillsHeading: string;
    skillsSubtitle: string;
    galleryHeading: string;
    gallerySubtitle: string;
    resourcesHeading: string;
    resourcesSubtitle: string;
    footerNote: string;
}

export interface SiteProfileDTO {
    id?: string;
    key: string;
    name: string;
    headline: string;
    typewriterStrings: string[];
    bio: string;
    location: string;
    availabilityBadge: string;
    galleryIntro: string;
    avatarUrl: string;
    avatarPublicId?: string;
    heroBannerUrl: string;
    heroBannerPublicId?: string;
    resumeUrl: string;
    email: string;
    socialLinks: SocialLinkDTO[];
    sections: SiteSectionsDTO;
    resourcesVisibility: ResourcesVisibility;
    updatedAt?: string;
}

export const RESOURCE_TYPES = ["note", "pdf", "course", "script"] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const RESOURCE_ACCESS_TYPES = ["free", "paid"] as const;
export type ResourceAccess = (typeof RESOURCE_ACCESS_TYPES)[number];

export const PURCHASE_STATUSES = ["completed", "revoked", "pending", "rejected"] as const;
export type PurchaseStatus = (typeof PURCHASE_STATUSES)[number];

export const PURCHASE_SCOPES = ["single", "all_access"] as const;
export type PurchaseScope = (typeof PURCHASE_SCOPES)[number];

export const PAYMENT_PROVIDERS = ["manual", "razorpay"] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

export type PaymentsMode = "manual" | "razorpay";

export const PLAN_DURATION_UNITS = ["days", "months", "years", "lifetime"] as const;
export type PlanDurationUnit = (typeof PLAN_DURATION_UNITS)[number];

export interface AccessPlanDTO {
    id: string;
    name: string;
    description: string;
    durationValue: number | null; // null = Lifetime
    durationUnit: PlanDurationUnit;
    durationDays?: number | null; // legacy fallback helper
    priceINR: number;
    specialPriceINR?: number | null;
    specialPriceLabel?: string;
    specialPriceExpiresAt?: string | null;
    highlighted?: boolean;
    active: boolean;
    order: number;
}

export interface ActiveAllAccessDTO {
    active: boolean;
    planName: string;
    expiresAt: string | null; // null = Lifetime
    daysLeft: number | null;
}

export interface ResourceMediaDTO {
    url: string;
    publicId: string;
    resourceType: CloudinaryResourceType;
    deliveryType: CloudinaryDeliveryType;
}

export interface ResourceItemDTO {
    id: string;
    title: string;
    slug: string;
    summary: string;
    type: ResourceType;
    category: string;
    folderPath: string;
    access: ResourceAccess;
    priceINR: number;
    allowDownload: boolean;
    tags: string[];
    contentMarkdown: string;
    media: ResourceMediaDTO;
    previewUrl: string;
    previewPublicId: string;
    previewExcerpt: string;
    purchaseCount: number;
    pinned: boolean;
    published: boolean;
    order: number;
    unlocked?: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface ResourceHighlightsDTO {
    pinned: ResourceItemDTO[];
    recent: ResourceItemDTO[];
}

export interface FolderCountDTO {
    folderPath: string;
    count: number;
}

export interface ResourcesPageDTO {
    items: ResourceItemDTO[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface PaymentSettingsDTO {
    id?: string;
    key: string;
    upiId: string;
    payeeName: string;
    adminEmail: string;
    linkedinUrl: string;
    paymentInstructions: string;
    allAccessPlans: AccessPlanDTO[];
    updatedAt?: string;
}

export interface PurchaseDTO {
    id: string;
    clerkUserId: string;
    userEmail: string;
    scope: PurchaseScope;
    resourceId: string;
    resourceTitle?: string;
    resourceSlug?: string;
    resourceType?: ResourceType;
    planId?: string;
    planName?: string;
    amountINR: number;
    status: PurchaseStatus;
    paymentRef: string;
    provider: PaymentProvider;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    expiresAt?: string | null;
    adminNote?: string;
    grantedByAdmin: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export const DEFAULT_TOOLKIT_CATEGORIES = [
    "AutoHotkey Scripts",
    "Chrome Extensions",
    "Dev Modules",
    "ESP32 & Hardware",
    "Workflows",
] as const;

export interface ToolkitCategoryDTO {
    id: string;
    name: string;
    order: number;
}

export const TOOLBOX_ORIGINS = [
    "Built by Me",
    "Explored / Recommended",
] as const;

export type ToolboxOrigin = (typeof TOOLBOX_ORIGINS)[number];

export interface ToolboxItemDTO {
    id: string;
    title: string;
    slug: string;
    category: string;
    origin: ToolboxOrigin;
    summary: string;
    codeSnippet: string;
    repoUrl: string;
    downloadUrl: string;
    externalUrl: string;
    tags: string[];
    pinned: boolean;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}
