import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { getAccountTypes, type AccountType } from "@/lib/marketplace";

/**
 * Strict marketplace role resolution.
 * - Freelancer accounts may bid on jobs, never post them.
 * - Client / anonymous accounts may post jobs, never bid.
 * - A wallet with no account type yet can do neither until it picks one.
 */
export function useAccountRole() {
  const { address, isConnected } = useAccount();

  const { data: types = [], isLoading } = useQuery({
    queryKey: ["account-types", address],
    queryFn: () => getAccountTypes(address!),
    enabled: !!address,
  });

  const has = (t: AccountType) => types.includes(t);
  const connected = isConnected && !!address;

  return {
    address,
    isConnected: connected,
    types,
    isLoading: connected && isLoading,
    hasAccount: types.length > 0,
    isFreelancer: has("freelancer"),
    isClient: has("client") || has("anonymous"),
    /** Only client / anonymous accounts can post jobs. */
    canPostJobs: connected && (has("client") || has("anonymous")),
    /** Only freelancer accounts can submit proposals. */
    canApply: connected && has("freelancer"),
  };
}
