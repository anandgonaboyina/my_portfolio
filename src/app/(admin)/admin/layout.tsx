import { currentUser } from "@clerk/nextjs/server";
import { getPrimaryUserEmail, isUserAuthorizedAdmin } from "@/lib/auth";
import AdminSideBar from "@/components/AdminSideBar";
import AdminModeToggle from "@/components/admin/AdminModeToggle";
import AdminGateOverlay from "@/components/admin/AdminGateOverlay";
import { ToastProvider } from "@/components/admin/Toast";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    const user = await currentUser();

    // Unauthenticated visitors see a purely static blurred placeholder shell + compact sign-in modal.
    // Zero MongoDB or private admin API calls are executed.
    if (!user) {
        return <AdminGateOverlay mode="signed_out" />;
    }

    const userEmail = getPrimaryUserEmail(user);
    const authorized = isUserAuthorizedAdmin(user);

    if (!authorized) {
        const missingEnv = !process.env.ADMIN_EMAIL && !process.env.ADMIN_USER_ID;
        return (
            <AdminGateOverlay
                mode="denied"
                userEmail={userEmail}
                missingEnv={missingEnv}
            />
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
