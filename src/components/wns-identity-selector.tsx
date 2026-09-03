import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { AtSign, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  fullName,
  getPreferredWnsLabel,
  listWnsLabelsForAddress,
  lookupName,
  setPreferredWnsLabel,
  syncWnsProfileIdentity,
} from "@/lib/wns";

/** Lets a wallet that owns several .work names pick the one displayed across WorkChain. */
export function WnsIdentitySelector({ address }: { address?: string }) {
  const qc = useQueryClient();
  const [preferred, setPreferred] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const current = getPreferredWnsLabel(address);
    setPreferred(current);
    setSelected(current ?? "");
  }, [address]);

  const names = useQuery({
    queryKey: ["wns-identity-options", address],
    enabled: !!address,
    retry: false,
    queryFn: async () => {
      const labels = await listWnsLabelsForAddress(address!);
      const records = await Promise.all(
        labels.map((label) => lookupName(label).catch(() => null)),
      );
      return records
        .filter((r): r is NonNullable<typeof r> => !!r)
        .filter((r) => r.taken && r.owner.toLowerCase() === address!.toLowerCase())
        .map((r) => r.label);
    },
  });

  const options = names.data ?? [];

  async function apply() {
    if (!address || !selected) return;
    setSaving(true);
    try {
      setPreferredWnsLabel(selected, address);
      await syncWnsProfileIdentity(address, selected);
      setPreferred(selected);
      await qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success(`${fullName(selected)} is now your displayed identity.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update identity.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div>
        <h2 className="font-bold">Displayed .work name</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Own more than one name? Choose which one replaces your wallet address everywhere on WorkChain.
        </p>
      </div>

      {!address ? (
        <p className="text-sm text-muted-foreground">Connect your wallet to manage your names.</p>
      ) : names.isLoading ? (
        <p className="text-sm text-muted-foreground">Loading your names…</p>
      ) : options.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center">
          <AtSign className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">No .work names found for this wallet.</p>
          <Link to="/dashboard/names" className="mt-1 inline-block text-sm font-semibold text-primary hover:underline">
            Register a name
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 block">
            <div className="text-xs font-semibold mb-1">Your names</div>
            <select className="input" value={selected} onChange={(e) => setSelected(e.target.value)}>
              <option value="">Wallet address (no name)</option>
              {options.map((label) => (
                <option key={label} value={label}>
                  {fullName(label)}
                  {preferred === label ? " — displayed" : ""}
                </option>
              ))}
            </select>
          </label>
          <Button type="button" onClick={apply} disabled={saving || !selected || selected === preferred}>
            <Check className="h-4 w-4" />
            {saving ? "Saving…" : "Set as displayed"}
          </Button>
        </div>
      )}

      {options.length > 0 && (
        <Link to="/dashboard/names" className="inline-block text-xs font-semibold text-primary hover:underline">
          Manage all names in Work Name Service →
        </Link>
      )}
    </div>
  );
}
