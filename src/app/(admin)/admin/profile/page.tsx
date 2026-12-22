"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import type { SiteProfileDTO, SocialLinkDTO, ProjectMediaDTO } from "@/lib/types";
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

export default function AdminProfilePage() {
    const toast = useToast();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [savedAvatarIds, setSavedAvatarIds] = useState<Set<string>>(new Set());
    const [typewriterText, setTypewriterText] = useState("");
    const [profile, setProfile] = useState<SiteProfileDTO>({
        key: "primary",
        name: "",
        headline: "",
        typewriterStrings: [],
        bio: "",
        galleryIntro: "",
        avatarUrl: "",
        avatarPublicId: "",
        resumeUrl: "",
        email: "",
        socialLinks: [],
    });

    useEffect(() => {
        const load = async () => {
            try {
                const res = await fetch("/api/profile");
                if (!res.ok) throw new Error("Failed to load profile");
                const data: SiteProfileDTO = await res.json();
                setProfile(data);
                setTypewriterText((data.typewriterStrings || []).join("\n"));
                if (data.avatarPublicId) {
                    setSavedAvatarIds(new Set([data.avatarPublicId]));
                }
            } catch (err) {
                toast.error(err instanceof Error ? err.message : "Could not load site profile.");
            } finally {
                setLoading(false);
            }
        };
        void load();
    }, [toast]);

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
            if (!res.ok) throw new Error(data.error || "Failed to save profile.");

            setProfile(data);
            setSavedAvatarIds(data.avatarPublicId ? new Set([data.avatarPublicId]) : new Set());
            toast.success("Site profile updated successfully!");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to save profile.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="py-20 flex items-center justify-center text-slate-500 gap-2">
                <Loader2 className="w-5 h-5 animate-spin" /> Loading site profile...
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

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Site Profile</h1>
                <p className="text-sm text-slate-500 mt-1">
                    Update your hero bio, headline, typewriter roles, resume URL, avatar, and social links.
                </p>
            </div>

            <form
                onSubmit={handleSubmit}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-6"
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                            Display Name
                        </label>
                        <input
                            required
                            type="text"
                            value={profile.name}
                            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                            className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                            Contact Email
                        </label>
                        <input
                            type="email"
                            value={profile.email}
                            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                            className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Headline
                    </label>
                    <input
                        required
                        type="text"
                        value={profile.headline}
                        onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                        className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Typewriter Roles (one per line)
                    </label>
                    <textarea
                        value={typewriterText}
                        onChange={(e) => setTypewriterText(e.target.value)}
                        rows={3}
                        className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 font-mono focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Hero Bio
                    </label>
                    <textarea
                        required
                        value={profile.bio}
                        onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                        rows={4}
                        className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                        Beyond Code Intro Copy
                    </label>
                    <textarea
                        value={profile.galleryIntro}
                        onChange={(e) => setProfile({ ...profile, galleryIntro: e.target.value })}
                        rows={3}
                        className="w-full p-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
                    />
                </div>

                <CollapsibleSection title="Avatar & Resume" subtitle="Profile photo stored on Cloudinary & optional resume link" defaultOpen={false}>
                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                            Resume URL (optional)
                        </label>
                        <input
                            type="text"
                            value={profile.resumeUrl}
                            onChange={(e) => setProfile({ ...profile, resumeUrl: e.target.value })}
                            placeholder="https://drive.google.com/..."
                            className="w-full p-2.5 border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:outline-none"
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
                </CollapsibleSection>

                <CollapsibleSection
                    title="Social Links"
                    badge={`${profile.socialLinks.length} links`}
                    defaultOpen={false}
                >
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
                        {saving ? "Saving Profile..." : "Save Site Profile"}
                    </button>
                </div>
            </form>
        </div>
    );
}
