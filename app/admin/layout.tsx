import { AdminHeader } from "@/features/admin";
import { checkAdminRouteAccess } from "@/features/admin/admin-access";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const access = await checkAdminRouteAccess();

  if (access === "anonymous") {
    redirect("/login");
  }
  if (access === "denied") {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader />
      <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
