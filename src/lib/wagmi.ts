import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import {
  metaMaskWallet,
  rainbowWallet,
  coinbaseWallet,
  walletConnectWallet,
  rabbyWallet,
  phantomWallet,
  injectedWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { createConfig, http, createStorage, cookieStorage } from "wagmi";
import { mainnet, polygon, arbitrum, optimism, base } from "wagmi/chains";
import { workchain, L2 } from "./l2-chain";
import { WALLETCONNECT_PROJECT_ID } from "./admin-config";

const appName = "WorkChain";
const projectId = WALLETCONNECT_PROJECT_ID;

const walletConnectEnabled = Boolean(projectId && /^[0-9a-f]{32}$/i.test(projectId));

const connectors = connectorsForWallets(
  [
    {
      groupName: "Popular Wallets",
      wallets: [
        injectedWallet,
        metaMaskWallet,
        rainbowWallet,
        coinbaseWallet,
        rabbyWallet,
        phantomWallet,
        ...(walletConnectEnabled ? [walletConnectWallet] : []),
      ],
    },
  ],
  {
    appName,
    projectId: projectId || "c0a7d97b39868731d7f6b978931215b3",
    appDescription: "Sovereign Network for the Web3 Labor Economy",
    appUrl: "https://workchain.website",
    appIcon: "https://workchain.website/workchain-logo.png",
  },
);

export const wagmiConfig = createConfig({
  connectors,
  chains: [workchain, base, arbitrum, optimism, polygon, mainnet],
  ssr: true,
  storage: createStorage({
    storage: typeof window !== "undefined" ? window.localStorage : cookieStorage,
    key: "workchain.wagmi.store.v2",
  }),
  transports: {
    [workchain.id]: http(L2.rpcUrl, {
      timeout: 8000,
      retryCount: 2,
      retryDelay: 1000,
    }),
    [base.id]: http("https://mainnet.base.org", { timeout: 8000 }),
    [arbitrum.id]: http("https://arb1.arbitrum.io/rpc", { timeout: 8000 }),
    [optimism.id]: http("https://mainnet.optimism.io", { timeout: 8000 }),
    [polygon.id]: http("https://polygon-rpc.com", { timeout: 8000 }),
    [mainnet.id]: http("https://cloudflare-eth.com", { timeout: 8000 }),
  },
});
