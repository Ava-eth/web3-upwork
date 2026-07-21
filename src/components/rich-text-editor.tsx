import { useEffect, useRef, useState } from "react";
import { Bold, Italic, Underline, Strikethrough, Link as LinkIcon, Unlink, List, ListOrdered, Eraser } from "lucide-react";

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
  singleLine?: boolean;
};

/**
 * contentEditable-based rich text editor with a mobile-friendly formatting
 * toolbar. Uses document.execCommand (deprecated but still the simplest
 * cross-browser way to apply inline formatting on selection).
 */
export function RichTextEditor({ value, onChange, placeholder, minHeight = 96, singleLine = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [, force] = useState(0);

  // Sync external value → DOM only when it differs (avoid caret jump while typing)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.innerHTML !== value) el.innerHTML = value || "";
  }, [value]);

  const exec = (cmd: string, arg?: string) => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand(cmd, false, arg);
    } catch {
      /* noop */
    }
    onChange(el.innerHTML);
    force((n) => n + 1);
  };

  const onInput = () => {
    const el = ref.current;
    if (!el) return;
    onChange(el.innerHTML);
  };

  const addLink = () => {
    const url = window.prompt("Link URL", "https://");
    if (!url) return;
    exec("createLink", url);
    // Force links to open in new tab
    const el = ref.current;
    if (el) {
      el.querySelectorAll("a").forEach((a) => {
        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener noreferrer");
      });
      onChange(el.innerHTML);
    }
  };

  const btn =
    "inline-flex items-center justify-center h-8 w-8 rounded border border-border bg-background hover:bg-muted active:bg-muted text-foreground transition touch-manipulation";

  return (
    <div className="rounded border border-border bg-background">
      <div className="flex flex-wrap gap-1 p-1.5 border-b border-border sticky top-0 bg-background z-10">
        <button type="button" aria-label="Bold" title="Bold" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => exec("bold")}>
          <Bold className="h-4 w-4" />
        </button>
        <button type="button" aria-label="Italic" title="Italic" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => exec("italic")}>
          <Italic className="h-4 w-4" />
        </button>
        <button type="button" aria-label="Underline" title="Underline" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => exec("underline")}>
          <Underline className="h-4 w-4" />
        </button>
        <button type="button" aria-label="Strikethrough" title="Strikethrough" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => exec("strikeThrough")}>
          <Strikethrough className="h-4 w-4" />
        </button>
        <span className="w-px bg-border mx-0.5" />
        <button type="button" aria-label="Insert link" title="Insert link" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={addLink}>
          <LinkIcon className="h-4 w-4" />
        </button>
        <button type="button" aria-label="Remove link" title="Remove link" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => exec("unlink")}>
          <Unlink className="h-4 w-4" />
        </button>
        {!singleLine && (
          <>
            <span className="w-px bg-border mx-0.5" />
            <button type="button" aria-label="Bulleted list" title="Bulleted list" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => exec("insertUnorderedList")}>
              <List className="h-4 w-4" />
            </button>
            <button type="button" aria-label="Numbered list" title="Numbered list" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => exec("insertOrderedList")}>
              <ListOrdered className="h-4 w-4" />
            </button>
          </>
        )}
        <span className="w-px bg-border mx-0.5" />
        <button type="button" aria-label="Clear formatting" title="Clear formatting" className={btn} onMouseDown={(e) => e.preventDefault()} onClick={() => exec("removeFormat")}>
          <Eraser className="h-4 w-4" />
        </button>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={onInput}
        onBlur={onInput}
        data-placeholder={placeholder}
        className="rich-editor px-3 py-2 text-sm outline-none focus:ring-0 [&_a]:underline [&_a]:text-blue-600 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 whitespace-pre-wrap break-words"
        style={{ minHeight }}
      />
      <style>{`
        .rich-editor:empty:before {
          content: attr(data-placeholder);
          color: var(--muted-foreground);
          pointer-events: none;
        }
      `}</style>
    </div>
  );
}
