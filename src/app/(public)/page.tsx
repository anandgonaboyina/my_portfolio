import Link from "next/link";
import { FadeIn, Typewriter } from "@/components/HomeAnimations";
import ProjectCard from "@/components/projectCard";
import TechStackSection from "@/components/TechStackSection";
import BeyondCodeGallery from "@/components/BeyondCodeGallery";
import { SocialIcon } from "@/components/SocialIcons";
import { getGalleryItems, getProjects, getSiteProfile, getSkills } from "@/lib/data";
import {
    HERO_AVATAR_TRANSFORM,
    HERO_BANNER_TRANSFORM,
    optimizeCloudinaryUrl,
} from "@/lib/cloudinary-url";
import { BookOpen, FileText, MapPin } from "lucide-react";

export const revalidate = 3600;

export default async function HomePage() {
    const [profile, skills, allProjects, galleryItems] = await Promise.all([
        getSiteProfile(),
        getSkills(),
        getProjects(),
        getGalleryItems(),
    ]);

    const optimizedBannerUrl = optimizeCloudinaryUrl(
        profile.heroBannerUrl,
        HERO_BANNER_TRANSFORM
    );
    const optimizedAvatarUrl = optimizeCloudinaryUrl(
        profile.avatarUrl || "/profile.jpeg",
        HERO_AVATAR_TRANSFORM
    );

    const featured = allProjects.filter((p) => p.featured);
    const homeProjects = (featured.length > 0 ? featured : allProjects).slice(0, 6);

    const pinnedGallery = galleryItems.filter((g) => g.pinned);
    const homeGallery = (pinnedGallery.length > 0 ? pinnedGallery : galleryItems).slice(0, 6);

    return (
        <div className="relative min-h-screen bg-white text-slate-900 font-sans overflow-x-clip">
            {/* Compact Light Hero (+ Targeted Left-to-Right Dark Scrim strictly behind Hero Text) */}
            <section
                id="hero"
                className="scroll-mt-20 relative overflow-hidden bg-white"
            >
                {optimizedBannerUrl && (
                    <div className="hidden lg:block absolute inset-0 z-0 pointer-events-none overflow-hidden">
                        <img
                            src={optimizedBannerUrl}
                            alt=""
                            aria-hidden="true"
                            fetchPriority="high"
                            decoding="sync"
                            className="w-full h-full object-cover object-center pointer-events-none select-none"
                        />
                        {/* Targeted left-to-right dark gradient scrim strictly behind the hero text */}
                        <div
                            className="absolute inset-0"
                            style={{
                                background:
                                    "linear-gradient(90deg, rgba(2, 6, 23, 0.88) 0%, rgba(2, 6, 23, 0.65) 35%, rgba(2, 6, 23, 0.25) 65%, rgba(255, 255, 255, 0) 100%)",
                            }}
                        />
                        {/* Clean bottom feather strictly on the background layer dissolving into #tech-stack */}
                        <div
                            className="absolute inset-x-0 bottom-0 h-28"
                            style={{
                                background:
                                    "linear-gradient(to bottom, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.65) 65%, #ffffff 100%)",
                            }}
                        />
                    </div>
                )}

                <div
                    className={`relative flex flex-col justify-center max-w-7xl mx-auto px-4 sm:px-6 pt-0 pb-7 z-10 ${
                        profile.heroBannerUrl ? "lg:pt-16 lg:pb-24" : "lg:py-16"
                    }`}
                >
                    {!profile.heroBannerUrl && (
                        <>
                            <div className="hero-blob w-52 h-52 sm:w-72 sm:h-72 lg:w-96 lg:h-96 bg-blue-400/20 top-4 left-4" />
                            <div
                                className="hero-blob w-48 h-48 sm:w-64 sm:h-64 lg:w-80 lg:h-80 bg-purple-400/20 bottom-4 right-4"
                                style={{ animationDelay: "2s" }}
                            />
                        </>
                    )}

                    <div className="relative z-10 flex flex-col-reverse lg:flex-row items-center gap-0 lg:gap-16">
                        <div className="flex-1 min-w-0 -mt-10 lg:mt-0 relative z-20 space-y-3.5 sm:space-y-4 text-center lg:text-left">
                            {(profile.availabilityBadge || profile.location) && (
                                <FadeIn delay={20}>
                                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                                        {profile.availabilityBadge && (
                                            <span
                                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold ${
                                                    profile.heroBannerUrl
                                                        ? "bg-emerald-50 border-emerald-200 text-emerald-700 lg:bg-emerald-950/70 lg:border-emerald-400/40 lg:text-emerald-200"
                                                        : "bg-emerald-50 border-emerald-200 text-emerald-700"
                                                }`}
                                            >
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 lg:bg-emerald-400 animate-pulse" />
                                                {profile.availabilityBadge}
                                            </span>
                                        )}
                                        {profile.location && (
                                            <span
                                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${
                                                    profile.heroBannerUrl
                                                        ? "bg-white border-slate-200 text-slate-600 lg:bg-slate-950/60 lg:border-white/25 lg:text-slate-100"
                                                        : "bg-white/90 border-slate-200 text-slate-600"
                                                }`}
                                            >
                                                <MapPin
                                                    className={`w-3 h-3 ${
                                                        profile.heroBannerUrl
                                                            ? "text-blue-500 lg:text-sky-300"
                                                            : "text-blue-500"
                                                    }`}
                                                />
                                                {profile.location}
                                            </span>
                                        )}
                                    </div>
                                </FadeIn>
                            )}

                            <FadeIn delay={60}>
                                <h1
                                    className={`text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] ${
                                        profile.heroBannerUrl
                                            ? "text-slate-900 lg:text-white lg:drop-shadow-[0_2px_10px_rgba(2,6,23,0.45)]"
                                            : "text-slate-900"
                                    }`}
                                >
                                    Hi, I&apos;m{" "}
                                    <span
                                        className={`text-transparent bg-clip-text bg-gradient-to-r ${
                                            profile.heroBannerUrl
                                                ? "from-blue-600 to-purple-600 lg:from-sky-300 lg:to-violet-300"
                                                : "from-blue-600 to-purple-600"
                                        }`}
                                    >
                                        {profile.name}.
                                    </span>
                                </h1>
                            </FadeIn>

                            <FadeIn delay={140}>
                                <h2
                                    className={`text-base sm:text-2xl lg:text-3xl font-semibold min-h-7 sm:min-h-9 ${
                                        profile.heroBannerUrl
                                            ? "text-slate-700 lg:text-slate-100"
                                            : "text-slate-700"
                                    }`}
                                >
                                    <Typewriter
                                        strings={
                                            profile.typewriterStrings.length > 0
                                                ? profile.typewriterStrings
                                                : [profile.headline]
                                        }
                                    />
                                </h2>
                            </FadeIn>

                            <FadeIn delay={220}>
                                <p
                                    className={`text-sm sm:text-base lg:text-lg leading-relaxed max-w-2xl mx-auto lg:mx-0 ${
                                        profile.heroBannerUrl
                                            ? "text-slate-600 lg:text-slate-200"
                                            : "text-slate-600"
                                    }`}
                                >
                                    {profile.bio}
                                </p>
                            </FadeIn>

                            <FadeIn delay={300} className="flex flex-col gap-3.5 sm:gap-4 pt-1">
                                <div className="flex flex-wrap gap-2 sm:gap-3 justify-center lg:justify-start">
                                    <Link
                                        href="/projects"
                                        className={`group relative inline-flex items-center justify-center px-4 py-2.5 sm:px-6 sm:py-3 text-xs sm:text-sm font-bold text-white rounded-full overflow-hidden transition-all hover:scale-[1.03] shadow-md ${
                                            profile.heroBannerUrl
                                                ? "bg-slate-900 lg:bg-blue-600 lg:hover:bg-blue-500"
                                                : "bg-slate-900 hover:shadow-[0_0_20px_rgba(37,99,235,0.3)]"
                                        }`}
                                    >
                                        <span className="absolute inset-0 w-full h-full bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out" />
                                        <span className="relative flex items-center justify-center gap-1.5 whitespace-nowrap">
                                            View Works
                                            <svg
                                                className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-0.5 transition-transform"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth="2"
                                                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                                                />
                                            </svg>
                                        </span>
                                    </Link>

                                    {profile.email && (
                                        <a
                                            href={`mailto:${profile.email}`}
                                            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:px-6 sm:py-3 text-xs sm:text-sm font-bold border rounded-full transition-all shadow-sm ${
                                                profile.heroBannerUrl
                                                    ? "text-slate-700 bg-white border-slate-200 hover:bg-slate-50 lg:text-white lg:bg-slate-950/65 lg:border-white/30 lg:hover:bg-slate-900/85"
                                                    : "text-slate-700 bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300"
                                            }`}
                                        >
                                            Hire Me
                                            <svg
                                                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                                                    profile.heroBannerUrl
                                                        ? "text-blue-600 lg:text-sky-300"
                                                        : "text-blue-600"
                                                }`}
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth="2"
                                                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                                                />
                                            </svg>
                                        </a>
                                    )}

                                    {profile.resumeUrl && (
                                        <a
                                            href={profile.resumeUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-bold border rounded-full transition-all ${
                                                profile.heroBannerUrl
                                                    ? "text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100 lg:text-sky-100 lg:bg-sky-950/70 lg:border-sky-300/40 lg:hover:bg-sky-900/80"
                                                    : "text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100"
                                            }`}
                                        >
                                            <FileText className="w-3.5 h-3.5" />
                                            Resume
                                        </a>
                                    )}

                                    {profile.resourcesVisibility !== "hidden" && (
                                        <Link
                                            href="/resources"
                                            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-bold border rounded-full transition-all ${
                                                profile.heroBannerUrl
                                                    ? "text-indigo-700 bg-indigo-50 border-indigo-200 hover:bg-indigo-100 lg:text-violet-100 lg:bg-violet-950/70 lg:border-violet-300/40 lg:hover:bg-violet-900/80"
                                                    : "text-indigo-700 bg-indigo-50 border-indigo-200 hover:bg-indigo-100"
                                            }`}
                                        >
                                            <BookOpen className="w-3.5 h-3.5" />
                                            Resources
                                            {profile.resourcesVisibility === "coming_soon" && (
                                                <span className="px-1.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[9px] font-extrabold leading-none">
                                                    Soon
                                                </span>
                                            )}
                                        </Link>
                                    )}
                                </div>

                                {profile.socialLinks.length > 0 && (
                                    <div className="flex items-center justify-center lg:justify-start gap-2.5">
                                        <span
                                            className={`font-bold text-[11px] uppercase tracking-wider hidden sm:block ${
                                                profile.heroBannerUrl
                                                    ? "text-slate-500 lg:text-slate-200"
                                                    : "text-slate-500"
                                            }`}
                                        >
                                            Connect:
                                        </span>
                                        <div className="flex items-center gap-2">
                                            {profile.socialLinks.map((link) => (
                                                <a
                                                    key={`${link.platform}-${link.url}`}
                                                    href={link.url}
                                                    target={link.url.startsWith("mailto:") ? undefined : "_blank"}
                                                    rel={link.url.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                                                    title={link.label}
                                                    aria-label={link.label}
                                                    className={`p-2 border rounded-full transition shadow-sm ${
                                                        profile.heroBannerUrl
                                                            ? "border-slate-200 text-slate-600 bg-white hover:text-blue-600 hover:border-blue-300 lg:border-white/25 lg:bg-slate-950/60 lg:text-white lg:hover:bg-slate-900/85 lg:hover:border-white/45"
                                                            : "border-slate-200 text-slate-600 bg-white/90 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50"
                                                    }`}
                                                >
                                                    <SocialIcon platform={link.platform} />
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </FadeIn>
                        </div>

                        {/* Seamless full-bleed submerged portrait on MOBILE;
                            classic circular avatar with glowing ring on DESKTOP */}
                        <FadeIn
                            delay={100}
                            direction="none"
                            className="flex-shrink-0 relative w-[calc(100%+2rem)] -mx-4 sm:w-[calc(100%+3rem)] sm:-mx-6 lg:w-auto lg:mx-0"
                        >
                            {/* Mobile: edge-to-edge frameless photo melting into #ffffff */}
                            <div className="lg:hidden relative w-full aspect-[4/3.6] sm:aspect-[16/10] overflow-hidden">
                                <img
                                    src={optimizedAvatarUrl}
                                    alt={`${profile.name} Profile`}
                                    fetchPriority="high"
                                    decoding="sync"
                                    className="w-full h-full object-cover object-[50%_20%]"
                                />
                                {/* Top feather into navbar */}
                                <div className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-white/40 to-transparent" />
                                {/* Seamless bottom fade into white hero background */}
                                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-white via-white/75 to-transparent" />
                            </div>

                            {/* Desktop: clean circular avatar with subtle light ring */}
                            <div className="hidden lg:block w-80 h-80 relative z-10">
                                <div className="absolute inset-0 rounded-full border-2 border-blue-400/50 avatar-ring" />
                                <div className="absolute inset-3.5 rounded-full overflow-hidden border-4 border-white shadow-2xl avatar-pulse bg-slate-100">
                                    <img
                                        src={optimizedAvatarUrl}
                                        alt={`${profile.name} Profile`}
                                        fetchPriority="high"
                                        decoding="sync"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            </div>
                        </FadeIn>
                    </div>
                </div>
            </section>

            {/* Compact Tech Stack Section (seamless white continuation below hero) */}
            <section
                id="tech-stack"
                className="scroll-mt-16 relative bg-white pt-6 sm:pt-8 lg:pt-6 pb-8 sm:pb-12 lg:pb-14 border-b border-slate-200/70 z-20"
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-20">
                    <FadeIn>
                        <div className="text-center mb-5 sm:mb-8">
                            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mb-2">
                                {profile.sections.skillsHeading}
                            </h2>
                            <div className="h-1 w-16 sm:w-20 bg-blue-600 mx-auto rounded-full" />
                            {profile.sections.skillsSubtitle && (
                                <p className="text-slate-600 text-xs sm:text-sm max-w-2xl mx-auto mt-2.5 leading-relaxed">
                                    {profile.sections.skillsSubtitle}
                                </p>
                            )}
                        </div>
                    </FadeIn>

                    <TechStackSection skills={skills} />
                </div>
            </section>

            {/* Side-by-Side on Desktop: Featured Projects + Beyond Code Gallery */}
            <section className="relative bg-slate-50/70 py-8 sm:py-12 lg:py-14 z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
                    {/* Featured Projects (grid, no horizontal scrolling) */}
                    <div id="projects" className="scroll-mt-20 lg:col-span-6 space-y-5">
                        <FadeIn>
                            <div className="flex flex-wrap items-end justify-between gap-2">
                                <div>
                                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1.5">
                                        {profile.sections.projectsHeading}
                                    </h2>
                                    <div className="h-1 w-16 bg-blue-600 rounded-full" />
                                </div>
                                <Link
                                    href="/projects"
                                    className="text-xs sm:text-sm text-blue-600 font-bold hover:text-blue-800 transition-colors whitespace-nowrap"
                                >
                                    View All &rarr;
                                </Link>
                            </div>
                        </FadeIn>

                        {homeProjects.length === 0 ? (
                            <p className="text-slate-500 text-sm">No projects added yet.</p>
                        ) : (
                            <div className="columns-2 gap-2.5 sm:gap-4">
                                {homeProjects.map((project) => (
                                    <ProjectCard key={project.id} project={project} />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Beyond Code Masonry Gallery (side-by-side on desktop) */}
                    <div id="beyond-code" className="scroll-mt-20 lg:col-span-6 space-y-5">
                        <FadeIn>
                            <div className="space-y-2.5">
                                <div className="flex flex-wrap items-end justify-between gap-2">
                                    <div>
                                        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1.5">
                                            {profile.sections.galleryHeading}
                                        </h2>
                                        <div className="h-1 w-16 bg-blue-600 rounded-full" />
                                    </div>
                                    <Link
                                        href="/gallery"
                                        className="text-xs sm:text-sm text-blue-600 font-bold hover:text-blue-800 transition-colors whitespace-nowrap"
                                    >
                                        View All &rarr;
                                    </Link>
                                </div>
                                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                                    {profile.sections.gallerySubtitle || profile.galleryIntro}
                                </p>
                            </div>
                        </FadeIn>

                        <BeyondCodeGallery items={homeGallery} compact />
                    </div>
                </div>
            </section>
        </div>
    );
}
