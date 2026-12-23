import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { getToolkitCategories, serializeToolkitCategory } from "@/lib/data";
import { toolkitCategorySchema } from "@/lib/validation";
import ToolkitCategory from "@/models/ToolkitCategory";

export async function GET() {
    const categories = await getToolkitCategories();
    return NextResponse.json(categories);
}

export async function POST(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const parsed = toolkitCategorySchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || "Invalid category name." },
                { status: 400 }
            );
        }

        await connectDB();
        const count = await ToolkitCategory.countDocuments();
        const created = await ToolkitCategory.create({
            name: parsed.data.name,
            order: parsed.data.order ?? count,
        });

        return NextResponse.json(
            serializeToolkitCategory(created.toObject() as unknown as Record<string, unknown>),
            { status: 201 }
        );
    } catch (error: unknown) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            (error as { code?: number }).code === 11000
        ) {
            return NextResponse.json(
                { error: "That category already exists." },
                { status: 409 }
            );
        }
        return NextResponse.json({ error: "Failed to create category." }, { status: 500 });
    }
}
