import { useState } from "react";
import {
  CreditCard, X, ShieldCheck, ArrowRight, ExternalLink,
  Wallet, Check, Sparkles, Coins, Globe
} from "lucide-react";
import { WORK_PRICE_USD } from "@/lib/settlement";
import { shortAddress } from "@/lib/marketplace";
import { toast } from "sonner";

interface FiatOnrampModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultAddress?: string;
  defaultAmountUsd?: number;
  jobTitle?: string;
}

const PRESET_AMOUNTS = [25, 50, 100, 250, 500];

export function FiatOnrampModal({
  isOpen,
  onClose,
  defaultAddress = "",
  defaultAmountUsd = 50,
  jobTitle,
}: FiatOnrampModalProps) {
  const [amountUsd, setAmountUsd] = useState<number>(defaultAmountUsd);
  const [customAmount, setCustomAmount] = useState<string>(String(defaultAmountUsd));
  const [recipientAddress, setRecipientAddress] = useState<string>(defaultAddress);
  const [selectedProvider, setSelectedProvider] = useState<"transak" | "moonpay" | "ramp">("transak");
  const [currency, setCurrency] = useState<"USD" | "EUR" | "GBP">("USD");

  if (!isOpen) return null;

  const estimatedWork = Math.floor(amountUsd / WORK_PRICE_USD);

  const handleAmountSelect = (amt: number) => {
    setAmountUsd(amt);
    setCustomAmount(String(amt));
  };

  const handleCustomChange = (val: string) => {
    setCustomAmount(val);
    const parsed = parseFloat(val);
    if (!isNaN(parsed) && parsed > 0) {
      setAmountUsd(parsed);
    }
  };

  const handleProceedToPayment = () => {
    const dest = recipientAddress.trim() || defaultAddress;
    if (!dest) {
      toast.error("Please enter or select a recipient wallet address");
      return;
    }

    let checkoutUrl = "";

    if (selectedProvider === "transak") {
      // Transak Web3 onramp universal URL
      const params = new URLSearchParams({
        apiKey: "0c1b72e5-3bb4-4cf9-93e1-7e884ec8178c",
        environment: "PRODUCTION",
        defaultCryptoCurrency: "ETH",
        cryptoCurrencyList: "ETH,USDC,USDT",
        defaultFiatAmount: String(amountUsd),
        defaultFiatCurrency: currency,
        walletAddress: dest,
        themeColor: "000000",
        hideMenu: "true",
      });
      checkoutUrl = `https://global.transak.com/?${params.toString()}`;
    } else if (selectedProvider === "moonpay") {
      // MoonPay universal Web3 checkout URL
      const params = new URLSearchParams({
        apiKey: "pk_test_123",
        currencyCode: "eth",
        baseCurrencyAmount: String(amountUsd),
        baseCurrencyCode: currency.toLowerCase(),
        walletAddress: dest,
        colorCode: "%23000000",
      });
      checkoutUrl = `https://buy.moonpay.com/?${params.toString()}`;
    } else {
      // Ramp Network universal checkout URL
      const params = new URLSearchParams({
        swapAsset: "ETH",
        fiatValue: String(amountUsd),
        fiatCurrency: currency,
        userAddress: dest,
      });
      checkoutUrl = `https://app.ramp.network/?${params.toString()}`;
    }

    toast.info("Opening secure Visa / Mastercard checkout gateway...");
    window.open(checkoutUrl, "_blank", "noopener,noreferrer,width=500,height=700");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-6 shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-foreground text-background">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display font-black text-lg sm:text-xl text-foreground">
                Pay with Visa / Mastercard
              </h2>
              <p className="text-xs text-muted-foreground">
                Global fiat-to-crypto on-ramp • Zero bank account required
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Accepted Payment Rails Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-muted/40 border border-border text-xs">
          <div className="flex items-center gap-2 font-bold text-foreground">
            <span className="px-2 py-0.5 rounded bg-background border border-border">VISA</span>
            <span className="px-2 py-0.5 rounded bg-background border border-border">Mastercard</span>
            <span className="px-2 py-0.5 rounded bg-background border border-border">Apple Pay</span>
            <span className="px-2 py-0.5 rounded bg-background border border-border">Google Pay</span>
          </div>
          <span className="text-[10px] font-semibold text-emerald-600 flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" /> 160+ Countries
          </span>
        </div>

        {/* Job Context if opened from escrow */}
        {jobTitle && (
          <div className="p-3 rounded-xl border border-primary/20 bg-primary/5 text-xs text-muted-foreground">
            Funding Escrow for: <strong className="text-foreground font-semibold">{jobTitle}</strong>
          </div>
        )}

        {/* Select Amount */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
            <span>Select Amount ({currency})</span>
            <div className="flex gap-1 text-[10px]">
              {(["USD", "EUR", "GBP"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`px-1.5 py-0.5 rounded font-bold transition cursor-pointer ${
                    currency === c ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </label>

          <div className="grid grid-cols-5 gap-2">
            {PRESET_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => handleAmountSelect(amt)}
                className={`py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  amountUsd === amt
                    ? "bg-foreground text-background border-foreground shadow-xs"
                    : "bg-background border-border hover:bg-muted text-foreground"
                }`}
              >
                ${amt}
              </button>
            ))}
          </div>

          <div className="relative mt-2">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">$</span>
            <input
              type="number"
              min="10"
              max="10000"
              value={customAmount}
              onChange={(e) => handleCustomChange(e.target.value)}
              placeholder="Or enter custom amount in USD"
              className="w-full rounded-xl border border-border bg-background pl-8 pr-4 py-2.5 text-sm font-semibold outline-none focus:border-primary"
            />
          </div>
        </div>

        {/* Estimated Crypto Credited */}
        <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-emerald-600">Estimated Delivery on L2</span>
            <div className="font-display font-black text-lg sm:text-xl text-foreground flex items-center gap-1.5">
              <Coins className="h-4 w-4 text-emerald-600" />
              <span>{estimatedWork.toLocaleString()} WORK</span>
            </div>
          </div>
          <div className="text-right text-[11px] text-muted-foreground">
            <div>Rate: $0.002 / WORK</div>
            <div className="text-emerald-600 font-semibold">Direct to Wallet</div>
          </div>
        </div>

        {/* Destination Wallet */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
            <span>Destination Wallet Address</span>
            {defaultAddress && (
              <span className="text-[10px] text-primary font-mono font-bold">
                {shortAddress(defaultAddress)}
              </span>
            )}
          </label>
          <div className="relative">
            <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={recipientAddress}
              onChange={(e) => setRecipientAddress(e.target.value)}
              placeholder="0x... your wallet or in-app address"
              className="w-full rounded-xl border border-border bg-background pl-9 pr-3.5 py-2 text-xs font-mono font-medium outline-none focus:border-primary"
            />
          </div>
        </div>

        {/* On-Ramp Provider Selector */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Select On-Ramp Gateway
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "transak", label: "Transak", note: "Global Cards & Apple Pay" },
              { id: "moonpay", label: "MoonPay", note: "Fast Card Checkout" },
              { id: "ramp", label: "Ramp", note: "Low Fee European & US" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedProvider(p.id as any)}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                  selectedProvider === p.id
                    ? "border-foreground bg-muted/60"
                    : "border-border bg-background hover:bg-muted/30"
                }`}
              >
                <div className="font-bold text-xs text-foreground flex items-center justify-between">
                  <span>{p.label}</span>
                  {selectedProvider === p.id && <Check className="h-3 w-3 text-primary" />}
                </div>
                <div className="text-[9px] text-muted-foreground mt-0.5 truncate">{p.note}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2 border-t border-border flex items-center justify-between gap-3">
          <div className="text-[11px] text-muted-foreground">
            Charged: <strong className="text-foreground">${amountUsd} {currency}</strong>
          </div>

          <button
            type="button"
            onClick={handleProceedToPayment}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-foreground text-background px-6 py-3 text-xs font-bold shadow-md hover:opacity-90 active:scale-95 transition cursor-pointer"
          >
            <span>Proceed to Card Checkout</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
