import { useState, useEffect } from "react";
import { Bot, Sparkles, X } from "lucide-react";
import { SupportAgentChat } from "./support-agent-chat";

export function SupportAgentWidget() {
  const [isOpen, setIsOpen] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <>
      {/* Floating Trigger Button in Bottom Right */}
      <div className="fixed bottom-6 right-6 z-50">
        {!isOpen ? (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-2 rounded-full border border-border bg-foreground text-background px-4 py-2.5 text-xs font-bold shadow-xl hover:scale-102 hover:shadow-2xl transition-all duration-200"
            aria-label="Open AI Support"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ask AI Support</span>
          </button>
        ) : null}
      </div>

      {/* Clean Modal Backdrop Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div
            className="w-full max-w-xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <SupportAgentChat onClose={() => setIsOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
