import dotenv from "dotenv";
import path from "path";
import mongoose from "mongoose";

// Load single .env file
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import SiteProfile from "../src/models/SiteProfile";
import Skill from "../src/models/Skill";
import Project from "../src/models/Project";
import GalleryItem from "../src/models/GalleryItem";
import {
    SEED_GALLERY,
    SEED_PROJECTS,
    SEED_SITE_PROFILE,
    SEED_SKILLS,
} from "../src/lib/seed-data";

async function seed() {
    const uri = process.env.MONGODB_URI?.trim();
    const dbName = process.env.MONGODB_DB_NAME?.trim() || "my_portfolio";

    if (!uri) {
        console.error(
            "❌ Missing MONGODB_URI environment variable.\n" +
                "   Add MONGODB_URI (and optionally MONGODB_DB_NAME) to .env and run `npm run seed` again."
        );
        process.exit(1);
    }

    console.log(`🔌 Connecting to MongoDB Atlas (db: "${dbName}")...`);
    await mongoose.connect(uri, {
        dbName,
        bufferCommands: false,
        serverSelectionTimeoutMS: 10000,
    });

    try {
        // 1. SiteProfile (singleton upsert — preserve existing resourcesVisibility if already configured)
        const existingProfile = await SiteProfile.collection.findOne({ key: SEED_SITE_PROFILE.key });
        const profilePayload = {
            ...SEED_SITE_PROFILE,
            resourcesVisibility:
                existingProfile?.resourcesVisibility || SEED_SITE_PROFILE.resourcesVisibility,
        };
        const profileRes = await SiteProfile.updateOne(
            { key: SEED_SITE_PROFILE.key },
            { $set: profilePayload },
            { upsert: true }
        );
        console.log(
            `✅ SiteProfile: ${profileRes.upsertedCount ? "created" : "updated"} ("${SEED_SITE_PROFILE.name}", resourcesVisibility: "${profilePayload.resourcesVisibility}")`
        );

        // 2. Skills (idempotent upsert by name)
        let skillsCreated = 0;
        let skillsUpdated = 0;
        for (const skill of SEED_SKILLS) {
            const res = await Skill.updateOne(
                { name: skill.name },
                { $set: skill },
                { upsert: true }
            );
            if (res.upsertedCount) skillsCreated++;
            else skillsUpdated++;
        }
        console.log(`✅ Skills: ${skillsCreated} created, ${skillsUpdated} updated (total: ${SEED_SKILLS.length})`);

        // 3. Projects (idempotent upsert by slug)
        let projectsCreated = 0;
        let projectsUpdated = 0;
        for (const project of SEED_PROJECTS) {
            const res = await Project.updateOne(
                { slug: project.slug },
                { $set: project },
                { upsert: true }
            );
            if (res.upsertedCount) projectsCreated++;
            else projectsUpdated++;
        }
        console.log(`✅ Projects: ${projectsCreated} created, ${projectsUpdated} updated (total: ${SEED_PROJECTS.length})`);

        // 4. GalleryItems (idempotent upsert by title)
        let galleryCreated = 0;
        let galleryUpdated = 0;
        for (const item of SEED_GALLERY) {
            const res = await GalleryItem.updateOne(
                { title: item.title },
                { $set: item },
                { upsert: true }
            );
            if (res.upsertedCount) galleryCreated++;
            else galleryUpdated++;
        }
        console.log(`✅ GalleryItems: ${galleryCreated} created, ${galleryUpdated} updated (total: ${SEED_GALLERY.length})`);

        console.log("\n🎉 Seed complete! All portfolio data is safely stored in MongoDB Atlas.");
    } finally {
        await mongoose.disconnect();
        console.log("🔒 Disconnected from MongoDB.");
    }
}

seed().catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
});
