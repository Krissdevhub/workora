import { createAdminClient } from "@/lib/supabase/server";
import { requireAdminPermission } from "@/lib/admin/auth";
import { ServicesClientView } from "./ServicesClientView";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  await requireAdminPermission("projects:read");
  const adminClient = (await createAdminClient()) as any;

  const { data: categories } = await adminClient
    .from("categories")
    .select("id, name, slug, icon, is_active, created_at")
    .order("name", { ascending: true });

  return <ServicesClientView categories={categories || []} />;
}
