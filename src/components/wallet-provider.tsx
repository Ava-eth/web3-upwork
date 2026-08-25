import { RainbowKitProvider, lightTheme } from "@rainbow-me/rainbowkit";
import { WagmiProvider } from "wagmi";
import { wagmiConfig } from "@/lib/wagmi";
import "@rainbow-me/rainbowkit/styles.css";

export function WalletProvider({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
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
