import React from "react";
import workTokenAsset from "@/assets/work-token-icon.png.asset.json";

export function WorkTokenIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <img
      src={workTokenAsset.url}
      alt="WORK Token"
      className={`inline-block shrink-0 object-contain ${className}`}
      onError={(e) => {
        (e.target as HTMLElement).style.display = "none";
      }}
    />
  );
}
