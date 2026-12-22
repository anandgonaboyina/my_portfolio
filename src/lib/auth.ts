import { auth, currentUser } from "@clerk/nextjs/server";
import type { User } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

function parseAllowList(raw?: string): string[] {
    if (!raw) return [];
    return raw
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);
}

function getAllowedAdminEmails(): string[] {
    return parseAllowList(process.env.ADMIN_EMAIL);
}

function getAllowedAdminUserIds(): string[] {
    if (!process.env.ADMIN_USER_ID) return [];
    return process.env.ADMIN_USER_ID.split(",")
        .map((item) => item.trim())
        .filter(Boolean);
}

export function isUserAuthorizedAdmin(user: User): boolean {
    const allowedEmails = getAllowedAdminEmails();
    const allowedUserIds = getAllowedAdminUserIds();

    if (allowedEmails.length === 0 && allowedUserIds.length === 0) {
        console.warn(
            "[auth] Neither ADMIN_EMAIL nor ADMIN_USER_ID is set in environment variables. Denying admin access (fail-closed)."
        );
        return false;
    }

    if (allowedUserIds.length > 0 && allowedUserIds.includes(user.id)) {
        return true;
    }

    if (allowedEmails.length > 0) {
        const userEmails = user.emailAddresses
            .map((addr) => addr.emailAddress.toLowerCase())
            .filter(Boolean);
        return userEmails.some((email) => allowedEmails.includes(email));
    }

    return false;
}

export function getPrimaryUserEmail(user: User): string {
    const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
    return primary?.emailAddress || user.emailAddresses[0]?.emailAddress || "";
}

export async function requireAdminApi(): Promise<
    | { authorized: true; user: User; email: string; response: null }
    | { authorized: false; user: null; email: null; response: NextResponse }
> {
    const { userId } = await auth();
    if (!userId) {
        return {
            authorized: false,
            user: null,
            email: null,
            response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
        };
    }

    const user = await currentUser();
    if (!user) {
        return {
            authorized: false,
            user: null,
            email: null,
            response: NextResponse.json({ error: "Unable to verify user session." }, { status: 401 }),
        };
    }

    if (!isUserAuthorizedAdmin(user)) {
        return {
            authorized: false,
            user: null,
            email: null,
            response: NextResponse.json(
                { error: "Forbidden. You are not authorized to modify portfolio data." },
                { status: 403 }
            ),
        };
    }

    return {
        authorized: true,
        user,
        email: getPrimaryUserEmail(user),
        response: null,
    };
}
