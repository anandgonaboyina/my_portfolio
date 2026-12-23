import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { skillPayloadSchema } from "@/lib/validation";
import { serializeSkill } from "@/lib/data";
import Skill from "@/models/Skill";

export async function GET() {
    try {
        await connectDB();
        const docs = await Skill.find().sort({ order: 1, name: 1 }).lean();
        return NextResponse.json(
            docs.map((doc) => serializeSkill(doc as unknown as Record<string, unknown>))
        );
    } catch (error) {
        console.error("[api/skills] GET error:", error);
        return NextResponse.json({ error: "Failed to fetch skills." }, { status: 500 });
    }
}

export async function POST(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const raw = await req.json();
        const parsed = skillPayloadSchema.safeParse(raw);
        if (!parsed.success) {
            return NextResponse.json(
                { error: "Validation failed.", details: parsed.error.flatten().fieldErrors },
                { status: 400 }
            );
        }

        await connectDB();
        const created = await Skill.create(parsed.data);
        revalidatePath("/");
        return NextResponse.json(
            serializeSkill(created.toObject() as unknown as Record<string, unknown>),
            { status: 201 }
        );
    } catch (error: unknown) {
        console.error("[api/skills] POST error:", error);
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            (error as { code?: number }).code === 11000
        ) {
            return NextResponse.json(
                { error: "A skill with this name already exists." },
                { status: 409 }
            );
        }
        return NextResponse.json({ error: "Failed to create skill." }, { status: 500 });
    }
}
