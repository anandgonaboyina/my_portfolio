import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";
import { FolderKanban, Cpu, Images, UserCircle2, Star, Database, Cloud, ArrowRight } from "lucide-react";
import { isUserAuthorizedAdmin } from "@/lib/auth";
import { getGalleryItems, getProjects, getSkills } from "@/lib/data";
import { isMongoConfigured } from "@/lib/mongodb";
import { ensureCloudinaryConfigured } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
    const user = await currentUser();
    if (!user || !isUserAuthorizedAdmin(user)) {
        return null;
    }

    const [projects, skills, gallery] = await Promise.all([
        getProjects(),
        getSkills(),
        getGalleryItems(),
    ]);
    const featuredCount = projects.filter((p) => p.featured).length;
    const mongoReady = isMongoConfigured();
    const cloudinaryReady = ensureCloudinaryConfigured();

    const stats = [
        { label: "Projects", value: projects.length, icon: FolderKanban, color: "bg-blue-50 text-blue-600", href: "/admin/project" },
        { label: "Featured", value: featuredCount, icon: Star, color: "bg-amber-50 text-amber-600", href: "/admin/project" },
        { label: "Tech Skills", value: skills.length, icon: Cpu, color: "bg-emerald-50 text-emerald-600", href: "/admin/skill" },
        { label: "Beyond Code", value: gallery.length, icon: Images, color: "bg-purple-50 text-purple-600", href: "/admin/gallery" },
    ];

    const quickLinks = [
        {
            href: "/admin/project",
            title: "Manage Projects",
            desc: "Case studies, multi-photo/video galleries, JSON import & reordering.",
            icon: FolderKanban,
            accent: "hover:border-blue-400",
            badge: "bg-blue-50 text-blue-600",
        },
        {
            href: "/admin/skill",
            title: "Tech Stack & Skills",
            desc: "Compact categorized skill chips with icon keys & JSON import.",
            icon: Cpu,
            accent: "hover:border-emerald-400",
            badge: "bg-emerald-50 text-emerald-600",
        },
        {
            href: "/admin/gallery",
            title: "Beyond Code Gallery",
            desc: "Hardware builds, desk setup, edits & videos with natural aspect ratios.",
            icon: Images,
            accent: "hover:border-purple-400",
            badge: "bg-purple-50 text-purple-600",
        },
        {
            href: "/admin/profile",
            title: "Site Content & Profile",
            desc: "Edit hero bio, badges, section headings, Beyond Code copy, footer & links.",
            icon: UserCircle2,
            accent: "hover:border-indigo-400",
            badge: "bg-indigo-50 text-indigo-600",
        },
    ];

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                        Dashboard Overview
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Manage your MongoDB Atlas content, Cloudinary media lifecycle, and case studies.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                            mongoReady
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                    >
                        <Database className="w-3.5 h-3.5" />
                        MongoDB: {mongoReady ? "Configured" : "Set MONGODB_URI"}
                    </span>
                    <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                            cloudinaryReady
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                    >
                        <Cloud className="w-3.5 h-3.5" />
                        Cloudinary: {cloudinaryReady ? "Configured" : "Set Keys"}
                    </span>
                </div>
            </div>

            {!mongoReady && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
                    <p className="font-bold">MongoDB Atlas URI not detected in environment.</p>
                    <p className="mt-1 text-amber-800">
                        Add <code className="font-mono font-bold">MONGODB_URI</code> to{" "}
                        <code className="font-mono">.env</code>, restart the server, and run{" "}
                        <code className="font-mono font-bold">npm run seed</code> to populate all your existing
                        projects, skills, profile, and gallery items.
                    </p>
                </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((s) => {
                    const Icon = s.icon;
                    return (
                        <Link
                            key={s.label}
                            href={s.href}
                            className="bg-white border border-slate-200 rounded-2xl p-5 hover:shadow-md transition flex items-center gap-4"
                        >
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${s.color}`}>
                                <Icon className="w-6 h-6" />
                            </div>
                            <div>
                                <div className="text-2xl font-extrabold text-slate-900 leading-none">{s.value}</div>
                                <div className="text-xs font-semibold text-slate-500 mt-1">{s.label}</div>
                            </div>
                        </Link>
                    );
                })}
            </div>

            {/* Quick Modules */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quickLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`bg-white border border-slate-200 rounded-2xl p-5 flex items-start gap-4 hover:shadow-md transition group ${item.accent}`}
                        >
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${item.badge}`}>
                                <Icon className="w-6 h-6" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                    <h2 className="font-bold text-slate-900 text-lg">{item.title}</h2>
                                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-1 transition-all flex-shrink-0" />
                                </div>
                                <p className="text-sm text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
                            </div>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
