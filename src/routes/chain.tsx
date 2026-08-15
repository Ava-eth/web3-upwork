import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { L2 } from "@/lib/l2-chain";

export const Route = createFileRoute("/chain")({
  component: ChainLayout,
});

const tabs = [
  { to: "/chain", label: "Network", exact: true },
  { to: "/chain/explorer", label: "Explorer", exact: false },
  { to: "/chain/bridge", label: "Bridge", exact: false },
  { to: "/chain/validators", label: "Validators", exact: false },
];

function ChainLayout() {
  return (
    <ResponsiveLayout>
      <div className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
          <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            OP Stack L2 · chain {L2.chainId}
          </div>
          <h1 className="mt-1 font-display font-black text-2xl sm:text-4xl tracking-tight">{L2.name}</h1>
          <nav className="mt-5 flex flex-wrap gap-1">
            {tabs.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                activeOptions={{ exact: t.exact }}
                className="rounded-md px-3.5 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition"
                activeProps={{ className: "bg-foreground text-background hover:bg-foreground hover:text-background" }}
              >
                {t.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12">
        <Outlet />
      </div>
    </ResponsiveLayout>
  );
}
