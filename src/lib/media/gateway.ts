/**
 * WorkChain IPFS Gateway Resolver & CID Utility
 * Handles configurable gateways, fallback multi-cluster resolution, and pure CID extraction.
 */

export const DEFAULT_IPFS_GATEWAYS = [
  "https://ipfs.io/ipfs/",
  "https://cloudflare-ipfs.com/ipfs/",
  "https://gateway.pinata.cloud/ipfs/",
  "https://dweb.link/ipfs/",
  "https://w3s.link/ipfs/",
];

/**
 * Retrieves the configured primary IPFS gateway from environment variables,
 * falling back to the canonical public IPFS gateway.
 */
export function getPrimaryIpfsGateway(): string {
  let envGateway: string | undefined;

  // Node.js / Server environment
  if (typeof process !== "undefined" && process.env?.IPFS_GATEWAY_URL) {
    envGateway = process.env.IPFS_GATEWAY_URL;
  }
  // Vite / Browser environment
  else if (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_IPFS_GATEWAY_URL) {
    envGateway = (import.meta as any).env.VITE_IPFS_GATEWAY_URL;
  }

  const gateway = envGateway || DEFAULT_IPFS_GATEWAYS[0];
  return gateway.endsWith("/") ? gateway : `${gateway}/`;
}

/**
 * Validates whether a given string is a valid IPFS CID (v0 or v1).
 */
export function isValidCid(candidate: string): boolean {
  if (!candidate || typeof candidate !== "string") return false;
  const clean = candidate.trim();

  // CIDv0: Base58 string starting with Qm, length 46
  const cidV0Regex = /^Qm[1-9A-HJ-NP-Za-km-z]{44}$/;
  if (cidV0Regex.test(clean)) return true;

  // CIDv1: Typically starts with 'bafy', 'bafk', 'bafz' (Base32/Base58)
  const cidV1Regex = /^baf[a-z0-9]{40,100}$/i;
  if (cidV1Regex.test(clean)) return true;

  return false;
}

/**
 * Extracts pure Content Identifier (CID) from any input (IPFS URI, gateway URL, or raw CID).
 * Guarantees that only the immutable CID string is stored in the database.
 */
export function extractCid(urlOrCid: string): string {
  if (!urlOrCid || typeof urlOrCid !== "string") return "";
  let clean = urlOrCid.trim();

  // 1. Remove ipfs:// protocol prefix
  if (clean.startsWith("ipfs://")) {
    clean = clean.replace("ipfs://", "");
  }

  // 2. Remove any gateway URL prefixes (e.g. https://.../ipfs/<cid>)
  const ipfsIndex = clean.indexOf("/ipfs/");
  if (ipfsIndex !== -1) {
    clean = clean.substring(ipfsIndex + 6);
  }

  // 3. Remove query parameters and hash fragments (e.g. ?filename=test.png)
  const queryIndex = clean.indexOf("?");
  if (queryIndex !== -1) {
    clean = clean.substring(0, queryIndex);
  }
  const hashIndex = clean.indexOf("#");
  if (hashIndex !== -1) {
    clean = clean.substring(0, hashIndex);
  }

  // 4. Remove leading or trailing slashes
  clean = clean.replace(/^\/+|\/+$/g, "");

  // If path contains subpath (e.g. <cid>/image.png), extract primary root CID
  const slashIndex = clean.indexOf("/");
  const rootCid = slashIndex !== -1 ? clean.substring(0, slashIndex) : clean;

  return rootCid;
}

/**
 * Resolves a CID or legacy URL into an active, high-speed gateway HTTP URL.
 * Safely leaves non-IPFS external URLs (e.g. direct HTTPS links) untouched.
 */
export function resolveCidToUrl(
  cidOrUrl: string | null | undefined,
  options?: { gateway?: string; filename?: string }
): string {
  if (!cidOrUrl) return "";
  const trimmed = cidOrUrl.trim();

  // If it's an inline data URI, return as-is
  if (trimmed.startsWith("data:")) {
    return trimmed;
  }

  // If it's a standard HTTP(S) URL that does NOT contain /ipfs/, return as-is
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    if (!trimmed.includes("/ipfs/")) {
      return trimmed;
    }
  }

  // Extract pure CID
  const cid = extractCid(trimmed);
  if (!cid) return "";

  const gateway = options?.gateway || getPrimaryIpfsGateway();
  const normalizedGateway = gateway.endsWith("/") ? gateway : `${gateway}/`;

  let finalUrl = `${normalizedGateway}${cid}`;
  if (options?.filename) {
    finalUrl += `?filename=${encodeURIComponent(options.filename)}`;
  }

  return finalUrl;
}

/**
 * Constructs an ipfs:// URI from any CID or URL.
 */
export function buildIpfsUri(cidOrUrl: string): string {
  const cid = extractCid(cidOrUrl);
  return cid ? `ipfs://${cid}` : "";
}
