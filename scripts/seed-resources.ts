import dotenv from "dotenv";
import path from "path";
import mongoose from "mongoose";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

import ResourceItem from "../src/models/ResourceItem";

const PLACEHOLDER_RESOURCES = [
    {
        title: "Arrays & Strings — Core Patterns",
        slug: "placeholder-dsa-arrays-strings",
        summary: "Draft — Coming soon: Core patterns & C++ templates.",
        type: "note" as const,
        category: "CS Notes",
        folderPath: "CS Notes/DSA/Arrays & Strings",
        access: "free" as const,
        priceINR: 0,
        allowDownload: false,
        tags: ["Placeholder", "DSA", "C++"],
        contentMarkdown: "## Arrays & Strings (Draft)\n\nComing soon: Sliding window, two pointers, prefix sums, and C++ templates.",
        order: 1,
    },
    {
        title: "Graphs & Trees — Revision Checklist",
        slug: "placeholder-dsa-graphs-trees",
        summary: "Draft — BFS, DFS, shortest paths & revision checklist.",
        type: "note" as const,
        category: "CS Notes",
        folderPath: "CS Notes/DSA/Graphs & Trees",
        access: "free" as const,
        priceINR: 0,
        allowDownload: false,
        tags: ["Placeholder", "DSA", "Graphs"],
        contentMarkdown: "## Graphs & Trees (Draft)\n\nBFS, DFS, Dijkstra, MST, Topological Sort, and LCA templates coming soon.",
        order: 2,
    },
    {
        title: "DBMS & SQL Quick Notes",
        slug: "placeholder-core-dbms-sql",
        summary: "Draft — Normalization, indexing & MongoDB vs MySQL notes.",
        type: "note" as const,
        category: "CS Notes",
        folderPath: "CS Notes/Core/DBMS & SQL",
        access: "free" as const,
        priceINR: 0,
        allowDownload: false,
        tags: ["Placeholder", "DBMS", "SQL"],
        contentMarkdown: "## DBMS & SQL (Draft)\n\nACID properties, 1NF–BCNF normalization, B-Tree indexing, and MongoDB vs MySQL tradeoffs.",
        order: 3,
    },
    {
        title: "Operating Systems Cheat Sheet",
        slug: "placeholder-core-os",
        summary: "Draft — Deadlocks, scheduling & memory management.",
        type: "note" as const,
        category: "CS Notes",
        folderPath: "CS Notes/Core/Operating Systems",
        access: "free" as const,
        priceINR: 0,
        allowDownload: false,
        tags: ["Placeholder", "OS", "Core CS"],
        contentMarkdown: "## Operating Systems (Draft)\n\nCPU scheduling, Banker's algorithm, paging, segmentation, and thrashing notes coming soon.",
        order: 4,
    },
    {
        title: "Computer Networks Quick Sheet",
        slug: "placeholder-core-cn",
        summary: "Draft — OSI layers, TCP/UDP, HTTP & DNS quick sheet.",
        type: "note" as const,
        category: "CS Notes",
        folderPath: "CS Notes/Core/Computer Networks",
        access: "free" as const,
        priceINR: 0,
        allowDownload: false,
        tags: ["Placeholder", "Networks", "HTTP"],
        contentMarkdown: "## Computer Networks (Draft)\n\nOSI vs TCP/IP, 3-way handshake, congestion control, DNS resolution & HTTP/2–3.",
        order: 5,
    },
    {
        title: "JEE Physics Formula & Concept PDF",
        slug: "placeholder-jee-physics-pdf",
        summary: "Draft — Concise JEE Physics revision PDF placeholder (upload PDF from Resources Admin).",
        type: "pdf" as const,
        category: "JEE Notes",
        folderPath: "JEE Notes/Physics",
        access: "free" as const,
        priceINR: 0,
        allowDownload: true,
        tags: ["Placeholder", "JEE", "Physics"],
        contentMarkdown: "Placeholder entry. Upload the final Physics PDF from **Resources Admin**.",
        order: 6,
    },
    {
        title: "JEE Mathematics Mastery Pack",
        slug: "placeholder-jee-math-pdf",
        summary: "Draft — Paid JEE Mathematics PDF pack placeholder (replace with protected PDF in Resources Admin).",
        type: "pdf" as const,
        category: "JEE Notes",
        folderPath: "JEE Notes/Mathematics",
        access: "paid" as const,
        priceINR: 99,
        allowDownload: false,
        tags: ["Placeholder", "JEE", "Mathematics"],
        contentMarkdown: "",
        order: 7,
    },
    {
        title: "Windows Productivity Scripts & Shortcuts",
        slug: "placeholder-scripts-windows",
        summary: "Draft — AutoHotkey & Flow Launcher productivity setup.",
        type: "script" as const,
        category: "Scripts & Shortcuts",
        folderPath: "Scripts & Shortcuts/Windows",
        access: "free" as const,
        priceINR: 0,
        allowDownload: false,
        tags: ["Placeholder", "Windows", "AutoHotkey"],
        contentMarkdown: "## Windows Setup (Draft)\n\nAutoHotkey hotkeys, PowerToys tips, and Flow Launcher plugin list coming soon.",
        order: 8,
    },
    {
        title: "Git Fixes & Terminal Aliases",
        slug: "placeholder-scripts-git-cli",
        summary: "Draft — Common Git fixes, safe.directory & terminal aliases.",
        type: "script" as const,
        category: "Scripts & Shortcuts",
        folderPath: "Scripts & Shortcuts/Git & CLI",
        access: "free" as const,
        priceINR: 0,
        allowDownload: false,
        tags: ["Placeholder", "Git", "CLI"],
        contentMarkdown: "```bash\ngit config --global --add safe.directory '*'\n```",
        order: 9,
    },
    {
        title: "Next.js & Full-Stack Practical Course",
        slug: "placeholder-course-nextjs-fullstack",
        summary: "Draft — Paid full-stack video course placeholder (upload protected video in Resources Admin).",
        type: "course" as const,
        category: "Courses",
        folderPath: "Courses/Next.js & Full-Stack",
        access: "paid" as const,
        priceINR: 299,
        allowDownload: false,
        tags: ["Placeholder", "Next.js", "Course"],
        contentMarkdown: "",
        order: 10,
    },
    {
        title: "ESP32-S3 Pinouts & WebBLE Basics",
        slug: "placeholder-hw-esp32",
        summary: "Draft — ESP32-S3 pinouts, shift registers & WebBLE basics.",
        type: "note" as const,
        category: "Hardware & IoT",
        folderPath: "Hardware & IoT/ESP32",
        access: "free" as const,
        priceINR: 0,
        allowDownload: false,
        tags: ["Placeholder", "ESP32", "IoT"],
        contentMarkdown: "## ESP32-S3 Quick Reference (Draft)\n\nSafe GPIO pins, 74HC595 shift register wiring, and WebBLE basics coming soon.",
        order: 11,
    },
];

async function run() {
    const uri = process.env.MONGODB_URI?.trim().replace(/^["']|["']$/g, "");
    const dbName = process.env.MONGODB_DB_NAME?.trim().replace(/^["']|["']$/g, "") || "my_portfolio";
    const clearMode = process.argv.includes("--clear");

    if (!uri) {
        console.error("❌ Missing MONGODB_URI in .env");
        process.exit(1);
    }

    await mongoose.connect(uri, { dbName, bufferCommands: false, serverSelectionTimeoutMS: 10000 });

    try {
        if (clearMode) {
            const res = await ResourceItem.deleteMany({
                slug: { $in: PLACEHOLDER_RESOURCES.map((r) => r.slug) },
            });
            console.log(`🧹 Cleared ${res.deletedCount} placeholder ResourceItem(s) from "${dbName}".`);
            return;
        }

        let created = 0;
        let updated = 0;
        for (const item of PLACEHOLDER_RESOURCES) {
            const res = await ResourceItem.updateOne(
                { slug: item.slug },
                {
                    $set: {
                        ...item,
                        published: true,
                        media: {
                            url: "",
                            publicId: "",
                            resourceType: "raw",
                            deliveryType: item.access === "paid" ? "authenticated" : "upload",
                        },
                        previewUrl: "",
                        previewPublicId: "",
                    },
                },
                { upsert: true }
            );
            if (res.upsertedCount) created++;
            else updated++;
        }

        console.log(
            `✅ Seeded placeholder folders into "${dbName}": ${created} created, ${updated} updated (total: ${PLACEHOLDER_RESOURCES.length}).`
        );
    } finally {
        await mongoose.disconnect();
    }
}

run().catch((err) => {
    console.error("❌ seed-resources failed:", err);
    process.exit(1);
});
