import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import Link from "next/link";
import { getPrimaryUserEmail, isUserAuthorizedAdmin } from "@/lib/auth";
import AdminSideBar from "@/components/AdminSideBar";
import AdminModeToggle from "@/components/admin/AdminModeToggle";
import { ToastProvider } from "@/components/admin/Toast";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    const user = await currentUser();
    if (!user) {
        redirect("/sign-in");
    }

    const userEmail = getPrimaryUserEmail(user);
    const authorized = isUserAuthorizedAdmin(user);

    if (!authorized) {
        const missingEnv = !process.env.ADMIN_EMAIL && !process.env.ADMIN_USER_ID;
        return (
            <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-8 text-center">
                <div className="w-20 h-20 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mb-6">
                    <svg className="w-10 h-10 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                    </svg>
                </div>
                <h1 className="text-3xl sm:text-4xl font-extrabold mb-3 text-rose-400">
                    Access Restricted
                </h1>
                <p className="text-base sm:text-lg text-slate-300 max-w-lg mb-6 leading-relaxed">
                    {missingEnv ? (
                        <>
                            Admin authorization is not configured yet. Set{" "}
                            <code className="px-1.5 py-0.5 rounded bg-slate-800 text-blue-300 font-mono text-sm">
                                ADMIN_EMAIL
                            </code>{" "}
                            (or{" "}
                            <code className="px-1.5 py-0.5 rounded bg-slate-800 text-blue-300 font-mono text-sm">
                                ADMIN_USER_ID
                            </code>
                            ) in <code className="font-mono text-sm">.env</code> and restart the server.
                        </>
                    ) : (
                        <>
                            This admin workspace is restricted strictly to the portfolio owner.
                            <br />
                            <br />
                            Signed in as: <span className="font-bold text-white">{userEmail}</span>
                        </>
                    )}
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                    <SignOutButton>
                        <button
                            type="button"
                            className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition cursor-pointer"
                        >
                            Sign Out
                        </button>
                    </SignOutButton>
                    <Link
                        href="/"
                        className="bg-slate-800 text-slate-200 px-6 py-3 rounded-xl font-bold hover:bg-slate-700 transition"
                    >
                        Return to Portfolio
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <ToastProvider>
            <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
                <AdminSideBar userEmail={userEmail} />
                <main className="flex-1 min-w-0 p-3 sm:p-5 lg:p-7 max-w-6xl w-full mx-auto overflow-x-clip">
                    <AdminModeToggle />
                    {children}
                </main>
            </div>
        </ToastProvider>
    );
}
