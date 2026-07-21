import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { ResponsiveLayout } from "@/components/responsive-layout";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard — WORK CHAIN" },
      { name: "description", content: "Admin panel for WORK CHAIN platform management." },
      { property: "og:title", content: "Admin Dashboard — WORK CHAIN" },
      { property: "og:url", content: "/admin" },
    ],
    links: [{ rel: "canonical", href: "/admin" }],
  }),
  component: AdminPage,
});

function AdminPage() {
  return (
    <ResponsiveLayout>
      <AdminDashboard />
    </ResponsiveLayout>
  );
}
