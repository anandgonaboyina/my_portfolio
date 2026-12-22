"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import type { SiteProfileDTO, SiteSectionsDTO, SocialLinkDTO, ProjectMediaDTO } from "@/lib/types";
import MediaUploader from "@/components/admin/MediaUploader";
import CollapsibleSection from "@/components/admin/CollapsibleSection";
import { useToast } from "@/components/admin/Toast";

const PLATFORMS: SocialLinkDTO["platform"][] = [
    "linkedin",
    "github",
    "telegram",
    "youtube",
    "twitter",
    "instagram",
    "website",
    "email",
];

const EMPTY_SECTIONS: SiteSectionsDTO = {
    projectsHeading: "Featured Projects",
    projectsSubtitle: "",
    skillsHeading: "My Tech Stack",
    skillsSubtitle: "",
    galleryHeading: "Beyond Code",
    gallerySubtitle: "",
    resourcesHeading: "Resources & Courses",
    resourcesSubtitle: "",
    footerNote: "",
};

export default function AdminProfilePage() {
    const toast = useToast();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [savedAvatarIds, setSavedAvatarIds] = useState<Set<string>>(new Set());
    const [savedBannerIds, setSavedBannerIds] = useState<Set<string>>(new Set());
    const [typewriterText, setTypewriterText] = useState("");
    const [profile, setProfile] = useState<SiteProfileDTO>({
        key: "primary",
        name: "",
        headline: "",
        typewriterStrings: [],
        bio: "",
        location: "",
        availabilityBadge: "",
        galleryIntro: "",
        avatarUrl: "",
        avatarPublicId: "",
        heroBannerUrl: "",
        heroBannerPublicId: "",
        resumeUrl: "",
        email: "",
        socialLinks: [],
        sections: EMPTY_SECTIONS,
        resourcesVisibility: "hidden",
    });

    useEffect(() => {
        let active = true;
        fetch("/api/profile", { cache: "no-store" })
            .then(async (res) => {
                if (!res.ok) throw new Error("Failed to load profile");
                const data: SiteProfileDTO = await res.json();
                if (!active) return;
                setProfile({
                    ...data,
                    sections: { ...EMPTY_SECTIONS, ...(data.sections || {}) },
                });
                setTypewriterText((data.typewriterStrings || []).join("\n"));
                if (data.avatarPublicId) {
                    setSavedAvatarIds(new Set([data.avatarPublicId]));
                }
                if (data.heroBannerPublicId) {
                    setSavedBannerIds(new Set([data.heroBannerPublicId]));
                }
            })
            .catch((err) => {
                if (active) {
                    toast.error(err instanceof Error ? err.message : "Could not load site content.");
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [toast]);

    const updateSection = (key: keyof SiteSectionsDTO, value: string) => {
        setProfile((prev) => ({
            ...prev,
            galleryIntro: key === "gallerySubtitle" ? value : prev.galleryIntro,
            sections: {
                ...prev.sections,
                [key]: value,
            },
        }));
    };

    const handleCleanupSessionUpload = async (publicId: string, resourceType: "image" | "video") => {
        await fetch("/api/upload", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ publicId, resourceType }),
        }).catch(() => {});
    };

    const handleAvatarChange = (items: ProjectMediaDTO[]) => {
        const first = items[0];
        setProfile((prev) => ({
            ...prev,
            avatarUrl: first?.url || "",
            avatarPublicId: first?.publicId || "",
        }));
    };

    const handleBannerChange = (items: ProjectMediaDTO[]) => {
        const first = items[0];
        setProfile((prev) => ({
            ...prev,
            heroBannerUrl: first?.url || "",
            heroBannerPublicId: first?.publicId || "",
        }));
    };

    const addSocialLink = () => {
        setProfile((prev) => ({
            ...prev,
            socialLinks: [...prev.socialLinks, { platform: "github", label: "GitHub", url: "" }],
        }));
    };

    const updateSocialLink = (idx: number, patch: Partial<SocialLinkDTO>) => {
        setProfile((prev) => ({
            ...prev,
            socialLinks: prev.socialLinks.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
        }));
    };

    const removeSocialLink = (idx: number) => {
        setProfile((prev) => ({
            ...prev,
            socialLinks: prev.socialLinks.filter((_, i) => i !== idx),
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                ...profile,
                galleryIntro: profile.sections.gallerySubtitle || profile.galleryIntro,
                typewriterStrings: typewriterText
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                socialLinks: profile.socialLinks.filter((l) => l.label.trim() && l.url.trim()),
            };

            const res = await fetch("/api/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to save site content.");

            setProfile({
                ...data,
                sections: { ...EMPTY_SECTIONS, ...(data.sections || {}) },
            });
            setSavedAvatarIds(data.avatarPublicId ? new Set([data.avatarPublicId]) : new Set());
            setSavedBannerIds(
                data.heroBannerPublicId ? new Set([data.heroBannerPublicId]) : new Set()
            );
            toast.success("Site content updated live!");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to save site content.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="py-20 flex items-center justify-center text-slate-500 gap-2 text-sm">
                <Loader2 className="w-5 h-5 animate-spin" /> Loading site content...
            </div>
        );
    }

    const avatarMedia: ProjectMediaDTO[] = profile.avatarUrl
        ? [
              {
                  url: profile.avatarUrl,
                  publicId: profile.avatarPublicId || "",
                  resourceType: "image",
                  caption: "Profile Avatar",
                  isCover: true,
              },
          ]
        : [];

    const bannerMedia: ProjectMediaDTO[] = profile.heroBannerUrl
        ? [
              {
                  url: profile.heroBannerUrl,
                  publicId: profile.heroBannerPublicId || "",
                  resourceType: "image",
                  caption: "Desktop Hero Banner",
                  isCover: true,
              },
          ]
        : [];

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                    Site Content &amp; Profile
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Every heading, bio, description, badge, footer note, and link is live-editable from MongoDB.
                </p>
            </div>

            <form
                onSubmit={handleSubmit}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5"
            >
                {/* 1. Hero & Identity */}
                <CollapsibleSection
                    title="Hero & Identity"
                    subtitle="Name, headline, location, availability badge, bio, avatar & resume"
                    defaultOpen
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Full / Display Name *
                            </label>
                            <input
                                required
                                type="text"
                                value={profile.name}
                                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm text-slate-900"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Location
                            </label>
                            <input
                                type="text"
                                value={profile.location}
                                onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                                placeholder="NIT Goa, India"
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm text-slate-900"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Headline *
                            </label>
                            <input
                                required
                                type="text"
                                value={profile.headline}
                                onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm text-slate-900"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Availability Badge
                            </label>
                            <input
                                type="text"
                                value={profile.availabilityBadge}
                                onChange={(e) =>
                                    setProfile({ ...profile, availabilityBadge: e.target.value })
                                }
                                placeholder="Open to opportunities & collaborations"
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm text-slate-900"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Typewriter Roles (one per line)
                        </label>
                        <textarea
                            value={typewriterText}
                            onChange={(e) => setTypewriterText(e.target.value)}
                            rows={3}
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-mono text-slate-900"
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Hero Bio *
                        </label>
                        <textarea
                            required
                            value={profile.bio}
                            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                            rows={3}
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm text-slate-900"
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Resume URL (optional)
                        </label>
                        <input
                            type="text"
                            value={profile.resumeUrl}
                            onChange={(e) => setProfile({ ...profile, resumeUrl: e.target.value })}
                            placeholder="https://drive.google.com/..."
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm text-slate-900"
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                            Profile Avatar
                        </label>
                        <MediaUploader
                            items={avatarMedia}
                            onChange={handleAvatarChange}
                            target="profile"
                            multiple={false}
                            allowVideo={false}
                            savedPublicIds={savedAvatarIds}
                            onImmediateRemoveSessionUpload={handleCleanupSessionUpload}
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Optional Desktop Hero Background Banner
                        </label>
                        <p className="text-[11px] text-slate-500 mb-2">
                            Shown softly behind the Hero on desktop only (mobile keeps the clean gradient). Leave empty to use the default background.
                        </p>
                        <MediaUploader
                            items={bannerMedia}
                            onChange={handleBannerChange}
                            target="profile"
                            multiple={false}
                            allowVideo={false}
                            savedPublicIds={savedBannerIds}
                            onImmediateRemoveSessionUpload={handleCleanupSessionUpload}
                        />
                    </div>
                </CollapsibleSection>

                {/* 2. Section Descriptions */}
                <CollapsibleSection
                    title="Section Descriptions"
                    subtitle="Skills, Projects, Beyond Code, Resources & Footer copy"
                    defaultOpen
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Skills Heading
                            </label>
                            <input
                                type="text"
                                value={profile.sections.skillsHeading}
                                onChange={(e) => updateSection("skillsHeading", e.target.value)}
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Projects Heading
                            </label>
                            <input
                                type="text"
                                value={profile.sections.projectsHeading}
                                onChange={(e) => updateSection("projectsHeading", e.target.value)}
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Skills Subtitle (optional)
                            </label>
                            <textarea
                                rows={2}
                                value={profile.sections.skillsSubtitle}
                                onChange={(e) => updateSection("skillsSubtitle", e.target.value)}
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Projects Subtitle
                            </label>
                            <textarea
                                rows={2}
                                value={profile.sections.projectsSubtitle}
                                onChange={(e) => updateSection("projectsSubtitle", e.target.value)}
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Beyond Code / Gallery Heading
                            </label>
                            <input
                                type="text"
                                value={profile.sections.galleryHeading}
                                onChange={(e) => updateSection("galleryHeading", e.target.value)}
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Resources Page Heading
                            </label>
                            <input
                                type="text"
                                value={profile.sections.resourcesHeading}
                                onChange={(e) => updateSection("resourcesHeading", e.target.value)}
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Beyond Code Description
                        </label>
                        <textarea
                            rows={3}
                            value={profile.sections.gallerySubtitle}
                            onChange={(e) => updateSection("gallerySubtitle", e.target.value)}
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Resources Subtitle
                            </label>
                            <textarea
                                rows={2}
                                value={profile.sections.resourcesSubtitle}
                                onChange={(e) => updateSection("resourcesSubtitle", e.target.value)}
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                Footer Note
                            </label>
                            <textarea
                                rows={2}
                                value={profile.sections.footerNote}
                                onChange={(e) => updateSection("footerNote", e.target.value)}
                                placeholder="Built with Next.js, MongoDB Atlas & Cloudinary."
                                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                            />
                        </div>
                    </div>
                </CollapsibleSection>

                {/* 3. Social & Links */}
                <CollapsibleSection
                    title="Social & Links"
                    subtitle="Contact email & social profiles shown in Hero and Footer"
                    badge={`${profile.socialLinks.length} links`}
                    defaultOpen={false}
                >
                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Contact Email
                        </label>
                        <input
                            type="email"
                            value={profile.email}
                            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm text-slate-900"
                        />
                    </div>

                    <div className="flex items-center justify-end">
                        <button
                            type="button"
                            onClick={addSocialLink}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
                        >
                            <Plus className="w-3.5 h-3.5" /> Add Link
                        </button>
                    </div>
                    <div className="space-y-2.5">
                        {profile.socialLinks.map((link, idx) => (
                            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                                <select
                                    value={link.platform}
                                    onChange={(e) =>
                                        updateSocialLink(idx, {
                                            platform: e.target.value as SocialLinkDTO["platform"],
                                        })
                                    }
                                    className="sm:col-span-3 p-2 border border-slate-300 rounded-xl text-sm bg-white"
                                >
                                    {PLATFORMS.map((p) => (
                                        <option key={p} value={p}>
                                            {p}
                                        </option>
                                    ))}
                                </select>
                                <input
                                    type="text"
                                    value={link.label}
                                    onChange={(e) => updateSocialLink(idx, { label: e.target.value })}
                                    placeholder="Label"
                                    className="sm:col-span-3 p-2 border border-slate-300 rounded-xl text-sm"
                                />
                                <input
                                    type="text"
                                    value={link.url}
                                    onChange={(e) => updateSocialLink(idx, { url: e.target.value })}
                                    placeholder="https://..."
                                    className="sm:col-span-5 p-2 border border-slate-300 rounded-xl text-sm"
                                />
                                <button
                                    type="button"
                                    onClick={() => removeSocialLink(idx)}
                                    className="sm:col-span-1 p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center transition"
                                    aria-label="Remove social link"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                </CollapsibleSection>

                <div className="sticky bottom-3 z-20 flex items-center justify-end bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl p-2.5 shadow-md">
                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 text-white font-bold text-xs sm:text-sm hover:bg-blue-700 transition disabled:opacity-50 cursor-pointer"
                    >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        {saving ? "Saving..." : "Save Site Content"}
                    </button>
                </div>
            </form>
        </div>
    );
}
