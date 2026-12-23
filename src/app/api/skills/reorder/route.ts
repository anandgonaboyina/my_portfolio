import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { requireAdminApi } from "@/lib/auth";
import { reorderSchema } from "@/lib/validation";
import Skill from "@/models/Skill";

export async function PATCH(req: Request) {
    const authResult = await requireAdminApi();
    if (!authResult.authorized) return authResult.response;

    try {
        const body = await req.json();
        const parsed = reorderSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json({ error: "Invalid reorder payload." }, { status: 400 });
        }

        await connectDB();
        const ops = parsed.data.items
            .filter((item) => mongoose.Types.ObjectId.isValid(item.id))
            .map((item) => ({
                updateOne: {
                    filter: { _id: item.id },
                    update: { $set: { order: item.order } },
                },
            }));

        if (ops.length > 0) {
            await Skill.bulkWrite(ops);
        }

        revalidatePath("/");

        return NextResponse.json({ message: "Skills reordered." });
    } catch (error) {
        console.error("[api/skills/reorder] PATCH error:", error);
        return NextResponse.json({ error: "Failed to reorder skills." }, { status: 500 });
    }
}
