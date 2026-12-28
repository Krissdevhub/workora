import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { SuperAdminSidebar } from "@/components/super-admin/SuperAdminSidebar";
import { SuperAdminHeader } from "@/components/super-admin/SuperAdminHeader";

export const metadata = {
  title: "WEYVORA Super Admin Operations",
  description: "Enterprise administrative command center for WEYVORA freelance marketplace",
};

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();

  if (!session) {
    redirect("/login?redirectTo=/super-admin");
  }

  let paymentsLive = process.env.PAYMENT_PROVIDER_ENABLED === "true";
  try {
    const adminClient = (await createAdminClient()) as any;
    const { data: settingsRows } = await adminClient
      .from("platform_settings")
      .select("key, value")
      .in("key", ["payment_enabled", "payment_collection_enabled"]);

    if (Array.isArray(settingsRows)) {
      const enabledRow = settingsRows.find(
        (r: any) =>
          (r.key === "payment_collection_enabled" || r.key === "payment_enabled") &&
          r.value === "true"
      );
      if (enabledRow) paymentsLive = true;
    }
  } catch {
    // Default safely
  }

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex font-sans antialiased">
      {/* Super Admin Navigation Sidebar */}
      <SuperAdminSidebar session={session} />

      {/* Main Command Center Stage */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#070B14]">
        <SuperAdminHeader session={session} paymentsLive={paymentsLive} />
        <main className="flex-1 overflow-y-auto p-5 md:p-6 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
