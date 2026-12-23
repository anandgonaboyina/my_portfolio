import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/mongodb";
import { getPrimaryUserEmail, isUserAuthorizedAdmin, requireAdminApi } from "@/lib/auth";
import {
    getResourceFolderCounts,
    getResources,
    getResourcesPage,
    getUserAccessState,
    serializeResource,
} from "@/lib/data";
import { resourcePayloadSchema, slugify } from "@/lib/validation";
import type { ResourceAccess, ResourceType } from "@/lib/types";
import ResourceItem from "@/models/ResourceItem";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const wantAll = searchParams.get("all") === "true";
        const wantFoldersOnly = searchParams.get("folders") === "true";
        const pageParam = searchParams.get("page");

        let isAdmin = false;
        let unlockedIds = new Set<string>();
        let hasAllAccess = false;

        const { userId } = await auth();
        if (userId) {
            const user = await currentUser();
            if (user) {
                isAdmin = isUserAuthorizedAdmin(user);
                const email = getPrimaryUserEmail(user);
                const state = await getUserAccessState(user.id, email);
                unlockedIds = state.unlockedIds;
                hasAllAccess = Boolean(state.allAccess?.active);
            }
        }

        if (wantFoldersOnly) {
            const result = await getResourceFolderCounts({
                includeDrafts: false,
            });
            return NextResponse.json(result);
        }

        // Admin full flat list (used by ResourcesFileExplorer)
        if (wantAll && isAdmin) {
            const items = await getResources({
                includeDrafts: true,
                unlockedIds,
                redactPaid: false,
            });
            return NextResponse.json(items);
        }

        // Public paginated/lazy query (default limit = 12, strips paid URLs & heavy markdown)
        if (pageParam || searchParams.has("folder") || searchParams.has("limit") || searchParams.has("access") || searchParams.has("q") || searchParams.has("type") || searchParams.has("sort")) {
            const accessRaw = searchParams.get("access");
            const access: "all" | ResourceAccess | "library" =
                accessRaw === "free" || accessRaw === "paid" || accessRaw === "library"
                    ? accessRaw
                    : "all";
            const typeRaw = searchParams.get("type");
            const type: "all" | ResourceType =
                typeRaw === "note" || typeRaw === "pdf" || typeRaw === "course" || typeRaw === "script"
                    ? typeRaw
                    : "all";
            const sortRaw = searchParams.get("sort");
            const sort: "newest" | "price_asc" | "title" =
                sortRaw === "price_asc" || sortRaw === "title" ? sortRaw : "newest";

            const pageData = await getResourcesPage({
                folder: searchParams.get("folder") || "",
                access,
                type,
                q: searchParams.get("q") || "",
                sort,
                page: Number(pageParam || 1),
                limit: Number(searchParams.get("limit") || 12),
                unlockedIds,
                hasAllAccess,
                isAdmin,
            });
            return NextResponse.json(pageData);
        }

        // Legacy non-paginated response (still redacts paid URLs and markdown)
        const items = await getResources({
            includeDrafts: false,
            unlockedIds,
            redactPaid: true,
        });
        return NextResponse.json(items);
    } catch (error) {
        console.error("[api/resources] GET error:", error);
        return NextResponse.json({ error: "Failed to fetch resources." }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const prepared = {
            ...raw,
            slug: raw?.slug ? slugify(String(raw.slug)) : slugify(String(raw?.title || "")),
            priceINR: raw?.access === "free" ? 0 : Number(raw?.priceINR ?? 0),
        };
        const parsed = resourcePayloadSchema.safeParse(prepared);
        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        await connectDB();
        const created = await ResourceItem.create(parsed.data);
        return NextResponse.json(
            serializeResource(created.toObject() as unknown as Record<string, unknown>, {
                redactPaid: false,
            }),
            { status: 201 }
        );
    } catch (error: unknown) {
        console.error("[api/resources] POST error:", error);
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            (error as { code?: number }).code === 11000
        ) {
            return NextResponse.json(
                { error: "A resource with this slug already exists." },
                { status: 409 }
            );
        }
        return NextResponse.json({ error: "Failed to create resource." }, { status: 500 });
    }
}
