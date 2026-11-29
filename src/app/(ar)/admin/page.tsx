import type { Metadata } from "next";
import { isAdminAuthenticated, isUsingDefaultDevPassword } from "@/lib/cms/auth";
import { getActiveStorageDriver } from "@/lib/cms/repository";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin CMS",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  return (
    <AdminDashboard
      initialAuthenticated={authenticated}
      storageDriver={getActiveStorageDriver()}
      usingDefaultPassword={isUsingDefaultDevPassword()}
    />
  );
}
