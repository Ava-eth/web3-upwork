import { RainbowKitProvider, lightTheme } from "@rainbow-me/rainbowkit";
import { WagmiProvider, useAccount } from "wagmi";
import { useEffect } from "react";
import { wagmiConfig } from "@/lib/wagmi";
import { setActiveWnsWallet } from "@/lib/wns";
import "@rainbow-me/rainbowkit/styles.css";

function WnsWalletSync() {
  const { address } = useAccount();
  useEffect(() => {
    setActiveWnsWallet(address);
  }, [address]);
  return null;
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <WnsWalletSync />
      <RainbowKitProvider
        appInfo={{
          appName: "WorkChain",
          learnMoreUrl: "https://workchain.website",
        }}
        theme={lightTheme({
          accentColor: "#000000",
          accentColorForeground: "#ffffff",
          borderRadius: "medium",
          fontStack: "system",
        })}
        modalSize="compact"
        coolMode
        showRecentTransactions
      >
        {children}
      </RainbowKitProvider>
    </WagmiProvider>
  );
}
