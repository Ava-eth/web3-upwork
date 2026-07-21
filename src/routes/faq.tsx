import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-layout";
import { FaqAccordion } from "@/components/faq-accordion";

export const Route = createFileRoute("/faq")({
  component: FaqPage,
  head: () => ({
    meta: [
      { title: "Frequently Asked Questions — Revoke" },
      { name: "description", content: "Answers to common questions about token approvals, wallet security and Revoke." },
      { property: "og:title", content: "FAQ — Revoke" },
      { property: "og:description", content: "Answers to common questions about token approvals and wallet security." },
    ],
  }),
});

function FaqPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-4xl px-6 py-16">
        <h1 className="font-display font-bold text-4xl md:text-5xl leading-tight">Frequently Asked Questions</h1>
        <div className="mt-12">
          <FaqAccordion />
        </div>
      </div>
    </SiteShell>
  );
}
