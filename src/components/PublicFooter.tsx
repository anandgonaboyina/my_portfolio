import { MapPin } from "lucide-react";
import type { SiteProfileDTO } from "@/lib/types";
import GroupedSocialLinks from "./GroupedSocialLinks";

export default function PublicFooter({ profile }: { profile: SiteProfileDTO }) {
    const year = new Date().getFullYear();

    return (
        <footer className="bg-white border-t border-slate-200/80 py-7 sm:py-9 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
                <div className="space-y-1">
                    <div className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center justify-center sm:justify-start gap-2">
                        <span>{profile.name}</span>
                        {profile.location && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                                <MapPin className="w-3 h-3 text-blue-500" />
                                {profile.location}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-slate-500">
                        © {year} {profile.name}
                        {profile.sections.footerNote ? ` • ${profile.sections.footerNote}` : ""}
                    </p>
                </div>

                {profile.socialLinks.length > 0 && (
                    <GroupedSocialLinks
                        links={profile.socialLinks}
                        menuAlign="right"
                        buttonClassName="p-2 rounded-full border border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition inline-flex items-center justify-center"
                    />
                )}
            </div>
        </footer>
    );
}
