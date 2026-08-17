/**
 * Live market data for the settlement tokens.
 *
 * Prices come from the CoinGecko public API (no key required) and token logos
 * come from the Uniswap default token list, keyed by chain id + address.
 * Both are read client-side and cached by react-query.
 */

export const COINGECKO_IDS: Record<string, string> = {
  USDC: "usd-coin",
  USDT: "tether",
  DAI: "dai",
  ETH: "ethereum",
  WETH: "weth",
};

export type PriceMap = Record<string, number>;

/** Spot USD price for each settlement token symbol. */
export async function fetchTokenPrices(symbols: string[]): Promise<PriceMap> {
  const ids = Array.from(new Set(symbols.map((s) => COINGECKO_IDS[s]).filter(Boolean)));
  if (ids.length === 0) return {};

  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(",")}&vs_currencies=usd`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Unable to load live prices");
  const json = (await res.json()) as Record<string, { usd?: number }>;

  const out: PriceMap = {};
  for (const symbol of symbols) {
    const id = COINGECKO_IDS[symbol];
    const usd = id ? json[id]?.usd : undefined;
    if (typeof usd === "number") out[symbol] = usd;
  }
  return out;
}

export type TokenLogoMap = Record<string, string>;

const logoKey = (chainId: number, address: string) => `${chainId}:${address.toLowerCase()}`;

/** Logo URLs from the Uniswap default token list. */
export async function fetchUniswapLogos(): Promise<TokenLogoMap> {
  const res = await fetch("https://tokens.uniswap.org");
  if (!res.ok) throw new Error("Unable to load the Uniswap asset pack");
  const json = (await res.json()) as {
    tokens: { chainId: number; address: string; logoURI?: string }[];
  };

  const map: TokenLogoMap = {};
  for (const t of json.tokens) {
    if (t.logoURI) map[logoKey(t.chainId, t.address)] = ipfsToHttp(t.logoURI);
  }
  return map;
}

export function logoFor(map: TokenLogoMap | undefined, chainId: number, address: string): string | undefined {
  return map?.[logoKey(chainId, address)];
}

function ipfsToHttp(uri: string): string {
  return uri.startsWith("ipfs://") ? `https://ipfs.io/ipfs/${uri.slice(7)}` : uri;
}

/** Brand marks for the settlement networks, served from the Uniswap assets repo. */
export const CHAIN_LOGOS: Record<number, string> = {
  1: "https://raw.githubusercontent.com/Uniswap/assets/master/blockchains/ethereum/info/logo.png",
  8453: "https://raw.githubusercontent.com/base-org/brand-kit/main/logo/symbol/Base_Symbol_Blue.svg",
  137: "https://raw.githubusercontent.com/Uniswap/assets/master/blockchains/polygon/info/logo.png",
  42161: "https://raw.githubusercontent.com/Uniswap/assets/master/blockchains/arbitrum/info/logo.png",
  10: "https://raw.githubusercontent.com/Uniswap/assets/master/blockchains/optimism/info/logo.png",
};
