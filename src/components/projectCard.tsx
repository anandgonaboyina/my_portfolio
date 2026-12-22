import Link from "next/link";
import { ArrowUpRight, ExternalLink, Film, Star } from "lucide-react";
import type { ProjectDTO } from "@/lib/types";

export default function ProjectCard({ project }: { project: ProjectDTO }) {
    const cover =
        project.media?.find((m) => m.isCover) ||
        project.media?.[0];
    const hasVideo = project.media?.some((m) => m.resourceType === "video");
    const visibleTech = (project.techStack || []).slice(0, 4);
    const extraTechCount = Math.max(0, (project.techStack || []).length - visibleTech.length);

    return (
        <article className="project-card bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm flex flex-col h-full group w-full min-w-0">
            {/* Cover Image or Video Preview */}
            <Link
                href={`/projects/${project.slug}`}
                className="block h-40 sm:h-48 w-full overflow-hidden relative bg-slate-900"
            >
                {cover ? (
                    cover.resourceType === "video" ? (
                        <video
                            src={cover.url}
                            muted
                            loop
                            playsInline
                            autoPlay
                            preload="metadata"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                    ) : (
                        <img
                            src={cover.url}
                            alt={project.title}
                            loading="lazy"
                            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                        />
                    )
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-600/20 via-indigo-600/20 to-purple-600/20 flex items-center justify-center text-slate-500 text-xs font-semibold px-3 text-center">
                        {project.title}
                    </div>
                )}

                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
                    <span className="px-2 py-0.5 rounded-full bg-slate-950/70 text-white text-[10px] font-semibold backdrop-blur-sm truncate">
                        {project.category || "Project"}
                    </span>
                    <div className="flex items-center gap-1 flex-shrink-0">
                        {hasVideo && (
                            <span className="px-2 py-0.5 rounded-full bg-purple-600/90 text-white text-[10px] font-bold inline-flex items-center gap-1 backdrop-blur-sm">
                                <Film className="w-3 h-3" /> Demo
                            </span>
                        )}
                        {project.featured && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-400/95 text-slate-950 text-[10px] font-bold inline-flex items-center gap-0.5">
                                <Star className="w-2.5 h-2.5 fill-current" /> Featured
                            </span>
                        )}
                    </div>
                </div>
            </Link>

            {/* Compact Content Area */}
            <div className="p-3.5 sm:p-4 flex flex-col flex-grow gap-2.5">
                <div>
                    <Link href={`/projects/${project.slug}`}>
                        <h3 className="text-base sm:text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors leading-snug line-clamp-2">
                            {project.title}
                        </h3>
                    </Link>
                    <p className="text-gray-600 text-xs sm:text-sm mt-1 line-clamp-2 leading-relaxed">
                        {project.summary}
                    </p>
                </div>

                {visibleTech.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                        {visibleTech.map((tech) => (
                            <span
                                key={tech}
                                className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-[10px] font-semibold"
                            >
                                {tech}
                            </span>
                        ))}
                        {extraTechCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-semibold">
                                +{extraTechCount}
                            </span>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-1 gap-1.5 mt-auto pt-1">
                    <Link
                        href={`/projects/${project.slug}`}
                        className="w-full text-center bg-blue-50 text-blue-700 font-semibold py-2 rounded-xl hover:bg-blue-600 hover:text-white transition-colors text-xs sm:text-sm inline-flex items-center justify-center gap-1"
                    >
                        Read Case Study
                        <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>

                    <div className="grid grid-cols-2 gap-1.5">
                        {project.liveUrl ? (
                            <a
                                href={project.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full text-center bg-gray-900 text-white font-semibold py-1.5 rounded-xl hover:bg-gray-800 transition-colors text-xs inline-flex items-center justify-center gap-1"
                            >
                                Live Site
                                <ExternalLink className="w-3 h-3" />
                            </a>
                        ) : (
                            <span className="w-full text-center bg-gray-100 text-gray-400 font-semibold py-1.5 rounded-xl text-xs">
                                No Live Site
                            </span>
                        )}

                        {project.repoUrl ? (
                            <a
                                href={project.repoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full text-center border border-gray-300 text-gray-700 font-semibold py-1.5 rounded-xl hover:border-gray-900 hover:text-gray-900 transition-colors text-xs inline-flex items-center justify-center gap-1"
                            >
                                GitHub
                            </a>
                        ) : (
                            <span className="w-full text-center border border-gray-100 text-gray-300 font-semibold py-1.5 rounded-xl text-xs">
                                Private Repo
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
}
