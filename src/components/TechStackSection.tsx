"use client";

import { useState } from "react";
import { SKILL_CATEGORIES, type SkillDTO } from "@/lib/types";

export default function TechStackSection({ skills }: { skills: SkillDTO[] }) {
    const [activeCategory, setActiveCategory] = useState<string>("All");

    const availableCategories = SKILL_CATEGORIES.filter((cat) =>
        skills.some((s) => s.category === cat)
    );
    const tabs = ["All", ...availableCategories];
    const visibleCategories =
        activeCategory === "All"
            ? availableCategories
            : availableCategories.filter((c) => c === activeCategory);

    if (skills.length === 0) {
        return <p className="text-center text-slate-500 py-6 text-sm">No skills added yet.</p>;
    }

    return (
        <div className="space-y-4 sm:space-y-5">
            {/* Crisp category filter pills */}
            <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                {tabs.map((tab) => {
                    const active = activeCategory === tab;
                    return (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => setActiveCategory(tab)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                                active
                                    ? "bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/25"
                                    : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200 hover:text-slate-900"
                            }`}
                        >
                            {tab}
                        </button>
                    );
                })}
            </div>

            {/* Upgraded crisp category cards & high-visibility icon chips */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {visibleCategories.map((category) => {
                    const catSkills = skills.filter((s) => s.category === category);
                    return (
                        <div
                            key={category}
                            className="bg-white border border-slate-200 rounded-2xl p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_20px_rgba(59,130,246,0.09)] hover:border-blue-200 transition-all"
                        >
                            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center justify-between">
                                <span>{category}</span>
                                <span className="px-1.5 py-0.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-[10px] font-bold leading-none">
                                    {catSkills.length}
                                </span>
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {catSkills.map((skill) => (
                                    <div
                                        key={skill.id}
                                        className="skill-chip inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/90 text-slate-900 hover:bg-white hover:border-blue-400 hover:shadow-sm max-w-full"
                                    >
                                        <span className="w-6 h-6 rounded-lg bg-white border border-slate-200/80 p-0.5 inline-flex items-center justify-center flex-shrink-0 shadow-[0_1px_2px_rgba(15,23,42,0.06)]">
                                            {skill.logoUrl ? (
                                                <img
                                                    src={skill.logoUrl}
                                                    alt={skill.name}
                                                    loading="lazy"
                                                    className="w-full h-full object-contain"
                                                />
                                            ) : (
                                                <span className="text-blue-600 font-bold text-[10px]">
                                                    {skill.name.charAt(0)}
                                                </span>
                                            )}
                                        </span>
                                        <span className="text-xs font-semibold whitespace-nowrap">
                                            {skill.name}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
