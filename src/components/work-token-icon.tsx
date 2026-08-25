import React from "react";

export function WorkTokenIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <img
      src="/workchain-logo.png"
      alt="WORK Token"
      className={`inline-block object-contain rounded-full border border-amber-500/20 bg-amber-500/10 p-0.5 ${className}`}
      onError={(e) => {
        (e.target as HTMLElement).style.display = "none";
      }}
    />
  );
}
