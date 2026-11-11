import { getAdminUsersList } from "@/app/actions/super-admin";
import { AdminsClientView } from "./AdminsClientView";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const admins = await getAdminUsersList();
  return <AdminsClientView admins={admins} />;
}

