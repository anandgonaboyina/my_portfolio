import Link from "next/link";
import { ArrowUpRight, ExternalLink, Film, Star } from "lucide-react";
import type { ProjectDTO } from "@/lib/types";

export default function ProjectCard({ project }: { project: ProjectDTO }) {
    const cover =
        project.media?.find((m) => m.isCover) ||
        project.media?.[0];
    const hasVideo = project.media?.some((m) => m.resourceType === "video");
    const visibleTech = (project.techStack || []).slice(0, 3);
    const extraTechCount = Math.max(0, (project.techStack || []).length - visibleTech.length);

    return (
        <article className="project-card break-inside-avoid mb-2.5 sm:mb-4 bg-slate-900/80 border border-slate-800 hover:border-slate-600/80 rounded-xl sm:rounded-2xl overflow-hidden shadow-sm flex flex-col group w-full min-w-0 transition-colors">
            {/* Cover Image or Video Preview */}
            <Link
                href={`/projects/${project.slug}`}
                className="block h-28 sm:h-40 w-full overflow-hidden relative bg-slate-950"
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
                    <div className="w-full h-full bg-gradient-to-br from-sky-900/40 via-indigo-900/30 to-slate-950 flex items-center justify-center text-slate-400 text-[10px] sm:text-xs font-semibold px-2 text-center">
                        {project.title}
                    </div>
                )}

                <div className="absolute top-1.5 left-1.5 right-1.5 sm:top-2.5 sm:left-2.5 sm:right-2.5 flex items-center justify-between gap-1 pointer-events-none">
                    <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-slate-950/75 border border-white/10 text-slate-100 text-[8px] sm:text-[10px] font-semibold backdrop-blur-sm truncate">
                        {project.category || "Project"}
                    </span>
                    <div className="flex items-center gap-1 flex-shrink-0">
                        {hasVideo && (
                            <span className="px-1.5 py-0.5 rounded-full bg-violet-600/90 text-white text-[8px] sm:text-[10px] font-bold inline-flex items-center gap-0.5 backdrop-blur-sm">
                                <Film className="w-2.5 h-2.5" />
                            </span>
                        )}
                        {project.featured && (
                            <span className="p-1 sm:px-1.5 sm:py-0.5 rounded-full bg-amber-400/95 text-slate-950 text-[9px] font-bold inline-flex items-center gap-0.5">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                <span className="hidden sm:inline">Top</span>
                            </span>
                        )}
                    </div>
                </div>
            </Link>

            {/* Compact Content Area */}
            <div className="p-2.5 sm:p-3.5 flex flex-col gap-2">
                <div>
                    <Link href={`/projects/${project.slug}`}>
                        <h3 className="text-xs sm:text-base font-bold text-white group-hover:text-sky-400 transition-colors leading-snug line-clamp-2">
                            {project.title}
                        </h3>
                    </Link>
                    <p className="text-slate-400 text-[10px] sm:text-xs mt-1 line-clamp-2 leading-relaxed">
                        {project.summary}
                    </p>
                </div>

                {visibleTech.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                        {visibleTech.map((tech) => (
                            <span
                                key={tech}
                                className="px-1.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[9px] sm:text-[10px] font-semibold leading-none"
                            >
                                {tech}
                            </span>
                        ))}
                        {extraTechCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-400 text-[9px] sm:text-[10px] font-semibold leading-none">
                                +{extraTechCount}
                            </span>
                        )}
                    </div>
                )}

                <div className="space-y-1.5 pt-0.5">
                    <Link
                        href={`/projects/${project.slug}`}
                        className="w-full text-center bg-sky-500/10 border border-sky-500/25 text-sky-400 hover:text-sky-300 hover:bg-sky-500/20 font-bold py-1.5 rounded-lg sm:rounded-xl transition-colors text-[10px] sm:text-xs inline-flex items-center justify-center gap-0.5"
                    >
                        Case Study
                        <ArrowUpRight className="w-3 h-3" />
                    </Link>

                    <div className="grid grid-cols-2 gap-1">
                        {project.liveUrl ? (
                            <a
                                href={project.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full text-center bg-sky-500 hover:bg-sky-400 text-white font-semibold py-1 sm:py-1.5 rounded-lg transition-colors text-[10px] sm:text-xs inline-flex items-center justify-center gap-0.5"
                            >
                                Live
                                <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                        ) : (
                            <span className="w-full text-center bg-slate-900 border border-slate-800 text-slate-500 font-semibold py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs">
                                N/A
                            </span>
                        )}

                        {project.repoUrl ? (
                            <a
                                href={project.repoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full text-center bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold py-1 sm:py-1.5 rounded-lg transition-colors text-[10px] sm:text-xs inline-flex items-center justify-center"
                            >
                                Code
                            </a>
                        ) : (
                            <span className="w-full text-center bg-slate-900 border border-slate-800 text-slate-500 font-semibold py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs">
                                Private
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
}
