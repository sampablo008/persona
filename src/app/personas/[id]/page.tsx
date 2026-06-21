import { redirect } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

export default async function PersonaEditRedirectPage({ params }: Props) {
  const { id } = await params;
  redirect(`/admin/personas/${id}`);
}
