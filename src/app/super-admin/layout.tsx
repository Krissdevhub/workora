import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin/auth";
import { SuperAdminSidebar } from "@/components/super-admin/SuperAdminSidebar";
import { SuperAdminHeader } from "@/components/super-admin/SuperAdminHeader";

export const metadata = {
  title: "Workora Super Admin Operations",
  description: "Enterprise administrative command center for Workora freelance marketplace",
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

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex font-sans antialiased">
      {/* Super Admin Navigation Sidebar */}
      <SuperAdminSidebar session={session} />

      {/* Main Command Center Stage */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#070B14]">
        <SuperAdminHeader session={session} />
        <main className="flex-1 overflow-y-auto p-5 md:p-6 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
