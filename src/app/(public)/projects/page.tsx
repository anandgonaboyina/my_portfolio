import { getProjects } from "@/lib/data";
import ProjectsCatalog from "@/components/ProjectsCatalog";

export const dynamic = "force-dynamic";

export default async function ProjectsGallery() {
    const projects = await getProjects();

    return (
        <div className="relative min-h-screen bg-gray-50 overflow-x-clip pb-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 relative z-10">
                <div className="text-center mb-7 sm:mb-10">
                    <h1 className="text-3xl sm:text-5xl font-extrabold mb-3 tracking-tight text-gray-900">
                        My Full Stack <span className="text-blue-600">Projects</span>
                    </h1>
                    <div className="h-1 w-16 sm:w-20 bg-blue-600 mx-auto rounded-full mb-3" />
                    <p className="text-gray-600 max-w-2xl mx-auto text-sm sm:text-base md:text-lg">
                        A collection of my work spanning full-stack web development, backend architecture, and physical hardware/IoT builds.
                    </p>
                </div>

                <ProjectsCatalog projects={projects} />
            </div>
        </div>
    );
}
