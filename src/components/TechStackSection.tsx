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
        return <p className="text-center text-slate-400 py-6 text-sm">No skills added yet.</p>;
    }

    return (
        <div className="space-y-4 sm:space-y-5">
            {/* Compact category filter pills */}
            <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                {tabs.map((tab) => {
                    const active = activeCategory === tab;
                    return (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => setActiveCategory(tab)}
                            className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                                active
                                    ? "bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/25"
                                    : "bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                            }`}
                        >
                            {tab}
                        </button>
                    );
                })}
            </div>

            {/* Compact grouped wrapping chip layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {visibleCategories.map((category) => {
                    const catSkills = skills.filter((s) => s.category === category);
                    return (
                        <div
                            key={category}
                            className="bg-slate-50/70 border border-slate-200 rounded-2xl p-3.5 sm:p-4"
                        >
                            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center justify-between">
                                <span>{category}</span>
                                <span className="text-[10px] font-semibold text-slate-400">
                                    {catSkills.length}
                                </span>
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {catSkills.map((skill) => (
                                    <div
                                        key={skill.id}
                                        className="skill-chip inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white border border-slate-200 text-slate-800 hover:border-blue-400/60 shadow-[0_1px_2px_rgba(0,0,0,0.04)] max-w-full"
                                    >
                                        {skill.logoUrl ? (
                                            <img
                                                src={skill.logoUrl}
                                                alt={skill.name}
                                                loading="lazy"
                                                className="w-4 h-4 sm:w-5 sm:h-5 object-contain flex-shrink-0"
                                            />
                                        ) : (
                                            <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-blue-50 text-blue-600 font-bold text-[10px] inline-flex items-center justify-center flex-shrink-0">
                                                {skill.name.charAt(0)}
                                            </span>
                                        )}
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
