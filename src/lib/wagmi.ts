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
 * WalletConnect only works with a real 32-char cloud project id. When the
 * placeholder is still in place we drop the connector entirely instead of
 * firing failing requests at the WalletConnect relay on every page load.
 */
const walletConnectEnabled = /^[0-9a-f]{32}$/i.test(projectId);

/**
 * Mobile deep-linking: each of these wallet connectors ships with a
 * universal link / custom scheme. On mobile browsers RainbowKit will
 * open the wallet app directly (or App Store fallback) instead of just
 * showing a QR code. WalletConnect stays as the universal fallback.
 */
const connectors = connectorsForWallets(
  [
    {
      groupName: "Popular",
      wallets: [
        metaMaskWallet,
        trustWallet,
        rainbowWallet,
        coinbaseWallet,
        ...(walletConnectEnabled ? [walletConnectWallet] : []),
      ],
    },
    {
      groupName: "More wallets",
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
  { appName, projectId: walletConnectEnabled ? projectId : "" },
);

export const wagmiConfig = createConfig({
  connectors,
  chains: [mainnet, polygon, arbitrum, optimism, base, workchain],
  ssr: true,
  transports: {
    [mainnet.id]: http(),
    [polygon.id]: http(),
    [arbitrum.id]: http(),
    [optimism.id]: http(),
    [base.id]: http(),
    [workchain.id]: http(L2.rpcUrl),
  },
});
