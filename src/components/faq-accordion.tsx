import { FAQS } from "@/lib/faq-data";

export function FaqAccordion() {
  return (
    <div className="divide-y divide-border border-t border-border">
      {FAQS.map((f) => (
        <details key={f.q} className="group py-6">
          <summary className="cursor-pointer list-none flex items-start justify-between gap-6">
            <span className="font-display font-bold text-lg md:text-xl">{f.q}</span>
            <span className="text-2xl leading-none text-muted-foreground group-open:rotate-45 transition-transform">+</span>
          </summary>
          <p className="mt-4 text-muted-foreground leading-relaxed">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
