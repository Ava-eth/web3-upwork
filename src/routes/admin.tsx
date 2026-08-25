import { createFileRoute, useRouter } from "@tanstack/react-router";
import { UnifiedAdminDashboard } from "@/components/admin/unified-admin-dashboard";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { Component, type ReactNode } from "react";
import { ShieldAlert, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

class AdminErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error("Admin Dashboard Caught Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-2xl p-8 my-12 bg-card border border-destructive/30 rounded-2xl text-center space-y-4 shadow-lg">
          <ShieldAlert className="w-12 h-12 text-destructive mx-auto" />
          <h2 className="text-2xl font-black font-display tracking-tight text-foreground">
            Admin Panel Exception
          </h2>
          <p className="text-xs text-muted-foreground max-w-lg mx-auto leading-relaxed">
            An unexpected error occurred while loading the admin dashboard state.
          </p>
          {this.state.error && (
            <div className="p-4 bg-muted/60 rounded-xl text-left font-mono text-xs text-destructive overflow-x-auto border border-border">
              <strong>{this.state.error.name}:</strong> {this.state.error.message}
            </div>
          )}
          <div className="pt-2">
            <Button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="gap-2 font-bold"
            >
              <RefreshCw className="h-4 w-4" /> Reload Admin Panel
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Unified Admin Dashboard — WORK CHAIN" },
      { name: "description", content: "Comprehensive admin panel for WORK CHAIN platform management - WNS, Faucet, Chain, Marketplace, Appeals, and Users." },
      { property: "og:title", content: "Unified Admin Dashboard — WORK CHAIN" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  errorComponent: ({ error, reset }: { error: Error; reset: () => void }) => {
    const router = useRouter();
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-2xl p-8 my-12 bg-card border border-destructive/30 rounded-2xl text-center space-y-4 shadow-lg">
          <ShieldAlert className="w-12 h-12 text-destructive mx-auto" />
          <h2 className="text-2xl font-black font-display tracking-tight text-foreground">
            Admin Route Error
          </h2>
          <p className="text-xs text-muted-foreground max-w-lg mx-auto">
            {error?.message ?? "Failed to initialize the admin dashboard."}
          </p>
          <Button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="gap-2 font-bold"
          >
            <RefreshCw className="h-4 w-4" /> Try Again
          </Button>
        </div>
      </ResponsiveLayout>
    );
  },
  component: AdminPage,
});

function AdminPage() {
  return (
    <ResponsiveLayout>
      <AdminErrorBoundary>
        <UnifiedAdminDashboard />
      </AdminErrorBoundary>
    </ResponsiveLayout>
  );
}
