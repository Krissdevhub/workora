import { createAdminClient } from "@/lib/supabase/server";

export interface LogAdminActionParams {
  adminId: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  oldValues?: any;
  newValues?: any;
  notes?: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Append-only immutable admin audit logger.
 * Persists directly into `admin_audit_logs`.
 */
export async function logAdminAction(params: LogAdminActionParams): Promise<{ success: boolean; logId?: string }> {
  try {
    const adminClient = (await createAdminClient()) as any;

    const record: any = {
      admin_id: params.adminId,
      action: params.action,
      resource_type: params.resourceType,
      resource_id: params.resourceId || null,
      notes: params.notes || null,
      old_values: params.oldValues ?? null,
      new_values: params.newValues ?? null,
    };

    if (params.ipAddress) {
      // INET in postgres requires valid IP or null
      const cleanIp = params.ipAddress.split(",")[0].trim();
      if (/^(\d{1,3}\.){3}\d{1,3}$/.test(cleanIp) || /^[0-9a-fA-F:]+$/.test(cleanIp)) {
        record.ip_address = cleanIp;
      }
    }

    if (params.userAgent) {
      record.user_agent = params.userAgent.slice(0, 500);
    }

    const { data, error } = await adminClient
      .from("admin_audit_logs")
      .insert(record)
      .select("id")
      .single();

    if (error) {
      console.error("Failed to write to admin_audit_logs:", error);
      return { success: false };
    }

    return { success: true, logId: data?.id };
  } catch (err) {
    console.error("Exception writing admin audit log:", err);
    return { success: false };
  }
}

/**
 * Retrieve paginated audit logs with joined admin information
 */
export async function getAdminAuditLogs(options?: {
  page?: number;
  limit?: number;
  action?: string;
  resourceType?: string;
  adminId?: string;
  search?: string;
}) {
  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(100, Math.max(1, options?.limit || 25));
  const offset = (page - 1) * limit;

  const adminClient = (await createAdminClient()) as any;

  let query = adminClient
    .from("admin_audit_logs")
    .select("*, admin:users!admin_audit_logs_admin_id_fkey(id, email, role)", { count: "exact" })
    .order("created_at", { ascending: false });

  if (options?.action) {
    query = query.eq("action", options.action);
  }

  if (options?.resourceType) {
    query = query.eq("resource_type", options.resourceType);
  }

  if (options?.adminId) {
    query = query.eq("admin_id", options.adminId);
  }

  if (options?.search) {
    query = query.or(`action.ilike.%${options.search}%,resource_type.ilike.%${options.search}%,notes.ilike.%${options.search}%`);
  }

  const { data, count, error } = await query.range(offset, offset + limit - 1);

  if (error) {
    console.error("Failed to query admin_audit_logs:", error);
    return { logs: [], total: 0, page, limit, totalPages: 0 };
  }

  return {
    logs: data || [],
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

