import { useState, useRef, useEffect } from "react";
import { 
  Bot, Send, Sparkles, X, ChevronRight, Copy, Check, ExternalLink, 
  RefreshCw, MessageSquare, Terminal, Shield, Zap, Plus, ArrowUpRight 
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { addChainToWallet } from "@/lib/l2-chain";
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
        { label: "Contract Addresses", href: "https://explorer.workchain.website" },
        { label: "1-Click Add Network", actionType: "add_chain" },
        { label: "Claim Faucet", href: "/get-work" },
      ],
    },
  ]);
  const [inputValue, setInputValue] = useState(defaultPrompt || "");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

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

    // Simulate intelligent streaming / processing
    setTimeout(() => {
      const response = generateSupportAgentResponse(text);
      setMessages((prev) => [...prev, response]);
      setIsTyping(false);
    }, 450);
  };

  const handleActionClick = async (action: { label: string; href?: string; actionType?: string }) => {
    if (action.actionType === "add_chain") {
      try {
        await addChainToWallet();
        toast.success("WorkChain added to your wallet!");
      } catch (err: any) {
        toast.error(err?.message ?? "Failed to add WorkChain");
      }
    }
  };

  return (
    <div
      className={`flex flex-col bg-card border border-border overflow-hidden ${
        embedded ? "rounded-2xl shadow-xs" : "rounded-3xl shadow-2xl h-[580px] w-full max-w-lg"
      }`}
    >
      {/* Agent Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-border bg-muted/40">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-foreground text-background font-bold shadow-sm">
              <Bot className="h-5 w-5" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm text-foreground">WorkChain AI Agent</span>
              <span className="text-[10px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                24/7 SUPPORT
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">Chain ID 1114 · Verified Knowledge Base</p>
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
                  text: "👋 Chat reset. How can I help you today with WorkChain?",
                },
              ])
            }
            className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition"
            title="Reset Chat"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          {!embedded && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
          >
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-1 px-1">
              <span>{m.sender === "user" ? "You" : "WorkChain Agent"}</span>
              <span>•</span>
              <span>{m.timestamp}</span>
            </div>

            <div
              className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-2 ${
                m.sender === "user"
                  ? "bg-foreground text-background font-medium rounded-tr-none shadow-sm"
                  : "bg-muted/70 text-foreground border border-border/80 rounded-tl-none shadow-xs"
              }`}
            >
              <div className="whitespace-pre-wrap font-sans text-xs [&>h3]:font-bold [&>h3]:text-sm [&>h3]:mb-1.5 [&>p]:mb-2 [&>ul]:list-disc [&>ul]:pl-4 [&>ul]:space-y-1 [&>ol]:list-decimal [&>ol]:pl-4 [&>ol]:space-y-1">
                {m.text}
              </div>

              {/* Verified Contract Chips */}
              {m.contractChips && m.contractChips.length > 0 && (
                <div className="pt-2 mt-2 border-t border-border/60 space-y-1.5">
                  <div className="text-[10px] font-mono font-bold text-muted-foreground uppercase">
                    Direct Explorer Links
                  </div>
                  <div className="grid gap-1.5">
                    {m.contractChips.map((c) => (
                      <a
                        key={c.name}
                        href={`https://explorer.workchain.website/address/${c.address}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-background border border-border hover:border-primary/50 transition font-mono text-[11px]"
                      >
                        <span className="font-bold text-foreground truncate">{c.name}</span>
                        <span className="text-primary flex items-center gap-0.5 text-[10px]">
                          {c.address.slice(0, 6)}...{c.address.slice(-4)}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggested Action Buttons */}
              {m.suggestedActions && m.suggestedActions.length > 0 && (
                <div className="pt-2 mt-2 border-t border-border/60 flex flex-wrap gap-1.5">
                  {m.suggestedActions.map((act, i) =>
                    act.href?.startsWith("http") ? (
                      <a
                        key={i}
                        href={act.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-background border border-border text-foreground font-semibold text-[11px] hover:bg-muted transition"
                      >
                        {act.label} <ExternalLink className="h-2.5 w-2.5 text-primary" />
                      </a>
                    ) : act.href ? (
                      <Link
                        key={i}
                        to={act.href}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-background border border-border text-foreground font-semibold text-[11px] hover:bg-muted transition"
                      >
                        {act.label} <ArrowUpRight className="h-2.5 w-2.5 text-primary" />
                      </Link>
                    ) : (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleActionClick(act)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary text-primary-foreground font-bold text-[11px] hover:opacity-90 transition shadow-xs"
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
          <div className="flex items-center gap-2 text-muted-foreground text-xs pl-2">
            <div className="flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" />
            </div>
            <span className="text-[11px] font-mono">Agent reasoning & indexing knowledge...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompt Pills (if few messages) */}
      {messages.length <= 3 && (
        <div className="px-4 py-2 border-t border-border/60 bg-muted/20">
          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
            Suggested Questions:
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {QUICK_STARTER_PROMPTS.slice(0, 4).map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                className="whitespace-nowrap px-2.5 py-1 rounded-lg border border-border bg-background text-[11px] font-medium text-foreground hover:border-foreground/40 hover:bg-muted transition"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 border-t border-border bg-card flex items-center gap-2"
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Ask anything about WorkChain protocol..."
          className="flex-1 bg-muted/50 border border-border rounded-xl px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        />
        <button
          type="submit"
          disabled={!inputValue.trim() || isTyping}
          className="p-2.5 rounded-xl bg-foreground text-background font-bold hover:opacity-90 transition disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
