import { Suspense } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import {
    getPaymentSettings,
    getResourceFolderCounts,
    getResourceHighlights,
    getResourcesPage,
    getSiteProfile,
    getToolboxItems,
    getToolkitCategories,
    getUserAccessState,
} from "@/lib/data";
import { getPrimaryUserEmail, isUserAuthorizedAdmin } from "@/lib/auth";
import ResourcesHub from "@/components/ResourcesHub";

export const dynamic = "force-dynamic";

export default async function ResourcesPage({
    searchParams,
}: {
    searchParams: Promise<{ folder?: string; page?: string; tab?: string }>;
}) {
    const sp = await searchParams;
    const profile = await getSiteProfile();
    const { userId } = await auth();
    const user = userId ? await currentUser() : null;
    const isAdmin = user ? isUserAuthorizedAdmin(user) : false;
    const userEmail = user ? getPrimaryUserEmail(user) : "";
    const userName = user
        ? [user.firstName, user.lastName].filter(Boolean).join(" ") || userEmail.split("@")[0]
        : "";
    const userAvatar = user?.imageUrl || "";

    const initialFolder = (sp.folder || "").trim();
    const initialPage = Math.max(Number(sp.page || 1) || 1, 1);
    const requestedTab = sp.tab || "";

    const accessState = user
        ? await getUserAccessState(user.id, userEmail)
        : { unlockedIds: new Set<string>(), allAccess: null };
    const hasAllAccess = Boolean(accessState.allAccess?.active);

    const [
        folderSummary,
        highlights,
        initialPageData,
        paymentSettings,
        toolboxItems,
        toolkitCategories,
    ] = await Promise.all([
        getResourceFolderCounts({ includeDrafts: false }),
        getResourceHighlights({
            unlockedIds: accessState.unlockedIds,
            hasAllAccess,
            isAdmin,
        }),
        getResourcesPage({
            folder: initialFolder,
            access: requestedTab === "library" && Boolean(userId) ? "library" : "all",
            page: initialPage,
            limit: 12,
            unlockedIds: accessState.unlockedIds,
            hasAllAccess,
            isAdmin,
        }),
        getPaymentSettings(),
        getToolboxItems(),
        getToolkitCategories(),
    ]);

    const activePlans = (paymentSettings.allAccessPlans || [])
        .filter((p) => p.active)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    return (
        <div className="relative min-h-screen bg-gray-50 overflow-x-clip pb-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12">
                <div className="text-center mb-5 sm:mb-7">
                    <h1 className="text-3xl sm:text-5xl font-extrabold mb-3 tracking-tight text-gray-900">
                        {profile.sections.resourcesHeading}
                    </h1>
                    <div className="h-1 w-16 sm:w-20 bg-indigo-600 mx-auto rounded-full mb-3" />
                    <p className="text-gray-600 max-w-2xl mx-auto text-sm sm:text-base">
                        {profile.sections.resourcesSubtitle}
                    </p>
                </div>

                <Suspense fallback={<div className="text-center py-12 text-sm text-gray-400">Loading resources...</div>}>
                    <ResourcesHub
                        initialPage={initialPageData}
                        highlights={highlights}
                        folderCounts={folderSummary.folders}
                        totalCount={folderSummary.total}
                        initialFolder={initialFolder}
                        visibility={profile.resourcesVisibility || "hidden"}
                        isSignedIn={Boolean(userId)}
                        userEmail={userEmail}
                        userName={userName}
                        userAvatar={userAvatar}
                        allAccess={accessState.allAccess}
                        allAccessPlans={activePlans}
                        toolboxItems={toolboxItems}
                        toolkitCategories={toolkitCategories}
                    />
                </Suspense>
            </div>
        </div>
    );
}
