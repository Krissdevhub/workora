import { getAdminVerificationQueue } from "@/app/actions/super-admin";
import { VerificationsClientView } from "./VerificationsClientView";

export const dynamic = "force-dynamic";

export default async function AdminVerificationsPage() {
  const queue = await getAdminVerificationQueue();
  return <VerificationsClientView queue={queue} />;
}

