import { getProjects, getSiteProfile } from "@/lib/data";
import ProjectsCatalog from "@/components/ProjectsCatalog";

export const dynamic = "force-dynamic";

export default async function ProjectsGallery() {
    const [projects, profile] = await Promise.all([getProjects(), getSiteProfile()]);

    return (
        <div className="relative min-h-screen bg-slate-50/70 text-slate-900 overflow-x-clip pb-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 relative z-10">
                <div className="text-center mb-7 sm:mb-10">
                    <h1 className="text-3xl sm:text-5xl font-extrabold mb-3 tracking-tight text-slate-900">
                        {profile.sections.projectsHeading}
                    </h1>
                    <div className="h-1 w-16 sm:w-20 bg-blue-600 mx-auto rounded-full mb-3" />
                    <p className="text-slate-600 max-w-2xl mx-auto text-sm sm:text-base md:text-lg">
                        {profile.sections.projectsSubtitle}
                    </p>
                </div>

                <ProjectsCatalog projects={projects} />
            </div>
        </div>
    );
}
