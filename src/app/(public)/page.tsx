import Link from "next/link";
import { FadeIn, Typewriter } from "@/components/HomeAnimations";
import ProjectCard from "@/components/projectCard";
import AutoSlider from "@/components/AutoSlider";
import TechStackSection from "@/components/TechStackSection";
import BeyondCodeGallery from "@/components/BeyondCodeGallery";
import { SocialIcon } from "@/components/SocialIcons";
import { getGalleryItems, getProjects, getSiteProfile, getSkills } from "@/lib/data";
import { FileText } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
    const [profile, skills, allProjects, galleryItems] = await Promise.all([
        getSiteProfile(),
        getSkills(),
        getProjects(),
        getGalleryItems(),
    ]);

    const featured = allProjects.filter((p) => p.featured);
    const homeProjects = (featured.length > 0 ? featured : allProjects).slice(0, 6);

    return (
        <div className="relative min-h-screen bg-gradient-to-br from-indigo-50 via-white to-blue-50 text-[var(--foreground)] font-sans overflow-x-clip pb-20">
            {/* Compact Mobile-First Hero */}
            <section className="relative flex flex-col justify-center max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-16">
                <div className="hero-blob w-52 h-52 sm:w-72 sm:h-72 lg:w-96 lg:h-96 bg-blue-400/20 top-4 left-4" />
                <div
                    className="hero-blob w-48 h-48 sm:w-64 sm:h-64 lg:w-80 lg:h-80 bg-purple-400/20 bottom-4 right-4"
                    style={{ animationDelay: "2s" }}
                />

                <div className="relative z-10 flex flex-col-reverse lg:flex-row items-center gap-5 sm:gap-8 lg:gap-16">
                    <div className="flex-1 min-w-0 space-y-3.5 sm:space-y-5 text-center lg:text-left">
                        <FadeIn delay={60}>
                            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
                                Hi, I&apos;m{" "}
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
                                    {profile.name}.
                                </span>
                            </h1>
                        </FadeIn>

                        <FadeIn delay={140}>
                            <h2 className="text-base sm:text-2xl lg:text-3xl font-semibold text-gray-700 min-h-7 sm:min-h-9">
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
                            <p className="text-sm sm:text-base lg:text-lg text-gray-600 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                                {profile.bio}
                            </p>
                        </FadeIn>

                        <FadeIn delay={300} className="flex flex-col gap-3.5 sm:gap-4 pt-1">
                            <div className="flex flex-wrap gap-2.5 sm:gap-3 justify-center lg:justify-start">
                                <Link
                                    href="/projects"
                                    className="group relative inline-flex items-center justify-center px-4 py-2.5 sm:px-6 sm:py-3 text-xs sm:text-sm font-bold text-white bg-gray-900 rounded-full overflow-hidden transition-all hover:scale-[1.03] hover:shadow-[0_0_20px_rgba(37,99,235,0.35)]"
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
                                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:px-6 sm:py-3 text-xs sm:text-sm font-bold text-gray-700 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-full transition-all hover:bg-white hover:border-gray-300 shadow-sm"
                                    >
                                        Hire Me
                                        <svg
                                            className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600"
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
                                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-full hover:bg-blue-100 transition-all"
                                    >
                                        <FileText className="w-3.5 h-3.5" />
                                        Resume
                                    </a>
                                )}
                            </div>

                            {profile.socialLinks.length > 0 && (
                                <div className="flex items-center justify-center lg:justify-start gap-2.5">
                                    <span className="text-gray-500 font-bold text-[11px] uppercase tracking-wider hidden sm:block">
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
                                                className="p-2 border border-gray-200 rounded-full text-gray-600 bg-white/85 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition shadow-sm"
                                            >
                                                <SocialIcon platform={link.platform} />
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </FadeIn>
                    </div>

                    {/* Compact avatar on mobile, gracefully scaled on desktop */}
                    <FadeIn delay={120} direction="left" className="flex-shrink-0 relative">
                        <div className="w-24 h-24 sm:w-32 sm:h-32 md:w-52 md:h-52 lg:w-80 lg:h-80 relative z-10">
                            <div className="absolute inset-0 rounded-full border-2 border-blue-400/50 avatar-ring" />
                            <div className="absolute inset-1.5 sm:inset-2.5 lg:inset-3.5 rounded-full overflow-hidden border-2 sm:border-4 border-white shadow-xl avatar-pulse bg-gray-200">
                                <img
                                    src={profile.avatarUrl || "/profile.jpeg"}
                                    alt={`${profile.name} Profile`}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        </div>
                    </FadeIn>
                </div>
            </section>

            {/* Compact Tech Stack Section */}
            <section className="relative bg-white py-8 sm:py-12 lg:py-14 border-y border-gray-100 z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                    <FadeIn>
                        <div className="text-center mb-5 sm:mb-8">
                            <h2 className="text-2xl sm:text-4xl font-extrabold mb-2">My Tech Stack</h2>
                            <div className="h-1 w-16 sm:w-20 bg-blue-600 mx-auto rounded-full" />
                        </div>
                    </FadeIn>

                    <TechStackSection skills={skills} />
                </div>
            </section>

            {/* Featured Projects Section */}
            <section className="relative bg-gray-50 py-8 sm:py-12 lg:py-14 z-10 border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                    <FadeIn>
                        <div className="mb-5 sm:mb-7 flex flex-col sm:flex-row justify-between items-center sm:items-end gap-2 sm:gap-4 text-center sm:text-left">
                            <div>
                                <h2 className="text-2xl sm:text-4xl font-extrabold mb-2">
                                    Featured Projects
                                </h2>
                                <div className="h-1 w-16 sm:w-20 bg-blue-600 mx-auto sm:mx-0 rounded-full" />
                            </div>
                            <Link
                                href="/projects"
                                className="text-sm text-blue-600 font-bold hover:text-blue-800 transition-colors"
                            >
                                View All Projects &rarr;
                            </Link>
                        </div>
                    </FadeIn>

                    <div className="-mx-4 px-4 sm:mx-0 sm:px-0">
                        {homeProjects.length === 0 ? (
                            <p className="text-gray-400 text-sm">No projects added yet.</p>
                        ) : (
                            <AutoSlider interval={4500}>
                                {homeProjects.map((project) => (
                                    <div
                                        key={project.id}
                                        className="snap-center w-[82vw] max-w-[340px] sm:w-[320px] md:w-[360px] flex-shrink-0 flex"
                                    >
                                        <ProjectCard project={project} />
                                    </div>
                                ))}
                            </AutoSlider>
                        )}
                    </div>
                </div>
            </section>

            {/* Beyond Code Masonry Gallery */}
            <section
                id="beyond-code"
                className="relative max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-14 z-10"
            >
                <FadeIn>
                    <div className="text-center mb-6 sm:mb-8">
                        <h2 className="text-2xl sm:text-4xl font-extrabold mb-2">
                            Beyond Code
                        </h2>
                        <div className="h-1 w-16 sm:w-20 bg-blue-600 mx-auto rounded-full mb-3 sm:mb-4" />
                        <p className="text-gray-600 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                            {profile.galleryIntro}
                        </p>
                    </div>
                </FadeIn>

                <BeyondCodeGallery items={galleryItems} />
            </section>
        </div>
    );
}
