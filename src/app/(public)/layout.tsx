import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let currentUser = null;

  if (user) {
    const { data: userRecord } = await adminClient
      .from("users")
      .select("role, onboarding_completed")
      .eq("id", user.id)
      .maybeSingle();

    let profileData: any = null;
    if (userRecord?.role === "client") {
      const { data } = await adminClient
        .from("client_profiles")
        .select("full_name, avatar_url, company_name")
        .eq("user_id", user.id)
        .maybeSingle();
      profileData = data;
    } else {
      const { data } = await adminClient
        .from("freelancer_profiles")
        .select("full_name, avatar_url")
        .eq("user_id", user.id)
        .maybeSingle();
      profileData = data;
    }

    currentUser = {
      id: user.id,
      email: user.email,
      role: userRecord?.role || "client",
      fullName:
        profileData?.full_name ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "Workspace Member",
      avatarUrl:
        profileData?.avatar_url ||
        user.user_metadata?.avatar_url ||
        null,
      gender: (user.user_metadata?.gender as "male" | "female") || "male",
    };
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar currentUser={currentUser} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
