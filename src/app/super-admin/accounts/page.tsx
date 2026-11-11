import { createAdminClient } from "@/lib/supabase/server";
import { requireAdminPermission } from "@/lib/admin/auth";
import { AccountsControlClientView } from "./AccountsControlClientView";

export const dynamic = "force-dynamic";

export default async function AccountsControlPage() {
  await requireAdminPermission("users:suspend");
  const adminClient = (await createAdminClient()) as any;

  // Fetch users with any active suspension or recent restrictions
  const [usersRes, restrictionsRes] = await Promise.all([
    adminClient
      .from("users")
      .select("id, email, role, profile_status, is_active, created_at, last_seen_at")
      .order("created_at", { ascending: false })
      .limit(50),
    adminClient
      .from("platform_settings")
      .select("*")
      .like("key", "restriction:%"),
  ]);

  return (
    <AccountsControlClientView
      initialUsers={usersRes.data || []}
      restrictions={restrictionsRes.data || []}
    />
  );
}

