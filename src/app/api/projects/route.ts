import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { projectPayloadSchema, slugify } from "@/lib/validation";
import { serializeProject } from "@/lib/data";
import { extractCloudinaryPublicId } from "@/lib/cloudinary";
import Project from "@/models/Project";

export async function GET(req: Request) {
    try {
        await connectDB();
        const { searchParams } = new URL(req.url);
        const featuredParam = searchParams.get("featured");
        const filter = featuredParam === "true" ? { featured: true } : {};

        const docs = await Project.find(filter).sort({ order: 1, createdAt: -1 }).lean();
        return NextResponse.json(
            docs.map((doc) => serializeProject(doc as unknown as Record<string, unknown>))
        );
    } catch (error) {
        console.error("[api/projects] GET error:", error);
        return NextResponse.json({ error: "Failed to fetch projects." }, { status: 500 });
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
        };
        const parsed = projectPayloadSchema.safeParse(prepared);
        if (!parsed.success) {
            return NextResponse.json(
                {
                    error: "Validation failed.",
                    details: parsed.error.flatten().fieldErrors,
                },
                { status: 400 }
            );
        }

        await connectDB();

        const data = parsed.data;
        const normalizedMedia = data.media.map((m, index) => ({
            ...m,
            publicId: m.publicId || extractCloudinaryPublicId(m.url) || "",
            isCover: data.media.some((x) => x.isCover) ? m.isCover : index === 0,
        }));

        const created = await Project.create({
            ...data,
            order: Number(data.order ?? 0),
            media: normalizedMedia,
        });

        revalidatePath("/");
        revalidatePath("/projects");
        revalidatePath(`/projects/${created.slug}`);

        return NextResponse.json(
            serializeProject(created.toObject() as unknown as Record<string, unknown>),
            { status: 201 }
        );
    } catch (error: unknown) {
        console.error("[api/projects] POST error:", error);
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            (error as { code?: number }).code === 11000
        ) {
            return NextResponse.json(
                { error: "A project with this slug already exists." },
                { status: 409 }
            );
        }
        return NextResponse.json({ error: "Failed to create project." }, { status: 500 });
    }
}
