import { redirect } from "next/navigation";
import { getViewerProfile, isAdmin } from "@/lib/viewerProfile";

export default async function PersonasRedirectPage() {
  const profile = await getViewerProfile();
  if (!profile) redirect("/login?next=/personas");
  if (isAdmin(profile)) redirect("/admin/personas");
  redirect("/inbox");
}
