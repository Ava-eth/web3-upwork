import React from "react";

/**
 * Lightweight, zero-dependency, rich Markdown renderer
 * Formats headings, bold text, bullet points, numbered lists, blockquotes, code blocks, and links.
 */
export function SupportMarkdown({ content }: { content: string }) {
  if (!content) return null;

  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];

  let currentList: { type: "ul" | "ol"; items: string[] } | null = null;

  const renderInline = (text: string): React.ReactNode => {
    // Process markdown links [text](url)
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const parts: React.ReactNode[] = [];
    let lastIdx = 0;
    let match: RegExpExecArray | null;

    while ((match = linkRegex.exec(text)) !== null) {
      if (match.index > lastIdx) {
        parts.push(renderFormatting(text.slice(lastIdx, match.index)));
      }
      const label = match[1];
      const href = match[2];
      parts.push(
        <a
          key={match.index}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary font-semibold underline underline-offset-2 hover:opacity-80 transition"
        >
          {label}
        </a>
      );
      lastIdx = linkRegex.lastIndex;
    }

    if (lastIdx < text.length) {
      parts.push(renderFormatting(text.slice(lastIdx)));
    }

    return parts.length === 1 ? parts[0] : parts;
  };

  const renderFormatting = (text: string): React.ReactNode => {
    // Splits by inline code `code`, bold **bold**, italic *italic*
    const segments = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return segments.map((seg, i) => {
      if (seg.startsWith("`") && seg.endsWith("`") && seg.length > 2) {
        return (
          <code
            key={i}
            className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-[11px] text-foreground font-semibold"
          >
            {seg.slice(1, -1)}
          </code>
        );
      }
      if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
        return (
          <strong key={i} className="font-bold text-foreground">
            {seg.slice(2, -2)}
          </strong>
        );
      }
      if (seg.startsWith("*") && seg.endsWith("*") && seg.length > 2) {
        return (
          <em key={i} className="italic text-foreground/90">
            {seg.slice(1, -1)}
          </em>
        );
      }
      return seg;
    });
  };

  const flushList = (key: number) => {
    if (!currentList) return;
    if (currentList.type === "ul") {
      elements.push(
        <ul key={`ul-${key}`} className="list-disc pl-5 space-y-1.5 my-2">
          {currentList.items.map((it, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(it)}
            </li>
          ))}
        </ul>
      );
    } else {
      elements.push(
        <ol key={`ol-${key}`} className="list-decimal pl-5 space-y-1.5 my-2">
          {currentList.items.map((it, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(it)}
            </li>
          ))}
        </ol>
      );
    }
    currentList = null;
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();

    // Headings
    if (trimmed.startsWith("### ")) {
      flushList(index);
      elements.push(
        <h3 key={index} className="font-bold text-sm tracking-tight text-foreground mt-2 mb-1.5">
          {renderInline(trimmed.replace(/^###\s+/, ""))}
        </h3>
      );
      return;
    }
    if (trimmed.startsWith("## ")) {
      flushList(index);
      elements.push(
        <h2 key={index} className="font-bold text-base tracking-tight text-foreground mt-3 mb-1.5">
          {renderInline(trimmed.replace(/^##\s+/, ""))}
        </h2>
      );
      return;
    }
    if (trimmed.startsWith("# ")) {
      flushList(index);
      elements.push(
        <h1 key={index} className="font-black text-lg tracking-tight text-foreground mt-3 mb-2">
          {renderInline(trimmed.replace(/^#\s+/, ""))}
        </h1>
      );
      return;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      flushList(index);
      elements.push(
        <blockquote
          key={index}
          className="border-l-2 border-primary/60 bg-muted/30 px-3 py-1.5 rounded-r-lg text-xs italic my-2 text-foreground/85"
        >
          {renderInline(trimmed.replace(/^>\s+/, ""))}
        </blockquote>
      );
      return;
    }

    // Unordered List (- or *)
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const itemText = trimmed.replace(/^[-*]\s+/, "");
      if (!currentList || currentList.type !== "ul") {
        flushList(index);
        currentList = { type: "ul", items: [itemText] };
      } else {
        currentList.items.push(itemText);
      }
      return;
    }

    // Ordered List (1. 2. etc)
    if (/^\d+\.\s+/.test(trimmed)) {
      const itemText = trimmed.replace(/^\d+\.\s+/, "");
      if (!currentList || currentList.type !== "ol") {
        flushList(index);
        currentList = { type: "ol", items: [itemText] };
      } else {
        currentList.items.push(itemText);
      }
      return;
    }

    // Empty Line
    if (!trimmed) {
      flushList(index);
      return;
    }

    // Regular Paragraph
    flushList(index);
    elements.push(
      <p key={index} className="leading-relaxed my-1.5">
        {renderInline(trimmed)}
      </p>
    );
  });

  flushList(lines.length);

  return <div className="space-y-1">{elements}</div>;
}
