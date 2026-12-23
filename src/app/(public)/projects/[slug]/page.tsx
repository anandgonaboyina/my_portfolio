import { notFound } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
    ArrowLeft,
    ExternalLink,
    Star,
    Target,
    Lightbulb,
    Layers,
    AlertTriangle,
    Trophy,
} from "lucide-react";
import { getProjectBySlug } from "@/lib/data";
import ProjectMediaViewer from "@/components/ProjectMediaViewer";

export const dynamic = "force-dynamic";

export default async function ProjectCaseStudy({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const project = await getProjectBySlug(slug);

    if (!project) {
        notFound();
    }

    const problemSolutionSections = [
        { key: "problem", title: "Problem", content: project.caseStudy?.problem, icon: Target, accent: "text-rose-600 bg-rose-50" },
        { key: "solution", title: "Solution", content: project.caseStudy?.solution, icon: Lightbulb, accent: "text-amber-600 bg-amber-50" },
    ].filter((s) => Boolean(s.content && s.content.trim()));

    const fullWidthSections = [
        { key: "architecture", title: "Architecture & Stack", content: project.caseStudy?.architecture, icon: Layers, accent: "text-blue-600 bg-blue-50" },
        { key: "challenges", title: "Challenges", content: project.caseStudy?.challenges, icon: AlertTriangle, accent: "text-purple-600 bg-purple-50" },
        { key: "outcomes", title: "Outcomes", content: project.caseStudy?.outcomes, icon: Trophy, accent: "text-emerald-600 bg-emerald-50" },
    ].filter((s) => Boolean(s.content && s.content.trim()));

    const markdownBody = project.caseStudy?.markdown?.trim();

    return (
        <div className="bg-gray-50 min-h-screen text-gray-900 pb-14 overflow-x-clip">
            {/* Compact Header: full desktop width with inline badges & buttons */}
            <header className="bg-white border-b border-gray-200 py-5 sm:py-7">
                <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href="/projects"
                                className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-blue-600 transition"
                            >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                Projects
                            </Link>
                            <span className="text-gray-300">•</span>
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-[11px] font-bold">
                                {project.category}
                            </span>
                            {project.featured && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold inline-flex items-center gap-1">
                                    <Star className="w-3 h-3 fill-current" /> Featured
                                </span>
                            )}
                        </div>

                        {/* Inline side-by-side buttons on mobile & desktop */}
                        <div className="flex flex-row items-center gap-2">
                            {project.liveUrl && (
                                <a
                                    href={project.liveUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center gap-1.5 bg-blue-600 text-white px-3.5 sm:px-5 py-2 rounded-xl font-bold text-xs sm:text-sm hover:bg-blue-700 transition whitespace-nowrap"
                                >
                                    Live App
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                            )}
                            {project.repoUrl && (
                                <a
                                    href={project.repoUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center gap-1.5 bg-gray-900 text-white px-3.5 sm:px-5 py-2 rounded-xl font-bold text-xs sm:text-sm hover:bg-gray-800 transition whitespace-nowrap"
                                >
                                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                                        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                                    </svg>
                                    Source
                                </a>
                            )}
                        </div>
                    </div>

                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-gray-900 leading-tight">
                        {project.title}
                    </h1>
                    <p className="text-xs sm:text-sm lg:text-base text-gray-600 leading-relaxed max-w-4xl">
                        {project.summary}
                    </p>

                    {project.techStack.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {project.techStack.map((tech) => (
                                <span
                                    key={tech}
                                    className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold"
                                >
                                    {tech}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </header>

            {/* Full-Width Side-by-Side Desktop Body: Left Sticky Media + Right Expanded Case Study */}
            <main className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 mt-6 sm:mt-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-10 items-start">
                    {/* Left Column: Sticky Media pinned to the left */}
                    {project.media && project.media.length > 0 && (
                        <div className="lg:col-span-4 xl:col-span-4 lg:sticky lg:top-24">
                            <ProjectMediaViewer media={project.media} projectTitle={project.title} />
                        </div>
                    )}

                    {/* Right Column: Case Study content taking full remaining width */}
                    <div
                        className={`${
                            project.media && project.media.length > 0
                                ? "lg:col-span-8 xl:col-span-8"
                                : "lg:col-span-12"
                        } space-y-6`}
                    >
                        {problemSolutionSections.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {problemSolutionSections.map((sec) => {
                                    const Icon = sec.icon;
                                    const isOnlyOne = problemSolutionSections.length === 1;
                                    return (
                                        <section
                                            key={sec.key}
                                            className={`bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm space-y-2.5 ${
                                                isOnlyOne ? "md:col-span-2" : ""
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <span
                                                    className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${sec.accent}`}
                                                >
                                                    <Icon className="w-4 h-4" />
                                                </span>
                                                <h2 className="text-sm sm:text-base font-bold text-gray-900">
                                                    {sec.title}
                                                </h2>
                                            </div>
                                            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap text-xs sm:text-sm">
                                                {sec.content}
                                            </p>
                                        </section>
                                    );
                                })}
                            </div>
                        )}

                        {fullWidthSections.map((sec) => {
                            const Icon = sec.icon;
                            return (
                                <section
                                    key={sec.key}
                                    className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm space-y-2.5"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span
                                            className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${sec.accent}`}
                                        >
                                            <Icon className="w-4 h-4" />
                                        </span>
                                        <h2 className="text-sm sm:text-base font-bold text-gray-900">
                                            {sec.title}
                                        </h2>
                                    </div>
                                    <p className="text-gray-700 leading-relaxed whitespace-pre-wrap text-xs sm:text-sm">
                                        {sec.content}
                                    </p>
                                </section>
                            );
                        })}

                        {markdownBody && (
                            <article className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-7 shadow-sm">
                                <h2 className="text-lg sm:text-xl font-bold mb-4 text-gray-900 border-l-4 border-blue-600 pl-3">
                                    Technical Deep Dive
                                </h2>
                                <div className="space-y-3 text-gray-700 leading-relaxed text-xs sm:text-sm [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-5 [&_h3]:text-base [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:font-mono [&_code]:text-xs [&_pre]:p-3.5 [&_pre]:rounded-xl [&_pre]:bg-slate-950 [&_pre]:text-slate-100 [&_pre]:overflow-x-auto [&_a]:text-blue-600 [&_a]:underline">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                        {markdownBody}
                                    </ReactMarkdown>
                                </div>
                            </article>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
