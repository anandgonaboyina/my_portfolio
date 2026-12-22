import type {
    GalleryItemDTO,
    ProjectDTO,
    SiteProfileDTO,
    SkillDTO,
} from "@/lib/types";

/**
 * Captured from the original codebase (src/app/(public)/page.tsx & components)
 * before removing MySQL. Used by scripts/seed-mongodb.ts (idempotent upsert)
 * and as a safe read-only fallback if MONGODB_URI is not configured yet.
 */
export const SEED_SITE_PROFILE: Omit<SiteProfileDTO, "id" | "updatedAt"> = {
    key: "primary",
    name: "Anand Kumar",
    headline: "Full-Stack MERN Developer & EEE Engineer @ NIT Goa",
    typewriterStrings: [
        "Full-Stack MERN Developer",
        "EEE Engineer @ NIT Goa",
        "Hardware & Software Geek",
    ],
    bio: "I bridge the gap between hardware and software. By day, I study Electrical and Electronics Engineering at NIT Goa. By night, I am a passionate full-stack web developer building high-performance, secure applications with a strict focus on data integrity and RBAC architecture.",
    location: "NIT Goa, India",
    availabilityBadge: "Open to opportunities & collaborations",
    galleryIntro:
        "My work doesn't stop at a standard IDE. Between wiring up microcontrollers, modding Android systems (rooting, custom ROMs & OS tinkering), editing visuals, and exploring everyday tech—I love pushing tools and systems to their absolute limits.",
    avatarUrl: "/profile.jpeg",
    avatarPublicId: "",
    heroBannerUrl: "",
    heroBannerPublicId: "",
    resumeUrl: "",
    email: "anandgonaboyina@gmail.com",
    resourcesVisibility: "hidden",
    sections: {
        projectsHeading: "Featured Projects",
        projectsSubtitle:
            "A collection of my work spanning full-stack web development, backend architecture, and physical hardware/IoT builds.",
        skillsHeading: "My Tech Stack",
        skillsSubtitle: "",
        galleryHeading: "Beyond Code",
        gallerySubtitle:
            "My work doesn't stop at a standard IDE. Between wiring up microcontrollers, modding Android systems (rooting, custom ROMs & OS tinkering), editing visuals, and exploring everyday tech—I love pushing tools and systems to their absolute limits.",
        resourcesHeading: "Resources & Courses",
        resourcesSubtitle:
            "CS & JEE notes, PDF guides, scripts, and hands-on courses — browse free items or sign in with Google to access your unlocked library.",
        footerNote: "Built with Next.js, MongoDB Atlas & Cloudinary.",
    },
    socialLinks: [
        {
            platform: "linkedin",
            label: "LinkedIn",
            url: "https://www.linkedin.com/in/anand-kumar-gonaboyina-b63946378",
        },
        {
            platform: "telegram",
            label: "Telegram",
            url: "https://t.me/gAnandKumar",
        },
        {
            platform: "youtube",
            label: "YouTube",
            url: "https://www.youtube.com/@anandnitg",
        },
        {
            platform: "github",
            label: "GitHub",
            url: "https://github.com/anandgonaboyina",
        },
    ],
};

export const SEED_SKILLS: Array<Omit<SkillDTO, "id" | "createdAt" | "updatedAt">> = [
    {
        name: "HTML5",
        category: "Languages",
        iconKey: "html5",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/html5/html5-original.svg",
        proficiency: 92,
        order: 1,
    },
    {
        name: "JavaScript",
        category: "Languages",
        iconKey: "javascript",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/javascript/javascript-original.svg",
        proficiency: 90,
        order: 2,
    },
    {
        name: "TypeScript",
        category: "Languages",
        iconKey: "typescript",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg",
        proficiency: 85,
        order: 3,
    },
    {
        name: "Next.js",
        category: "Frontend",
        iconKey: "nextjs",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/nextjs/nextjs-original.svg",
        proficiency: 88,
        order: 4,
    },
    {
        name: "React.js",
        category: "Frontend",
        iconKey: "react",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg",
        proficiency: 90,
        order: 5,
    },
    {
        name: "Redux Toolkit",
        category: "Frontend",
        iconKey: "redux",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/redux/redux-original.svg",
        proficiency: 80,
        order: 6,
    },
    {
        name: "Tailwind CSS",
        category: "Frontend",
        iconKey: "tailwindcss",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tailwindcss/tailwindcss-original.svg",
        proficiency: 92,
        order: 7,
    },
    {
        name: "Bootstrap",
        category: "Frontend",
        iconKey: "bootstrap",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/bootstrap/bootstrap-original.svg",
        proficiency: 82,
        order: 8,
    },
    {
        name: "Node.js",
        category: "Backend & DB",
        iconKey: "nodejs",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/nodejs/nodejs-original.svg",
        proficiency: 86,
        order: 9,
    },
    {
        name: "Express.js",
        category: "Backend & DB",
        iconKey: "express",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/express/express-original.svg",
        proficiency: 85,
        order: 10,
    },
    {
        name: "MongoDB",
        category: "Backend & DB",
        iconKey: "mongodb",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mongodb/mongodb-original.svg",
        proficiency: 84,
        order: 11,
    },
    {
        name: "MySQL",
        category: "Backend & DB",
        iconKey: "mysql",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mysql/mysql-original.svg",
        proficiency: 78,
        order: 12,
    },
    {
        name: "Postman",
        category: "Tools & Creative",
        iconKey: "postman",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postman/postman-original.svg",
        proficiency: 85,
        order: 13,
    },
    {
        name: "Photoshop",
        category: "Tools & Creative",
        iconKey: "photoshop",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/photoshop/photoshop-original.svg",
        proficiency: 80,
        order: 14,
    },
    {
        name: "Premiere Pro",
        category: "Tools & Creative",
        iconKey: "premierepro",
        logoUrl: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/premierepro/premierepro-original.svg",
        proficiency: 78,
        order: 15,
    },
];

export const SEED_PROJECTS: Array<Omit<ProjectDTO, "id" | "createdAt" | "updatedAt">> = [
    {
        title: "GrindBoard - Live PC Wallpaper & Productivity Dashboard",
        slug: "grindboard-pwa-dashboard",
        summary:
            "GrindBoard is a live, fully responsive productivity dashboard that you can install directly on your phone or desktop as a PWA, acting as both a web app and a beautiful live PC wallpaper. It features a Roadmap Manager, Focus Timer, Health Rings, Social Sync to view friends' stats, an Anonymous Leaderboard, and seamless Offline + Cloud Sync.",
        caseStudy: {
            problem:
                "Staying consistent with daily study, fitness, and roadmap milestones often breaks down across disconnected apps that aren't always visible.",
            solution:
                "Built an installable dual-purpose PWA that works as both an interactive web dashboard and a live PC wallpaper with real-time focus, health, and roadmap tracking.",
            architecture:
                "Next.js full-stack application with responsive PWA support, offline-first state synchronization paired with cloud database persistence, social sync endpoints, and an anonymous leaderboard.",
            challenges:
                "Balancing smooth live-wallpaper aesthetics with low resource usage while keeping offline changes cleanly synchronized with cloud state.",
            outcomes:
                "Deployed live on Vercel as an installable desktop and mobile productivity dashboard combining Focus Timer, Health Rings, Roadmap Manager, and Social Sync.",
            markdown: "",
        },
        techStack: ["Next.js", "TypeScript", "PWA", "Tailwind CSS", "Cloud Sync"],
        category: "Full-Stack Web",
        liveUrl: "https://wallpaper-dashboard-cloud.vercel.app/dashboard",
        repoUrl: "https://github.com/anandgonaboyina/wallpaper-dashboard-cloud",
        featured: true,
        order: 1,
        media: [
            {
                url: "https://res.cloudinary.com/djrgrmvmr/image/upload/v1783068584/anand_portfolio/gp4uenarlvrsvkefus8z.png",
                publicId: "anand_portfolio/gp4uenarlvrsvkefus8z",
                resourceType: "image",
                caption: "GrindBoard Live Productivity Dashboard",
                isCover: true,
            },
        ],
    },
    {
        title: "Tasky - MERN Stack Task Manager with Glassy UI",
        slug: "tasky-mern-glassy-ui",
        summary:
            "A secure full-stack task manager built with MongoDB, Express, React, and Node.js. It features a modern Glassmorphism UI using Tailwind CSS and tailwind-animate, JWT auth with bcryptjs password hashing, precise task scheduling with full status tracking, and automated email workflows via Brevo API.",
        caseStudy: {
            problem:
                "Needed a secure, visually engaging task manager that supports user accounts, accurate scheduling, status tracking, and automated email notifications.",
            solution:
                "Built a full MERN stack web application with a modern Glassmorphism interface, JWT authentication, bcryptjs password hashing, and automated email workflows powered by Brevo API.",
            architecture:
                "React + Tailwind CSS frontend communicating with an Express.js and Node.js REST API backed by MongoDB, secured with JWT middleware and bcryptjs hashing, plus Brevo API integration for transactional emails.",
            challenges:
                "Ensuring reliable auth sessions, clean task scheduling state transitions, and consistent transactional email delivery.",
            outcomes:
                "Deployed live on Vercel with complete authentication, task status tracking, scheduling, and automated Brevo email workflows.",
            markdown: "",
        },
        techStack: ["MongoDB", "Express.js", "React.js", "Node.js", "Tailwind CSS", "JWT", "Brevo API"],
        category: "MERN Stack",
        liveUrl: "https://task-manager-mern-full-stack.vercel.app/",
        repoUrl: "https://github.com/anandgonaboyina/TaskManager_MERN_FullStack/tree/main?tab=readme-ov-file",
        featured: true,
        order: 2,
        media: [
            {
                url: "https://res.cloudinary.com/djrgrmvmr/image/upload/v1780066546/anand_portfolio/j6xavbw1prbnki6b3tuf.png",
                publicId: "anand_portfolio/j6xavbw1prbnki6b3tuf",
                resourceType: "image",
                caption: "Tasky Glassmorphism Task Manager UI",
                isCover: true,
            },
        ],
    },
];

export const SEED_GALLERY: Array<Omit<GalleryItemDTO, "id" | "createdAt" | "updatedAt">> = [
    {
        title: "Hardware Tinkering: Modding micro-USB to Type-C",
        caption: "Hands-on hardware modification upgrading a legacy micro-USB device to modern USB Type-C.",
        category: "Hardware/IoT",
        media: {
            url: "https://res.cloudinary.com/djrgrmvmr/image/upload/v1780105114/anand_portfolio/s3apgjwqk6yvvrkaohyl.jpg",
            publicId: "anand_portfolio/s3apgjwqk6yvvrkaohyl",
            resourceType: "image",
            width: 0,
            height: 0,
            aspectRatio: "3 / 4",
        },
        pinned: true,
        order: 1,
    },
];
