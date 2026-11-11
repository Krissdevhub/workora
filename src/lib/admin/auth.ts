import { createClient, createAdminClient } from "@/lib/supabase/server";
import {
  AdminRole,
  AdminPermission,
  ROLE_PERMISSIONS,
  AdminSession,
  hasAdminPermission,
} from "./types";

export * from "./types";

/**
 * Super Admin emails fallback list
 */
const DEFAULT_SUPER_ADMIN_EMAILS = [
  "partnerships@krissdevhub.dev",
  "krishnapandey19062004@gmail.com",
];

/**
 * Resolves the admin user session and verifies RBAC roles
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  try {
    const supabase = (await createClient()) as any;
    const adminClient = (await createAdminClient()) as any;

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return null;
    }

    // Query user in database
    const { data: dbUser, error: dbError } = await adminClient
      .from("users")
      .select("id, email, role, profile_status, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (dbError || !dbUser) {
      return null;
    }

    const email = (dbUser.email || user.email || "").toLowerCase();
    const envSuperAdmins = (process.env.SUPER_ADMIN_EMAILS || "")
      .toLowerCase()
      .split(",")
      .map((e) => e.trim())
      .filter(Boolean);

    const allSuperAdmins = [...DEFAULT_SUPER_ADMIN_EMAILS, ...envSuperAdmins];
    const isOwnerEmail = allSuperAdmins.includes(email);

    // If not role='admin' in db AND not an owner email, unauthorized
    if (dbUser.role !== "admin" && !isOwnerEmail) {
      return null;
    }

    // If account suspended or inactive
    if (dbUser.profile_status === "suspended" || dbUser.profile_status === "banned" || dbUser.is_active === false) {
      return null;
    }

    // Check custom role assignments in platform_settings
    let assignedRole: AdminRole = isOwnerEmail ? "SUPER_ADMIN" : "ADMIN";

    try {
      const { data: roleSetting } = await adminClient
        .from("platform_settings")
        .select("value_json")
        .eq("key", "admin_role_assignments")
        .maybeSingle();

      if (roleSetting?.value_json && typeof roleSetting.value_json === "object") {
        const customRole = roleSetting.value_json[dbUser.id] || roleSetting.value_json[email];
        if (customRole && ROLE_PERMISSIONS[customRole as AdminRole]) {
          assignedRole = customRole as AdminRole;
        }
      }
    } catch {
      // Fallback to default
    }

    const permissions = ROLE_PERMISSIONS[assignedRole] || [];

    return {
      userId: dbUser.id,
      email: email,
      role: assignedRole,
      dbRole: dbUser.role || "admin",
      permissions,
      isSuperAdmin: assignedRole === "SUPER_ADMIN",
    };
  } catch (error) {
    console.error("Failed to resolve admin session:", error);
    return null;
  }
}

/**
 * Server guard: throws or returns error if admin session lacks permission
 */
export async function requireAdminPermission(permission: AdminPermission): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("UNAUTHORIZED: Active administrator session required.");
  }

  if (!hasAdminPermission(session.role, permission)) {
    throw new Error(`FORBIDDEN: Insufficient administrator permissions for ${permission}. Required role elevation.`);
  }

  return session;
}

/**
 * Server guard strictly requiring SUPER_ADMIN role
 */
export async function requireSuperAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    throw new Error("FORBIDDEN: Operation restricted to Workora Super Administrators only.");
  }
  return session;
}
