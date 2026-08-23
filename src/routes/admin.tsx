import { createFileRoute } from "@tanstack/react-router";
import { UnifiedAdminDashboard } from "@/components/admin/unified-admin-dashboard";
import { ResponsiveLayout } from "@/components/responsive-layout";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Unified Admin Dashboard — WORK CHAIN" },
      { name: "description", content: "Comprehensive admin panel for WORK CHAIN platform management - WNS, Faucet, Chain, Marketplace, Appeals, and Users." },
      { property: "og:title", content: "Unified Admin Dashboard — WORK CHAIN" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  return (
    <ResponsiveLayout>
      <UnifiedAdminDashboard />
    </ResponsiveLayout>
  );
}
