import { useState } from "react";
import { Trash2, ArrowUp, ArrowDown, Type, Heading as HeadingIcon, MousePointerClick, Image as ImageIcon, Minus } from "lucide-react";
import { RichTextEditor } from "@/components/rich-text-editor";

export type EmailBlock =
  | { id: string; type: "heading"; text: string; align: "left" | "center" }
  | { id: string; type: "text"; text: string }
  | { id: string; type: "button"; label: string; url: string; color: string; textColor: string; align: "left" | "center" | "right" }
  | { id: string; type: "image"; url: string; alt: string; width: number }
  | { id: string; type: "divider" };

export type EmailTheme = {
  bg: string;
  cardBg: string;
  text: string;
  muted: string;
  accent: string;
  fontFamily: string;
  preheader: string;
  footer: string;
};

export const DEFAULT_THEME: EmailTheme = {
  bg: "#f4f4f5",
  cardBg: "#ffffff",
  text: "#111111",
  muted: "#6b7280",
  accent: "#f97316",
  fontFamily: "Arial, Helvetica, sans-serif",
  preheader: "",
  footer: "Revoke — wallet security tools",
};

const uid = () => Math.random().toString(36).slice(2, 10);

export const STARTER_BLOCKS: EmailBlock[] = [
  { id: uid(), type: "heading", text: "Hello from Revoke", align: "left" },
  { id: uid(), type: "text", text: "We wanted to share an important update with you. Click the button below to learn more." },
  { id: uid(), type: "button", label: "Open Revoke", url: "https://revoke.support", color: "#f97316", textColor: "#ffffff", align: "left" },
];

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function renderBlock(b: EmailBlock, theme: EmailTheme): string {
  switch (b.type) {
    case "heading":
      return `<h1 style="margin:0 0 16px;font-family:${theme.fontFamily};font-size:26px;line-height:1.25;color:${theme.text};text-align:${b.align};font-weight:700;">${b.text}</h1>`;
    case "text":
      return `<div style="margin:0 0 16px;font-family:${theme.fontFamily};font-size:15px;line-height:1.6;color:${theme.text};">${b.text}</div>`;
    case "button":
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0;${b.align === "center" ? "margin-left:auto;margin-right:auto;" : b.align === "right" ? "margin-left:auto;" : ""}"><tr><td style="border-radius:6px;background:${b.color};"><a href="${esc(b.url)}" target="_blank" style="display:inline-block;padding:12px 22px;font-family:${theme.fontFamily};font-size:15px;font-weight:700;color:${b.textColor};text-decoration:none;border-radius:6px;">${b.label}</a></td></tr></table>`;
    case "image":
      return `<div style="margin:12px 0;"><img src="${esc(b.url)}" alt="${esc(b.alt)}" width="${b.width}" style="max-width:100%;height:auto;display:block;" /></div>`;
    case "divider":
      return `<hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;" />`;
  }
}

export function renderEmailHtml(blocks: EmailBlock[], theme: EmailTheme): string {
  const body = blocks.map((b) => renderBlock(b, theme)).join("\n");
  const preheader = theme.preheader
    ? `<div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0;">${esc(theme.preheader)}</div>`
    : "";
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:${theme.bg};font-family:${theme.fontFamily};">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${theme.bg};padding:32px 12px;"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:${theme.cardBg};border-radius:10px;">
<tr><td style="padding:32px 32px 8px;">
${body}
</td></tr>
<tr><td style="padding:8px 32px 32px;border-top:1px solid #eee;">
<p style="margin:16px 0 0;font-family:${theme.fontFamily};font-size:12px;color:${theme.muted};">${esc(theme.footer)}</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

export function EmailBuilder({
  blocks,
  setBlocks,
  theme,
  setTheme,
}: {
  blocks: EmailBlock[];
  setBlocks: (b: EmailBlock[]) => void;
  theme: EmailTheme;
  setTheme: (t: EmailTheme) => void;
}) {
  const [selected, setSelected] = useState<string | null>(blocks[0]?.id ?? null);

  const update = (id: string, patch: Partial<EmailBlock>) =>
    setBlocks(blocks.map((b) => (b.id === id ? ({ ...b, ...patch } as EmailBlock) : b)));
  const remove = (id: string) => setBlocks(blocks.filter((b) => b.id !== id));
  const move = (id: string, dir: -1 | 1) => {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx < 0) return;
    const next = [...blocks];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setBlocks(next);
  };
  const add = (type: EmailBlock["type"]) => {
    const base = { id: uid() };
    let blk: EmailBlock;
    if (type === "heading") blk = { ...base, type, text: "New heading", align: "left" };
    else if (type === "text") blk = { ...base, type, text: "Write your paragraph here..." };
    else if (type === "button")
      blk = { ...base, type, label: "Click me", url: "https://", color: theme.accent, textColor: "#ffffff", align: "left" };
    else if (type === "image")
      blk = { ...base, type, url: "https://placehold.co/600x240", alt: "", width: 600 };
    else blk = { ...base, type: "divider" };
    setBlocks([...blocks, blk]);
    setSelected(blk.id);
  };

  const active = blocks.find((b) => b.id === selected) ?? null;

  return (
    <div className="space-y-3">
      {/* Toolbar: add-block row */}
      <div className="flex flex-wrap gap-2 rounded-lg border border-border bg-background p-2">
        <BlockButton icon={HeadingIcon} label="Heading" onClick={() => add("heading")} />
        <BlockButton icon={Type} label="Text" onClick={() => add("text")} />
        <BlockButton icon={MousePointerClick} label="Button" onClick={() => add("button")} />
        <BlockButton icon={ImageIcon} label="Image" onClick={() => add("image")} />
        <BlockButton icon={Minus} label="Divider" onClick={() => add("divider")} />
      </div>

      {/* Theme row */}
      <details className="rounded-lg border border-border bg-background">
        <summary className="cursor-pointer list-none px-3 py-2 text-xs font-semibold flex items-center justify-between">
          <span>Theme & meta</span>
          <span className="text-muted-foreground">▾</span>
        </summary>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 px-3 pb-3">
          <ThemeField label="Accent" type="color" value={theme.accent} onChange={(v) => setTheme({ ...theme, accent: v })} />
          <ThemeField label="Card bg" type="color" value={theme.cardBg} onChange={(v) => setTheme({ ...theme, cardBg: v })} />
          <ThemeField label="Page bg" type="color" value={theme.bg} onChange={(v) => setTheme({ ...theme, bg: v })} />
          <ThemeField label="Text" type="color" value={theme.text} onChange={(v) => setTheme({ ...theme, text: v })} />
          <ThemeField label="Preheader" value={theme.preheader} onChange={(v) => setTheme({ ...theme, preheader: v })} />
          <ThemeField label="Footer" value={theme.footer} onChange={(v) => setTheme({ ...theme, footer: v })} />
        </div>
      </details>


      {/* Blocks list + inspector */}
      <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2 min-h-64">
        {blocks.length === 0 && (
          <div className="text-sm text-muted-foreground p-6 text-center">No blocks yet — add one from the toolbar above.</div>
        )}

        {blocks.map((b) => (
          <div
            key={b.id}
            onClick={() => setSelected(b.id)}
            className={
              "rounded-md border bg-background p-3 cursor-pointer transition " +
              (selected === b.id ? "border-foreground" : "border-border hover:border-foreground/50")
            }
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase tracking-wide font-bold text-muted-foreground">{b.type}</span>
              <div className="flex items-center gap-1">
                <IconBtn onClick={(e) => { e.stopPropagation(); move(b.id, -1); }}><ArrowUp className="h-3.5 w-3.5" /></IconBtn>
                <IconBtn onClick={(e) => { e.stopPropagation(); move(b.id, 1); }}><ArrowDown className="h-3.5 w-3.5" /></IconBtn>
                <IconBtn onClick={(e) => { e.stopPropagation(); remove(b.id); }}><Trash2 className="h-3.5 w-3.5" /></IconBtn>
              </div>
            </div>
            {selected === b.id ? (
              <BlockInspector block={b} onChange={(patch) => update(b.id, patch)} />
            ) : (
              <BlockSummary block={b} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function BlockButton({ icon: Icon, label, onClick }: { icon: React.ElementType; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-foreground transition"
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}


function IconBtn({ children, onClick }: { children: React.ReactNode; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      onClick={onClick}
      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
    >
      {children}
    </button>
  );
}

function ThemeField({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className="flex items-center justify-between gap-2 py-1 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={
          type === "color"
            ? "h-7 w-10 rounded border border-border bg-background"
            : "flex-1 rounded border border-border bg-background px-2 py-1"
        }
      />
    </label>
  );
}

function BlockSummary({ block }: { block: EmailBlock }) {
  if (block.type === "heading") return <div className="font-bold text-sm truncate" dangerouslySetInnerHTML={{ __html: block.text }} />;
  if (block.type === "text") return <div className="text-sm text-muted-foreground line-clamp-2" dangerouslySetInnerHTML={{ __html: block.text }} />;
  if (block.type === "button") return <div className="text-sm"><span className="font-semibold">{block.label}</span> <span className="text-muted-foreground">→ {block.url}</span></div>;
  if (block.type === "image") return <div className="text-sm text-muted-foreground truncate">{block.url}</div>;
  return <div className="text-xs text-muted-foreground">— divider —</div>;
}

function BlockInspector({ block, onChange }: { block: EmailBlock; onChange: (patch: Partial<EmailBlock>) => void }) {
  if (block.type === "heading") {
    return (
      <div className="space-y-2">
        <Field label="Heading">
          <RichTextEditor
            value={block.text}
            onChange={(html) => onChange({ text: html })}
            placeholder="Heading text"
            singleLine
            minHeight={48}
          />
        </Field>
        <Field label="Align">
          <select className={inputCls} value={block.align} onChange={(e) => onChange({ align: e.target.value as "left" | "center" })}>
            <option value="left">Left</option>
            <option value="center">Center</option>
          </select>
        </Field>
      </div>
    );
  }
  if (block.type === "text") {
    return (
      <Field label="Text">
        <RichTextEditor
          value={block.text}
          onChange={(html) => onChange({ text: html })}
          placeholder="Write your paragraph here..."
          minHeight={120}
        />
      </Field>
    );
  }
  if (block.type === "button") {
    return (
      <div className="space-y-2">
        <Field label="Label"><RichTextEditor value={block.label} onChange={(html) => onChange({ label: html })} placeholder="Button label" singleLine minHeight={40} /></Field>
        <Field label="Link URL"><input className={inputCls} value={block.url} onChange={(e) => onChange({ url: e.target.value })} placeholder="https://" /></Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="BG"><input type="color" className="h-8 w-full rounded border border-border" value={block.color} onChange={(e) => onChange({ color: e.target.value })} /></Field>
          <Field label="Text"><input type="color" className="h-8 w-full rounded border border-border" value={block.textColor} onChange={(e) => onChange({ textColor: e.target.value })} /></Field>
          <Field label="Align">
            <select className={inputCls} value={block.align} onChange={(e) => onChange({ align: e.target.value as "left" | "center" | "right" })}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </Field>
        </div>
      </div>
    );
  }
  if (block.type === "image") {
    return (
      <div className="space-y-2">
        <Field label="Image URL"><input className={inputCls} value={block.url} onChange={(e) => onChange({ url: e.target.value })} /></Field>
        <Field label="Alt text"><input className={inputCls} value={block.alt} onChange={(e) => onChange({ alt: e.target.value })} /></Field>
        <Field label="Width (px)"><input type="number" className={inputCls} value={block.width} onChange={(e) => onChange({ width: Number(e.target.value) || 600 })} /></Field>
      </div>
    );
  }
  return <div className="text-xs text-muted-foreground">Divider has no options.</div>;
}

const inputCls = "w-full rounded border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-foreground";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-[10px] uppercase tracking-wide font-semibold text-muted-foreground mb-1">{label}</div>
      {children}
    </label>
  );
}
