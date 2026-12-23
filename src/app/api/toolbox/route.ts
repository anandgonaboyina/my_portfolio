import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { getToolboxItems, serializeToolboxItem } from "@/lib/data";
import { slugify, toolboxPayloadSchema } from "@/lib/validation";
import ToolboxItem from "@/models/ToolboxItem";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const category = searchParams.get("category") || "all";
        const q = searchParams.get("q") || "";
        const items = await getToolboxItems({ category, q });
        return NextResponse.json(items);
    } catch (error) {
        console.error("[api/toolbox] GET error:", error);
        return NextResponse.json({ error: "Failed to fetch toolbox items." }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const parsed = toolboxPayloadSchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || "Invalid toolbox payload." },
                { status: 400 }
            );
        }

        const data = parsed.data;
        const slug = data.slug || slugify(data.title);

        await connectDB();
        const created = await ToolboxItem.create({
            ...data,
            slug,
        });

        return NextResponse.json(
            serializeToolboxItem(created.toObject() as unknown as Record<string, unknown>),
            { status: 201 }
        );
    } catch (error: unknown) {
        console.error("[api/toolbox] POST error:", error);
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            (error as { code?: number }).code === 11000
        ) {
            return NextResponse.json(
                { error: "A toolbox item with this slug already exists." },
                { status: 409 }
            );
        }
        return NextResponse.json({ error: "Failed to create toolbox item." }, { status: 500 });
    }
}
