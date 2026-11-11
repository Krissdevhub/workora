import { getAdminAuditLogs } from "@/lib/admin/audit";
import { AuditLogsClientView } from "./AuditLogsClientView";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string; resourceType?: string; search?: string; page?: string }>;
}) {
  const resolved = await searchParams;
  const data = await getAdminAuditLogs({
    action: resolved.action,
    resourceType: resolved.resourceType,
    search: resolved.search,
    page: resolved.page ? parseInt(resolved.page) : 1,
    limit: 25,
  });

  return <AuditLogsClientView initialData={data} />;
}

