"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ProjectDTO } from "@/lib/types";
import ProjectCard from "@/components/projectCard";

export default function ProjectsCatalog({ projects }: { projects: ProjectDTO[] }) {
    const [activeCategory, setActiveCategory] = useState("All");
    const [query, setQuery] = useState("");

    const categories = useMemo(() => {
        const set = new Set<string>();
        projects.forEach((p) => {
            if (p.category) set.add(p.category);
        });
        return ["All", ...Array.from(set)];
    }, [projects]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return projects.filter((p) => {
            const catMatch = activeCategory === "All" || p.category === activeCategory;
            if (!catMatch) return false;
            if (!q) return true;
            return (
                p.title.toLowerCase().includes(q) ||
                p.summary.toLowerCase().includes(q) ||
                p.techStack.some((t) => t.toLowerCase().includes(q))
            );
        });
    }, [projects, activeCategory, query]);

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setActiveCategory(cat)}
                            className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer ${
                                activeCategory === cat
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-100"
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search projects or stack..."
                        className="w-full pl-10 pr-4 py-2 rounded-full border border-gray-200 bg-white text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                    />
                </div>
            </div>

            {filtered.length === 0 ? (
                <p className="text-center text-gray-500 py-20 text-lg">
                    No matching projects found.
                </p>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                    {filtered.map((project) => (
                        <ProjectCard key={project.id} project={project} />
                    ))}
                </div>
            )}
        </div>
    );
}
