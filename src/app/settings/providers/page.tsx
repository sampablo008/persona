import { redirect } from "next/navigation";
import { getViewerProfile, isAdmin } from "@/lib/viewerProfile";

export default async function ProvidersRedirectPage() {
  const profile = await getViewerProfile();
  if (!profile) redirect("/login");
  if (isAdmin(profile)) redirect("/admin/providers");
  redirect("/settings");
}
