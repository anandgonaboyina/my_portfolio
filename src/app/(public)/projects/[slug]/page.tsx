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

    const structuredSections = [
        { key: "problem", title: "The Problem", content: project.caseStudy?.problem, icon: Target, accent: "border-rose-500 text-rose-600 bg-rose-50" },
        { key: "solution", title: "The Solution", content: project.caseStudy?.solution, icon: Lightbulb, accent: "border-amber-500 text-amber-600 bg-amber-50" },
        { key: "architecture", title: "Architecture & Stack", content: project.caseStudy?.architecture, icon: Layers, accent: "border-blue-500 text-blue-600 bg-blue-50" },
        { key: "challenges", title: "Challenges & Trade-offs", content: project.caseStudy?.challenges, icon: AlertTriangle, accent: "border-purple-500 text-purple-600 bg-purple-50" },
        { key: "outcomes", title: "Outcomes & Impact", content: project.caseStudy?.outcomes, icon: Trophy, accent: "border-emerald-500 text-emerald-600 bg-emerald-50" },
    ].filter((s) => Boolean(s.content && s.content.trim()));

    const markdownBody = project.caseStudy?.markdown?.trim();

    return (
        <div className="bg-gray-50 min-h-screen text-gray-900 pb-24 overflow-x-clip">
            {/* Hero Header */}
            <header className="bg-white border-b border-gray-200 pt-7 pb-8 sm:pt-12 sm:pb-12 px-4 sm:px-6 lg:px-8">
                <div className="max-w-4xl mx-auto space-y-3.5 sm:space-y-5">
                    <Link
                        href="/projects"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-blue-600 transition"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to all projects
                    </Link>

                    <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-xs font-bold">
                            {project.category}
                        </span>
                        {project.featured && (
                            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold inline-flex items-center gap-1">
                                <Star className="w-3.5 h-3.5 fill-current" /> Featured
                            </span>
                        )}
                    </div>

                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900 leading-tight">
                        {project.title}
                    </h1>
                    <p className="text-base sm:text-lg md:text-xl text-gray-600 leading-relaxed max-w-3xl">
                        {project.summary}
                    </p>

                    {project.techStack.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                            {project.techStack.map((tech) => (
                                <span
                                    key={tech}
                                    className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold"
                                >
                                    {tech}
                                </span>
                            ))}
                        </div>
                    )}

                    <div className="flex flex-wrap gap-3 pt-2">
                        {project.liveUrl && (
                            <a
                                href={project.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-7 py-3 rounded-xl font-bold text-sm hover:bg-blue-700 hover:shadow-lg hover:-translate-y-0.5 transition-all"
                            >
                                Visit Live Application
                                <ExternalLink className="w-4 h-4" />
                            </a>
                        )}
                        {project.repoUrl && (
                            <a
                                href={project.repoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-2 bg-gray-900 text-white px-7 py-3 rounded-xl font-bold text-sm hover:bg-gray-800 hover:shadow-lg hover:-translate-y-0.5 transition-all"
                            >
                                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                                </svg>
                                View Source Code
                            </a>
                        )}
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-10">
                {/* Media Carousel & Video Player */}
                {project.media && project.media.length > 0 && (
                    <ProjectMediaViewer media={project.media} projectTitle={project.title} />
                )}

                {/* Structured Case Study Sections */}
                {structuredSections.length > 0 && (
                    <div className="space-y-5">
                        {structuredSections.map((sec) => {
                            const Icon = sec.icon;
                            return (
                                <section
                                    key={sec.key}
                                    className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-7 shadow-sm space-y-3"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${sec.accent}`}>
                                            <Icon className="w-5 h-5" />
                                        </span>
                                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                                            {sec.title}
                                        </h2>
                                    </div>
                                    <p className="text-gray-700 leading-relaxed whitespace-pre-wrap text-sm sm:text-base">
                                        {sec.content}
                                    </p>
                                </section>
                            );
                        })}
                    </div>
                )}

                {/* Freeform Markdown Case Study Body */}
                {markdownBody && (
                    <article className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
                        <h2 className="text-2xl font-bold mb-5 text-gray-900 border-l-4 border-blue-600 pl-4">
                            Technical Deep Dive
                        </h2>
                        <div className="space-y-4 text-gray-700 leading-relaxed text-sm sm:text-base [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-6 [&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:font-mono [&_code]:text-xs [&_pre]:p-4 [&_pre]:rounded-xl [&_pre]:bg-slate-950 [&_pre]:text-slate-100 [&_pre]:overflow-x-auto [&_a]:text-blue-600 [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-blue-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-gray-600">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {markdownBody}
                            </ReactMarkdown>
                        </div>
                    </article>
                )}
            </main>
        </div>
    );
}
