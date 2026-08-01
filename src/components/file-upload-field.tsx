import { useRef, useState } from "react";
import { Upload, Loader2, X, Check } from "lucide-react";
import { uploadProfileFile, type UploadKind } from "@/lib/storage";

type Props = {
  address?: string;
  kind: UploadKind;
  accept?: string;
  value: string;
  onUploaded: (result: { url: string; filename: string }) => void;
  onClear?: () => void;
  /** Show a square image preview instead of a filename chip. */
  preview?: "image" | "banner" | "none";
  hint?: string;
};

export function FileUploadField({
  address, kind, accept, value, onUploaded, onClear, preview = "none", hint,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handle(file?: File | null) {
    if (!file) return;
    if (!address) { setError("Connect your wallet first."); return; }
    setBusy(true); setError(null); setDone(false);
    try {
      const res = await uploadProfileFile(address, kind, file);
      onUploaded({ url: res.url, filename: res.filename });
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted transition disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          {busy ? "Uploading…" : value ? "Replace file" : "Upload file"}
        </button>
        {value && onClear && (
          <button
            type="button"
            onClick={() => { onClear(); setDone(false); }}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-2 text-xs font-semibold text-muted-foreground hover:text-destructive transition"
          >
            <X className="h-3.5 w-3.5" /> Remove
          </button>
        )}
        {done && <span className="inline-flex items-center gap-1 text-xs text-green-600"><Check className="h-3.5 w-3.5" /> Uploaded</span>}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => { void handle(e.target.files?.[0]); e.target.value = ""; }}
      />

      {value && preview === "image" && (
        <img src={value} alt="Preview" className="h-20 w-20 rounded-xl object-cover border border-border" />
      )}
      {value && preview === "banner" && (
        <img src={value} alt="Preview" className="h-24 w-full rounded-xl object-cover border border-border" />
      )}
      {value && preview === "none" && (
        <p className="truncate text-xs text-muted-foreground">{value}</p>
      )}

      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
