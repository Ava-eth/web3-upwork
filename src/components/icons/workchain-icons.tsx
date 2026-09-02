import React from "react";

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  className?: string;
}

/**
 * 1. Official WorkChain "W" Brand Logo (Vector SVG)
 * Exact geometry: The iconic 'W' with middle dot and ascending growth arrow (↗).
 */
export function WorkLogoIcon({ size = 24, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      {/* Left thick stem & Middle valley & peak */}
      <path
        d="M14 34H26L36.5 68.5L47.5 34H55.5L67 71L80 32H92L73 80H61L50.5 45L40 80H28L14 34Z"
        fill="currentColor"
      />
      {/* Ascending Arrow Tip */}
      <path
        d="M72 20L93 18L91 39L84 32L77 40L70 33L77 25L72 20Z"
        fill="currentColor"
      />
      {/* Floating Orbital Dot */}
      <circle cx="59" cy="37" r="5" fill="currentColor" />
    </svg>
  );
}

/**
 * 2. Official WorkChain Brand Icon Image (Using native /workchain-icon.png)
 */
export function WorkLogoImage({ size = 24, className = "" }: { size?: number | string; className?: string }) {
  const pixelSize = typeof size === "number" ? `${size}px` : size;
  return (
    <img
      src="/workchain-icon.png"
      alt="WorkChain W"
      className={`inline-block object-contain shrink-0 ${className}`}
      style={{ width: pixelSize, height: pixelSize }}
    />
  );
}

/**
 * 3. WORK Native Gas Token Coin
 */
export function WorkCoinIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M7 8.5L9.5 15.5L12 9.5L14.5 15.5L17 8.5" strokeWidth={2} />
      <path d="M4 12H5.5M18.5 12H20" strokeWidth={2} />
    </svg>
  );
}

/**
 * 4. Yield Staking & Token Vault Logo (Layered Compounding Token Stacks with Ascending Yield Arrow)
 */
export function YieldStakingIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      {/* Base Layered Tokens / Staking Discs */}
      <ellipse cx="12" cy="19" rx="8" ry="3" />
      <path d="M4 19V15C4 16.66 7.58 18 12 18C16.42 18 20 16.66 20 15V19" />
      <path d="M4 15V11C4 12.66 7.58 14 12 14C16.42 14 20 12.66 20 11V15" />
      
      {/* Radiant Yield Upward Growth Beam */}
      <path d="M12 11V3M12 3L9 6M12 3L15 6" strokeWidth={2} />
      <circle cx="12" cy="3" r="1" fill="currentColor" />
    </svg>
  );
}

/**
 * 5. Real Yield Fee Distribution Node (70% Application Bond Drip)
 */
export function RealYieldDistributionIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="3.5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      <path d="M12 2V6M12 18V22M2 12H6M18 12H22" strokeWidth={2} />
      <circle cx="12" cy="2" r="1.5" />
      <circle cx="12" cy="22" r="1.5" />
      <circle cx="2" cy="12" r="1.5" />
      <circle cx="22" cy="12" r="1.5" />
      <path d="M4.93 4.93L7.76 7.76M16.24 16.24L19.07 19.07M4.93 19.07L7.76 16.24M16.24 7.76L19.07 4.93" strokeDasharray="1.5 1.5" />
    </svg>
  );
}

/**
 * 6. Smart Escrow Vault Lock
 */
export function EscrowVaultIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <rect x="4" y="10" width="16" height="11" rx="3" />
      <path d="M8 10V7A4 4 0 0 1 16 7V10" />
      <circle cx="12" cy="15.5" r="1.5" fill="currentColor" />
      <path d="M12 17V18.5" strokeWidth={2} />
    </svg>
  );
}

/**
 * 7. Sovereign WNS (.work) Identity Hexagon
 */
export function WnsIdentityIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M12 2.5L20 7.2V16.8L12 21.5L4 16.8V7.2L12 2.5Z" />
      <circle cx="12" cy="10" r="2.5" />
      <path d="M7.5 16.5C8.5 14.5 10.2 13.5 12 13.5C13.8 13.5 15.5 14.5 16.5 16.5" />
    </svg>
  );
}

/**
 * 8. Anonymous Ghost Staking Mask & Security Shield (200k WORK Tier)
 */
export function AnonymousGhostIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M4.5 19.5V11A7.5 7.5 0 0 1 19.5 11V19.5L16.5 18L13.5 19.5L12 18L10.5 19.5L7.5 18L4.5 19.5Z" />
      <circle cx="9" cy="11.5" r="1.25" fill="currentColor" />
      <circle cx="15" cy="11.5" r="1.25" fill="currentColor" />
      <path d="M10 15H14" />
    </svg>
  );
}

/**
 * 9. Zero Commission Slash Badge (0% Fee)
 */
export function ZeroFeeIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M6.5 17.5L17.5 6.5" strokeWidth={2} />
      <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
      <circle cx="15.5" cy="15.5" r="1.5" fill="currentColor" />
    </svg>
  );
}

/**
 * 10. Instant Settlement Lightning Node
 */
export function InstantSettlementIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M13 2L4 13.5H11.5L10 22L20 9.5H12.5L14 2H13Z" />
    </svg>
  );
}

/**
 * 11. Layer 2 Rollup Sequencer Node
 */
export function L2RollupIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <rect x="3" y="4" width="18" height="5" rx="2" />
      <rect x="3" y="15" width="18" height="5" rx="2" />
      <path d="M8 9V15M16 9V15" strokeDasharray="2 2" />
      <circle cx="8" cy="6.5" r="1" fill="currentColor" />
      <circle cx="8" cy="17.5" r="1" fill="currentColor" />
    </svg>
  );
}

/**
 * 12. Target Match (Skill Match / Precision Recommendation)
 */
export function TargetMatchIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.75" fill="currentColor" />
      <path d="M12 2V4M12 20V22M2 12H4M20 12H22" strokeWidth={1.5} />
    </svg>
  );
}

/**
 * 13. GPS Proximity Beacon Radar (500m Physical Errands)
 */
export function ErrandRadarIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="9.5" strokeDasharray="3 3" />
      <circle cx="12" cy="12" r="5.5" />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <path d="M12 12L18.5 5.5" strokeWidth={2} />
    </svg>
  );
}

/**
 * 14. SHA-256 Encrypted Video Proof
 */
export function VideoProofIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <rect x="3" y="6" width="13" height="12" rx="2.5" />
      <path d="M16 10L21 7V17L16 14" />
      <path d="M7 12H11M9 10V14" strokeWidth={1.5} />
    </svg>
  );
}

/**
 * 15. 24-Hour Auto-Release Smart Timer
 */
export function AutoReleaseTimerIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="12" cy="13" r="8.5" />
      <path d="M12 8.5V13L15 15" strokeWidth={2} />
      <path d="M9 3H15M12 1V3" strokeWidth={2} />
    </svg>
  );
}

/**
 * 16. Protocol Arbitration Gavel
 */
export function GavelArbitrationIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M14 6L18 10M16 8L8 16L5 13L13 5L16 8Z" />
      <path d="M2 21H12" strokeWidth={2} />
      <path d="M6.5 14.5L3.5 17.5" />
    </svg>
  );
}

/**
 * 17. 24h Faucet Fuel Drip
 */
export function FaucetFuelIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M12 2.5C12 2.5 5 11 5 15.5C5 19.1 7.9 22 11.5 22C15.1 22 18 19.1 18 15.5C18 11 12 2.5 12 2.5Z" />
      <path d="M12 11V17M9.5 14.5H14.5" strokeWidth={1.5} />
    </svg>
  );
}

/**
 * 18. Blockscout Ledger Explorer Eye
 */
export function BlockscoutExplorerIcon({ size = 20, className = "", ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <path d="M2 12C2 12 5.5 5 12 5C18.5 5 22 12 22 12C22 12 18.5 19 12 19C5.5 19 2 12 2 12Z" />
      <circle cx="12" cy="12" r="3.5" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}
