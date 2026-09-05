import { useState } from "react";
import workTokenAsset from "@/assets/work-token-icon.png.asset.json";

interface TokenLogoProps {
  src?: string;
  symbol: string;
  className?: string;
}

/** Round token/chain mark with official WorkChain W logo support. */
export function TokenLogo({ src, symbol, className = "h-6 w-6" }: TokenLogoProps) {
  const [failed, setFailed] = useState(false);
  const sym = symbol?.toUpperCase() || "";

  if (sym === "WORK" || sym === "WORKCHAIN" || sym === "W") {
    return (
      <img
        src={workTokenAsset.url}
        alt="WORK"
        className={`${className} rounded-full object-contain shrink-0`}
      />
    );
  }

  if (!src || failed) {
    return (
      <span
        className={`${className} inline-flex items-center justify-center rounded-full bg-muted text-[9px] font-bold text-foreground shrink-0`}
        aria-hidden
      >
        {sym.slice(0, 3)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={symbol}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} rounded-full bg-muted object-contain shrink-0`}
    />
  );
}
