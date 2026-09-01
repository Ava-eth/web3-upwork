import { useState } from "react";
import { Bot, X, MessageSquare, Sparkles } from "lucide-react";
import { SupportAgentChat } from "./support-agent-chat";

export function SupportAgentWidget() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {/* Expanded Modal / Drawer */}
      {isOpen && (
        <div className="mb-3 animate-in fade-in slide-in-from-bottom-5 duration-200">
          <SupportAgentChat onClose={() => setIsOpen(false)} />
        </div>
      )}

      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="group flex items-center gap-2.5 rounded-full bg-foreground text-background px-4 py-3 shadow-2xl hover:scale-105 hover:shadow-primary/20 transition-all font-bold text-xs"
          aria-label="Open 24/7 AI Support Agent"
        >
          <div className="relative">
            <Bot className="h-5 w-5 text-background" />
            <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-emerald-500" />
          </div>
          <span className="hidden sm:inline">24/7 AI Support</span>
          <span className="text-[10px] font-mono font-black uppercase px-1.5 py-0.5 rounded bg-background text-foreground">
            AI AGENT
          </span>
        </button>
      )}
    </div>
  );
}
