import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getGalleryItems, getSiteProfile } from "@/lib/data";
import BeyondCodeGallery from "@/components/BeyondCodeGallery";

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
    const [galleryItems, profile] = await Promise.all([
        getGalleryItems(),
        getSiteProfile(),
    ]);

    return (
        <div className="relative min-h-screen bg-slate-50/70 text-slate-900 overflow-x-clip pb-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-7">
                <div className="text-center space-y-3">
                    <Link
                        href="/#beyond-code"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-600 transition"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Back to Home
                    </Link>
                    <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                        {profile.sections.galleryHeading}
                    </h1>
                    <div className="h-1 w-16 sm:w-20 bg-blue-600 mx-auto rounded-full" />
                    <p className="text-slate-600 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                        {profile.sections.gallerySubtitle || profile.galleryIntro}
                    </p>
                </div>

                <BeyondCodeGallery items={galleryItems} />
            </div>
        </div>
    );
}
