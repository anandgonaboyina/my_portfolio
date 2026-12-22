import { redirect } from "next/navigation";

export default function LegacyAdminLifeRedirect() {
    redirect("/admin/gallery");
}
