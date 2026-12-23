import { clerkMiddleware } from "@clerk/nextjs/server";

// Route-level admin gates handle /admin with a safe static blurred preview shell & compact modal.
// Every mutation/admin API route still enforces requireAdminApi() strictly on the server.
export default clerkMiddleware();

export const config = {
    matcher: [
        // Skip Next.js internals and all static files, unless found in search params
        "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
        // Always run for API routes
        "/(api|trpc)(.*)",
        // Always run for Clerk-specific frontend API routes
        "/__clerk/(.*)",
    ],
};
