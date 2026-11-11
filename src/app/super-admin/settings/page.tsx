import { getAdminPlatformSettings } from "@/app/actions/super-admin";
import { PlatformSettingsClientView } from "./PlatformSettingsClientView";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getAdminPlatformSettings();
  return <PlatformSettingsClientView settings={settings} />;
}

