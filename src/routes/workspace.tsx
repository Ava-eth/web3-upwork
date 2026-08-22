import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/workspace")({
  head: () => ({
    meta: [
      { title: "Workspace — WORK CHAIN" },
      { name: "description", content: "Manage organisations, clients, projects, teams and builders." },
      { property: "og:title", content: "Workspace — WORK CHAIN" },
      { property: "og:description", content: "Manage organisations, clients, projects, teams and builders." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard/workspace" });
  },
});
