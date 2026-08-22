import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAccount } from "wagmi";
import { MessageSquare, Gavel, ArrowRight, Inbox as InboxIcon } from "lucide-react";
import { listMyThreads } from "@/lib/appeals.functions";
import { shortAddress } from "@/lib/marketplace";
import { ESCROW_STATE_LABEL, type EscrowState } from "@/lib/escrow";

export const Route = createFileRoute("/dashboard/inbox")({
  head: () => ({
    meta: [
      { title: "Inbox — WORK CHAIN" },
      { name: "description", content: "All contract room conversations across your jobs in one place." },
      { property: "og:title", content: "Inbox — WORK CHAIN" },
      { property: "og:description", content: "All contract room conversations across your jobs in one place." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: InboxPage,
});

function timeAgo(iso: string | null) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function InboxPage() {
  const { address } = useAccount();
  const load = useServerFn(listMyThreads);

  const { data, isLoading } = useQuery({
    queryKey: ["inbox-threads", address],
    queryFn: () => load({ data: { viewer: address! } }),
    enabled: !!address,
    refetchInterval: 30_000,
  });

  const threads = data?.threads ?? [];

  return (
    <div>
      <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">Inbox</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Every contract conversation you're a party to. Reviewers only join once an appeal is opened.
      </p>

      <div className="mt-8 rounded-2xl border border-border bg-card overflow-hidden">
        {isLoading && (
          <div className="p-6 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        )}

        {!isLoading && threads.length === 0 && (
          <div className="p-12 text-center">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
              <InboxIcon className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-bold">No conversations yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              A contract room opens as soon as you're hired or you hire someone.
            </p>
            <Link
              to="/jobs"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-foreground text-background px-4 py-2 text-sm font-bold hover:-translate-y-px transition"
            >
              Browse the marketplace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {threads.map((t) => (
          <Link
            key={t.job_id}
            to="/jobs/$jobId"
            params={{ jobId: t.job_id }}
            className="flex items-start gap-4 border-b border-border p-4 sm:p-5 last:border-b-0 hover:bg-muted/60 transition"
          >
            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
              {t.appeal_open ? <Gavel className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate font-semibold">{t.title}</span>
                {t.appeal_open && (
                  <span className="shrink-0 rounded-full bg-foreground text-background px-2 py-0.5 text-[10px] font-bold uppercase">
                    Appeal
                  </span>
                )}
              </div>
              <div className="mt-0.5 truncate text-sm text-muted-foreground">
                {t.last_message ?? "No messages yet — say hello."}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-wide text-muted-foreground">
                <span className="font-bold">You: {t.role}</span>
                {t.counterparty && <span className="font-mono normal-case">{shortAddress(t.counterparty)}</span>}
                {t.escrow_state && (
                  <span>
                    {ESCROW_STATE_LABEL[t.escrow_state as EscrowState] ?? t.escrow_state}
                  </span>
                )}
                <span>{t.message_count} messages</span>
              </div>
            </div>
            <div className="shrink-0 text-xs text-muted-foreground">{timeAgo(t.last_message_at)}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
