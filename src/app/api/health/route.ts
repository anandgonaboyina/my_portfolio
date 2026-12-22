import { NextResponse } from "next/server";
import { connectDB, getMongoDbName, isMongoConfigured } from "@/lib/mongodb";
import SiteProfile from "@/models/SiteProfile";
import Project from "@/models/Project";
import Skill from "@/models/Skill";
import GalleryItem from "@/models/GalleryItem";
import ResourceItem from "@/models/ResourceItem";

export const dynamic = "force-dynamic";

/**
 * Safe read-only diagnostic endpoint (exposes zero secrets or URIs).
 * Visit /api/health on Vercel to verify MongoDB Atlas connectivity and live counts.
 */
export async function GET() {
    const mongoConfigured = isMongoConfigured();
    const dbName = getMongoDbName();

    if (!mongoConfigured) {
        return NextResponse.json(
            {
                ok: false,
                mongoConfigured: false,
                dbConnected: false,
                dbName,
                hint: "MONGODB_URI is missing on this environment. Add it under Vercel Project Settings -> Environment Variables (Production) and redeploy.",
            },
            { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } }
        );
    }

    try {
        await connectDB();
        const [profile, projects, skills, gallery, resources] = await Promise.all([
            SiteProfile.collection.findOne(
                { key: "primary" },
                { projection: { heroBannerUrl: 1, resourcesVisibility: 1, name: 1 } }
            ),
            Project.countDocuments(),
            Skill.countDocuments(),
            GalleryItem.countDocuments(),
            ResourceItem.countDocuments(),
        ]);

        return NextResponse.json(
            {
                ok: true,
                mongoConfigured: true,
                dbConnected: true,
                dbName,
                profileFound: Boolean(profile),
                profileHasBanner: Boolean(profile?.heroBannerUrl),
                resourcesVisibility: profile?.resourcesVisibility || "hidden",
                counts: { projects, skills, gallery, resources },
            },
            { headers: { "Cache-Control": "no-store, max-age=0" } }
        );
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown database error";
        const isIpError =
            /server selection|timed out|whitelist|ip|ECONNREFUSED|ENOTFOUND/i.test(message);

        return NextResponse.json(
            {
                ok: false,
                mongoConfigured: true,
                dbConnected: false,
                dbName,
                error: message.slice(0, 220),
                hint: isIpError
                    ? "Check MongoDB Atlas -> Network Access -> Add IP Address -> Allow Access from Anywhere (0.0.0.0/0), and verify MONGODB_URI has no typos."
                    : "Verify MONGODB_URI and MONGODB_DB_NAME in Vercel Environment Variables (Production scope) and redeploy.",
            },
            { status: 503, headers: { "Cache-Control": "no-store, max-age=0" } }
        );
    }
}
