import { Plus, Trash2, Award } from "lucide-react";
import type { Certification } from "@/lib/marketplace";

export function CertificationsEditor({
  value,
  onChange,
}: {
  value: Certification[];
  onChange: (next: Certification[]) => void;
}) {
  const update = (i: number, patch: Partial<Certification>) =>
    onChange(value.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));

  return (
    <div className="space-y-3">
      {value.length === 0 && (
        <p className="text-xs text-muted-foreground">No certifications yet.</p>
      )}

      {value.map((cert, i) => (
        <div key={i} className="rounded-xl border border-border bg-background p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
              <Award className="h-3.5 w-3.5" /> Certification {i + 1}
            </div>
            <button
              type="button"
              onClick={() => onChange(value.filter((_, idx) => idx !== i))}
              className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-destructive transition"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              className="input" placeholder="Name (e.g. Certified Solidity Developer)"
              value={cert.name ?? ""} onChange={(e) => update(i, { name: e.target.value })}
            />
            <input
              className="input" placeholder="Issuer (e.g. ConsenSys)"
              value={cert.issuer ?? ""} onChange={(e) => update(i, { issuer: e.target.value })}
            />
            <input
              className="input" placeholder="Year (e.g. 2024)"
              value={cert.year ?? ""} onChange={(e) => update(i, { year: e.target.value })}
            />
            <input
              className="input" placeholder="Credential URL"
              value={cert.url ?? ""} onChange={(e) => update(i, { url: e.target.value })}
            />
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange([...value, { name: "", issuer: "", year: "", url: "" }].slice(0, 20))}
        className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold hover:bg-muted transition"
      >
        <Plus className="h-3.5 w-3.5" /> Add certification
      </button>
    </div>
  );
}
