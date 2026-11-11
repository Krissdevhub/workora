export type AdminRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "FINANCE_ADMIN"
  | "MODERATOR"
  | "SUPPORT_AGENT"
  | "VERIFICATION_REVIEWER";

export type AdminPermission =
  | "users:read"
  | "users:manage"
  | "users:suspend"
  | "users:delete"
  | "projects:read"
  | "projects:moderate"
  | "projects:delete"
  | "contracts:read"
  | "contracts:override"
  | "finance:read"
  | "finance:withdrawals"
  | "finance:refunds"
  | "finance:override"
  | "reviews:read"
  | "reviews:moderate" // STRICT: only SUPER_ADMIN can moderate
  | "disputes:read"
  | "disputes:resolve"
  | "verifications:read"
  | "verifications:decide"
  | "notifications:broadcast"
  | "settings:read"
  | "settings:manage"
  | "admins:read"
  | "admins:manage"
  | "audit:read";

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  SUPER_ADMIN: [
    "users:read",
    "users:manage",
    "users:suspend",
    "users:delete",
    "projects:read",
    "projects:moderate",
    "projects:delete",
    "contracts:read",
    "contracts:override",
    "finance:read",
    "finance:withdrawals",
    "finance:refunds",
    "finance:override",
    "reviews:read",
    "reviews:moderate",
    "disputes:read",
    "disputes:resolve",
    "verifications:read",
    "verifications:decide",
    "notifications:broadcast",
    "settings:read",
    "settings:manage",
    "admins:read",
    "admins:manage",
    "audit:read",
  ],
  ADMIN: [
    "users:read",
    "users:manage",
    "users:suspend",
    "projects:read",
    "projects:moderate",
    "contracts:read",
    "finance:read",
    "finance:withdrawals",
    "reviews:read",
    "disputes:read",
    "disputes:resolve",
    "verifications:read",
    "verifications:decide",
    "notifications:broadcast",
    "settings:read",
    "admins:read",
    "audit:read",
  ],
  FINANCE_ADMIN: [
    "users:read",
    "contracts:read",
    "finance:read",
    "finance:withdrawals",
    "finance:refunds",
    "finance:override",
    "audit:read",
  ],
  MODERATOR: [
    "users:read",
    "projects:read",
    "projects:moderate",
    "reviews:read",
    "verifications:read",
    "audit:read",
  ],
  SUPPORT_AGENT: [
    "users:read",
    "projects:read",
    "contracts:read",
    "disputes:read",
    "disputes:resolve",
    "finance:read",
    "reviews:read",
    "audit:read",
  ],
  VERIFICATION_REVIEWER: [
    "users:read",
    "verifications:read",
    "verifications:decide",
    "audit:read",
  ],
};

export interface NavItem {
  name: string;
  href: string;
  icon: any;
  exact?: boolean;
  badge?: string;
  badgeColor?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export interface AdminSession {
  userId: string;
  email: string;
  role: AdminRole;
  dbRole: string;
  permissions: AdminPermission[];
  isSuperAdmin: boolean;
}

/**
 * Checks if a role has a given permission
 */
export function hasAdminPermission(role: AdminRole, permission: AdminPermission): boolean {
  const permissions = ROLE_PERMISSIONS[role] || [];
  return permissions.includes(permission);
}

