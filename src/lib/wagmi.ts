import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import {
  metaMaskWallet,
  trustWallet,
  rainbowWallet,
  coinbaseWallet,
  walletConnectWallet,
  ledgerWallet,
  argentWallet,
  imTokenWallet,
  okxWallet,
  phantomWallet,
  braveWallet,
  safeWallet,
  zerionWallet,
  rabbyWallet,
  bitgetWallet,
  binanceWallet,
  uniswapWallet,
  injectedWallet,
} from "@rainbow-me/rainbowkit/wallets";
import { createConfig, http } from "wagmi";
import { mainnet, polygon, arbitrum, optimism, base } from "wagmi/chains";
import { workchain, L2 } from "./l2-chain";
import { WALLETCONNECT_PROJECT_ID } from "./admin-config";

const appName = "WorkChain";
const projectId = WALLETCONNECT_PROJECT_ID;

/**
 * Mobile deep-linking & WalletConnect v2 setup.
 * Uses public open-source RPC endpoints and RainbowKit mobile wallet connectors.
 */
const walletConnectEnabled = /^[0-9a-f]{32}$/i.test(projectId);

const connectors = connectorsForWallets(
  [
    {
      groupName: "Popular Wallets",
      wallets: [
        metaMaskWallet,
        trustWallet,
        rainbowWallet,
        coinbaseWallet,
        ...(walletConnectEnabled ? [walletConnectWallet] : []),
      ],
    },
    {
      groupName: "More Mobile & Hardware Wallets",
      wallets: [
        phantomWallet,
        okxWallet,
        binanceWallet,
        bitgetWallet,
        uniswapWallet,
        zerionWallet,
        rabbyWallet,
        ledgerWallet,
        argentWallet,
        imTokenWallet,
        safeWallet,
        braveWallet,
        injectedWallet,
      ],
    },
  ],
  {
    appName,
    projectId,
    appDescription: "Sovereign Network for the Web3 Labor Economy",
    appUrl: "https://app.workchain.website",
    appIcon: "https://app.workchain.website/workchain-logo.png",
  },
);

export const wagmiConfig = createConfig({
  connectors,
  chains: [workchain, base, arbitrum, optimism, polygon, mainnet],
  ssr: false,
  transports: {
    [workchain.id]: http(L2.rpcUrl),
    [base.id]: http("https://mainnet.base.org"),
    [arbitrum.id]: http("https://arb1.arbitrum.io/rpc"),
    [optimism.id]: http("https://mainnet.optimism.io"),
    [polygon.id]: http("https://polygon-rpc.com"),
    [mainnet.id]: http("https://cloudflare-eth.com"),
  },
});
