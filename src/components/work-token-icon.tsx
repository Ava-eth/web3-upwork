import React from "react";

export function WorkTokenIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <img
      src="/work-token-icon.png"
      alt="WORK Token"
      className={`inline-block shrink-0 object-contain ${className}`}
      onError={(e) => {
        (e.target as HTMLElement).style.display = "none";
      }}
    />
  );
}
