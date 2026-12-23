import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/mongodb";
import { getPrimaryUserEmail, isUserAuthorizedAdmin } from "@/lib/auth";
import { getUserAccessState } from "@/lib/data";
import { generateSignedMediaUrl } from "@/lib/cloudinary";
import ResourceItem from "@/models/ResourceItem";
import Purchase from "@/models/Purchase";

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await params;
        await connectDB();

        const resource = await ResourceItem.findOne({ slug: slug.toLowerCase() }).lean();
        if (!resource) {
            return NextResponse.json({ error: "Resource not found." }, { status: 404 });
        }

        // Check if caller is authenticated / admin
        const { userId } = await auth();
        const user = userId ? await currentUser() : null;
        const isAdmin = user ? isUserAuthorizedAdmin(user) : false;

        if (!resource.published && !isAdmin) {
            return NextResponse.json({ error: "Resource not found." }, { status: 404 });
        }

        // 1. FREE resource — direct public access
        if (resource.access === "free") {
            let downloadUrl: string | null = null;
            if (resource.allowDownload && resource.media?.publicId) {
                try {
                    const signed = generateSignedMediaUrl({
                        publicId: resource.media.publicId,
                        resourceType: resource.media.resourceType,
                        deliveryType: resource.media.deliveryType || "upload",
                        expiresInSeconds: 600,
                        attachment: true,
                    });
                    downloadUrl = signed.url;
                } catch {
                    downloadUrl = resource.media.url || null;
                }
            }

            return NextResponse.json({
                granted: true,
                access: "free",
                type: resource.type,
                allowDownload: Boolean(resource.allowDownload),
                resourceType: resource.media?.resourceType || "raw",
                url: resource.media?.url || "",
                downloadUrl,
                contentMarkdown: resource.contentMarkdown || "",
                expiresAt: null,
            });
        }

        // 2. PAID resource — require Clerk authentication
        if (!userId || !user) {
            return NextResponse.json(
                {
                    granted: false,
                    error: "Sign in with Google to verify access to this paid resource.",
                    code: "AUTH_REQUIRED",
                    priceINR: resource.priceINR,
                    previewUrl: resource.previewUrl || "",
                    previewExcerpt: resource.previewExcerpt || "",
                },
                { status: 401 }
            );
        }

        // 3. Verify active Purchase or All-Access Pass (or allow admin preview)
        if (!isAdmin) {
            const email = getPrimaryUserEmail(user).toLowerCase();
            const accessState = await getUserAccessState(user.id, email);
            const hasActiveAllAccess = Boolean(accessState.allAccess?.active);

            if (!hasActiveAllAccess) {
                const clauses: Array<Record<string, unknown>> = [{ clerkUserId: user.id }];
                if (email) clauses.push({ userEmail: email });
                const now = new Date();

                const purchase = await Purchase.findOne({
                    resourceId: resource._id,
                    status: "completed",
                    $and: [
                        { $or: clauses },
                        {
                            $or: [
                                { expiresAt: null },
                                { expiresAt: { $exists: false } },
                                { expiresAt: { $gt: now } },
                            ],
                        },
                    ],
                });

                if (!purchase) {
                    return NextResponse.json(
                        {
                            granted: false,
                            error: "You have not unlocked this resource yet.",
                            code: "PURCHASE_REQUIRED",
                            priceINR: resource.priceINR,
                            previewUrl: resource.previewUrl || "",
                            previewExcerpt: resource.previewExcerpt || "",
                        },
                        { status: 403 }
                    );
                }

                // Auto-bind clerkUserId if this purchase was pre-granted by admin email
                if (!purchase.clerkUserId) {
                    purchase.clerkUserId = user.id;
                    await purchase.save();
                }
            }
        }

        // 4. Generate short-lived signed Cloudinary URL (~10 minutes)
        let signedUrl = resource.media?.url || "";
        let downloadUrl: string | null = null;
        let expiresAt: string | null = null;

        if (resource.media?.publicId) {
            const deliveryType = resource.media.deliveryType || "authenticated";
            const viewSigned = generateSignedMediaUrl({
                publicId: resource.media.publicId,
                resourceType: resource.media.resourceType,
                deliveryType,
                expiresInSeconds: 600,
                attachment: false,
            });
            signedUrl = viewSigned.url;
            expiresAt = viewSigned.expiresAt;

            if (resource.allowDownload) {
                const dlSigned = generateSignedMediaUrl({
                    publicId: resource.media.publicId,
                    resourceType: resource.media.resourceType,
                    deliveryType,
                    expiresInSeconds: 600,
                    attachment: true,
                });
                downloadUrl = dlSigned.url;
            }
        }

        return NextResponse.json({
            granted: true,
            access: "paid",
            type: resource.type,
            allowDownload: Boolean(resource.allowDownload),
            resourceType: resource.media?.resourceType || "raw",
            url: signedUrl,
            downloadUrl,
            contentMarkdown: resource.contentMarkdown || "",
            expiresAt,
        });
    } catch (error) {
        console.error("[api/resources/[slug]/access] GET error:", error);
        return NextResponse.json(
            { error: "Failed to verify resource access." },
            { status: 500 }
        );
    }
}
