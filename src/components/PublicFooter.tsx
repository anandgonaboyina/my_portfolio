import { MapPin } from "lucide-react";
import type { SiteProfileDTO } from "@/lib/types";
import { SocialIcon } from "./SocialIcons";

export default function PublicFooter({ profile }: { profile: SiteProfileDTO }) {
    const year = new Date().getFullYear();

    return (
        <footer className="bg-slate-950 border-t border-slate-800/80 py-7 sm:py-9 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
                <div className="space-y-1">
                    <div className="font-extrabold text-white text-sm sm:text-base flex items-center justify-center sm:justify-start gap-2">
                        <span>{profile.name}</span>
                        {profile.location && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                                <MapPin className="w-3 h-3 text-sky-400" />
                                {profile.location}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-slate-400">
                        © {year} {profile.name}
                        {profile.sections.footerNote ? ` • ${profile.sections.footerNote}` : ""}
                    </p>
                </div>

                {profile.socialLinks.length > 0 && (
                    <div className="flex items-center gap-2">
                        {profile.socialLinks.map((link) => (
                            <a
                                key={`${link.platform}-${link.url}`}
                                href={link.url}
                                target={link.url.startsWith("mailto:") ? undefined : "_blank"}
                                rel={link.url.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                                title={link.label}
                                aria-label={link.label}
                                className="p-2 rounded-full border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white hover:border-sky-500/50 hover:bg-slate-800 transition"
                            >
                                <SocialIcon platform={link.platform} />
                            </a>
                        ))}
                    </div>
                )}
            </div>
        </footer>
    );
}
