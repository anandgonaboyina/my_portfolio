import { Suspense } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import {
    getResources,
    getSiteProfile,
    getUserUnlockedResourceIds,
} from "@/lib/data";
import { getPrimaryUserEmail, isUserAuthorizedAdmin } from "@/lib/auth";
import ResourcesHub from "@/components/ResourcesHub";

export const dynamic = "force-dynamic";

export default async function ResourcesPage() {
    const profile = await getSiteProfile();
    const { userId } = await auth();
    const user = userId ? await currentUser() : null;
    const isAdmin = user ? isUserAuthorizedAdmin(user) : false;
    const userEmail = user ? getPrimaryUserEmail(user) : "";

    const unlockedIds = user
        ? await getUserUnlockedResourceIds(user.id, userEmail)
        : new Set<string>();

    const resources = await getResources({
        includeDrafts: false,
        unlockedIds,
        redactPaid: true,
    });

    // If admin visits while hidden, still let them preview
    const effectiveResources = isAdmin
        ? resources.map((r) => ({ ...r, unlocked: true }))
        : resources;

    return (
        <div className="relative min-h-screen bg-gray-50 overflow-x-clip pb-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14">
                <div className="text-center mb-6 sm:mb-9">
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
                        resources={effectiveResources}
                        visibility={profile.resourcesVisibility || "hidden"}
                        isSignedIn={Boolean(userId)}
                        userEmail={userEmail}
                    />
                </Suspense>
            </div>
        </div>
    );
}
