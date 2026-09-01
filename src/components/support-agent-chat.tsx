import { useState, useRef, useEffect } from "react";
import { 
  Bot, Send, Sparkles, X, ChevronRight, Copy, Check, ExternalLink, 
  RefreshCw, Terminal, ArrowUpRight, CornerDownLeft 
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { addChainToWallet } from "@/lib/l2-chain";
import { SupportMarkdown } from "@/components/support-markdown";
import { 
  generateSupportAgentResponse, 
  QUICK_STARTER_PROMPTS, 
  type SupportMessage 
} from "@/lib/support-agent-engine";

interface SupportAgentChatProps {
  embedded?: boolean;
  onClose?: () => void;
  defaultPrompt?: string;
}

export function SupportAgentChat({ embedded = false, onClose, defaultPrompt }: SupportAgentChatProps) {
  const [messages, setMessages] = useState<SupportMessage[]>([
    {
      id: "welcome-msg",
      sender: "agent",
      timestamp: "Just now",
      text: "👋 **Hello! I am your 24/7 WorkChain AI Protocol Assistant.**\n\nAsk me anything about smart contracts, on-chain escrow, adding WorkChain to MetaMask, staking tiers, or dispute resolution.",
      suggestedActions: [
        { label: "1-Click Add Network", actionType: "add_chain" },
        { label: "Verified Contracts", href: "https://explorer.workchain.website" },
        { label: "Claim Faucet", href: "/get-work" },
      ],
    },
  ]);
  const [inputValue, setInputValue] = useState(defaultPrompt || "");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    if (!embedded) {
      inputRef.current?.focus();
    }
  }, [embedded]);

  const handleSend = (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text) return;

    const userMsg: SupportMessage = {
      id: crypto.randomUUID(),
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsTyping(true);

    setTimeout(() => {
      const response = generateSupportAgentResponse(text);
      setMessages((prev) => [...prev, response]);
      setIsTyping(false);
    }, 350);
  };

  const handleActionClick = async (action: { label: string; href?: string; actionType?: string }) => {
    if (action.actionType === "add_chain") {
      try {
        await addChainToWallet();
        toast.success("WorkChain network added to your wallet!");
      } catch (err: any) {
        toast.error(err?.message ?? "Failed to add WorkChain");
      }
    }
  };

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  return (
    <div
      className={`flex flex-col bg-background text-foreground border border-border shadow-2xl overflow-hidden font-sans ${
        embedded
          ? "rounded-2xl border-border/80"
          : "rounded-2xl w-full max-w-xl h-[560px] sm:h-[600px]"
      }`}
    >
      {/* Sleek Minimal Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-card/60 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background font-bold shadow-xs">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight text-foreground">WorkChain Assistant</span>
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" title="Online" />
            </div>
            <p className="text-[11px] text-muted-foreground">Chain ID 1114 · Verified Intelligence</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setMessages([
                {
                  id: "welcome-reset",
                  sender: "agent",
                  timestamp: "Just now",
                  text: "Chat cleared. What can I help you with regarding the WorkChain protocol?",
                },
              ])
            }
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition"
            title="Clear Chat"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          {!embedded && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Message Feed with Real Markdown Rendering */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs leading-relaxed">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
          >
            <div className="text-[10px] text-muted-foreground/80 mb-1 px-1 font-mono">
              {m.sender === "user" ? "You" : "AI Agent"} • {m.timestamp}
            </div>

            <div
              className={`max-w-[92%] rounded-2xl p-4 text-xs ${
                m.sender === "user"
                  ? "bg-foreground text-background font-medium rounded-tr-xs"
                  : "bg-card border border-border/80 text-foreground rounded-tl-xs shadow-xs space-y-3"
              }`}
            >
              {/* Formatted Rich Markdown Component */}
              <SupportMarkdown content={m.text} />

              {/* Verified Contract Chips (Clean Table style) */}
              {m.contractChips && m.contractChips.length > 0 && (
                <div className="pt-2.5 border-t border-border/60 space-y-1.5">
                  <div className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider">
                    Verified Contracts (Blockscout)
                  </div>
                  <div className="space-y-1">
                    {m.contractChips.map((c) => (
                      <div
                        key={c.name}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-background border border-border/70 font-mono text-[11px]"
                      >
                        <span className="font-semibold text-foreground truncate">{c.name}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => copyText(c.address, c.name)}
                            className="text-muted-foreground hover:text-foreground"
                            title="Copy address"
                          >
                            {copiedIndex === c.name ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                          </button>
                          <a
                            href={`https://explorer.workchain.website/address/${c.address}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline flex items-center gap-0.5 text-[10px]"
                          >
                            {c.address.slice(0, 6)}...{c.address.slice(-4)}
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              {m.suggestedActions && m.suggestedActions.length > 0 && (
                <div className="pt-2 border-t border-border/60 flex flex-wrap gap-1.5">
                  {m.suggestedActions.map((act, i) =>
                    act.href?.startsWith("http") ? (
                      <a
                        key={i}
                        href={act.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-muted border border-border text-foreground font-semibold text-[11px] hover:bg-muted/80 transition"
                      >
                        {act.label} <ExternalLink className="h-2.5 w-2.5 text-muted-foreground" />
                      </a>
                    ) : act.href ? (
                      <Link
                        key={i}
                        to={act.href}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-muted border border-border text-foreground font-semibold text-[11px] hover:bg-muted/80 transition"
                      >
                        {act.label} <ArrowUpRight className="h-2.5 w-2.5 text-muted-foreground" />
                      </Link>
                    ) : (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleActionClick(act)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-foreground text-background font-bold text-[11px] hover:opacity-90 transition shadow-xs"
                      >
                        {act.label}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-center gap-2 text-muted-foreground text-xs pl-1">
            <div className="flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-foreground animate-bounce [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-foreground animate-bounce [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-foreground animate-bounce" />
            </div>
            <span className="text-[11px] font-mono text-muted-foreground">Thinking...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Question Badges (Clean horizontal bar without ugly scrollbar) */}
      {messages.length <= 2 && (
        <div className="px-4 py-2 border-t border-border/50 bg-card/40 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <span className="text-[10px] font-bold text-muted-foreground shrink-0 uppercase tracking-wider">
            Quick:
          </span>
          {QUICK_STARTER_PROMPTS.slice(0, 4).map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSend(prompt)}
              className="whitespace-nowrap px-2.5 py-1 rounded-md border border-border bg-background text-[11px] font-medium text-muted-foreground hover:text-foreground hover:border-foreground/40 transition shrink-0"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 border-t border-border bg-card flex items-center gap-2"
      >
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask a question or enter a command..."
            className="w-full bg-background border border-border rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted-foreground hidden sm:inline">
            ↵ Enter
          </span>
        </div>
        <button
          type="submit"
          disabled={!inputValue.trim() || isTyping}
          className="p-2.5 rounded-xl bg-foreground text-background hover:opacity-90 transition disabled:opacity-30 disabled:cursor-not-allowed"
          title="Send"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
