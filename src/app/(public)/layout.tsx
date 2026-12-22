import TopNavbar from "@/components/TopNavbar";
import PublicFooter from "@/components/PublicFooter";
import { getSiteProfile } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const profile = await getSiteProfile();
    return (
        <div className="min-h-screen flex flex-col">
            <TopNavbar
                brandName={profile.name}
                avatarUrl={profile.avatarUrl || "/profile.jpeg"}
                email={profile.email}
                resourcesVisibility={profile.resourcesVisibility || "hidden"}
            />
            <div className="flex-1">{children}</div>
            <PublicFooter profile={profile} />
        </div>
    );
}
