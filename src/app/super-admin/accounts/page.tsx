import { createAdminClient } from "@/lib/supabase/server";
import { requireAdminPermission } from "@/lib/admin/auth";
import { AccountsControlClientView } from "./AccountsControlClientView";

export const dynamic = "force-dynamic";

export default async function AccountsControlPage() {
  await requireAdminPermission("users:suspend");
  const adminClient = (await createAdminClient()) as any;

  // Fetch users with profile IDs and restrictions
  const [usersRes, restrictionsRes, clientsRes, freelancersRes] = await Promise.all([
    adminClient
      .from("users")
      .select("id, email, role, profile_status, is_active, created_at, last_seen_at")
      .order("created_at", { ascending: false })
      .limit(200),
    adminClient
      .from("platform_settings")
      .select("*")
      .like("key", "restriction:%"),
    adminClient.from("client_profiles").select("id, user_id, business_verification_status"),
    adminClient.from("freelancer_profiles").select("id, user_id, identity_verification_status"),
  ]);

  const profileMap: Record<string, { type: "client" | "freelancer"; profileId: string }> = {};
  for (const cp of clientsRes.data || []) {
    if (cp.user_id) profileMap[cp.user_id] = { type: "client", profileId: cp.id };
  }
  for (const fp of freelancersRes.data || []) {
    if (fp.user_id) profileMap[fp.user_id] = { type: "freelancer", profileId: fp.id };
  }

  return (
    <AccountsControlClientView
      initialUsers={usersRes.data || []}
      restrictions={restrictionsRes.data || []}
      profileMap={profileMap}
    />
  );
}

