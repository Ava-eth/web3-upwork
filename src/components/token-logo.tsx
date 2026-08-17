import { useState } from "react";

interface TokenLogoProps {
  src?: string;
  symbol: string;
  className?: string;
}

/** Round token/chain mark with a readable lettered fallback. */
export function TokenLogo({ src, symbol, className = "h-6 w-6" }: TokenLogoProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        className={`${className} inline-flex items-center justify-center rounded-full bg-muted text-[9px] font-bold text-foreground`}
        aria-hidden
      >
        {symbol.slice(0, 3)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} rounded-full bg-muted object-contain`}
    />
  );
}
