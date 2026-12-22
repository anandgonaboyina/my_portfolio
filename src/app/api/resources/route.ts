import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/mongodb";
import { getPrimaryUserEmail, isUserAuthorizedAdmin, requireAdminApi } from "@/lib/auth";
import { getResources, getUserUnlockedResourceIds, serializeResource } from "@/lib/data";
import { resourcePayloadSchema, slugify } from "@/lib/validation";
import ResourceItem from "@/models/ResourceItem";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const wantAll = searchParams.get("all") === "true";

        let isAdmin = false;
        let unlockedIds = new Set<string>();

        const { userId } = await auth();
        if (userId) {
            const user = await currentUser();
            if (user) {
                isAdmin = isUserAuthorizedAdmin(user);
                const email = getPrimaryUserEmail(user);
                unlockedIds = await getUserUnlockedResourceIds(user.id, email);
            }
        }

        const includeDrafts = wantAll && isAdmin;
        const items = await getResources({
            includeDrafts,
            unlockedIds,
            redactPaid: !includeDrafts,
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
