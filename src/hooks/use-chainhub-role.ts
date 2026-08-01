import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { getAccountTypes, listOrganisationsForOwner, type Organisation } from "@/lib/marketplace";

export type ChainhubRole = "guest" | "organisation" | "contributor";

/**
 * Strict ChainHub role resolution.
 * - "organisation": wallet owns at least one organisation → can publish quests, cannot contribute.
 * - "contributor": any other connected wallet (freelancer/anonymous) → can contribute, cannot publish.
 * - "guest": no wallet connected.
 */
export function useChainhubRole() {
  const { address } = useAccount();

  const { data: orgs = [], isLoading: loadingOrgs } = useQuery({
    queryKey: ["organisations", address?.toLowerCase()],
    queryFn: () => listOrganisationsForOwner(address!),
    enabled: !!address,
  });

  const { data: accountTypes = [], isLoading: loadingTypes } = useQuery({
    queryKey: ["account-types", address?.toLowerCase()],
    queryFn: () => getAccountTypes(address!),
    enabled: !!address,
  });

  const isLoading = !!address && (loadingOrgs || loadingTypes);
  const org: Organisation | undefined = orgs[0];

  const role: ChainhubRole = !address ? "guest" : org ? "organisation" : "contributor";

  return {
    address,
    role,
    org,
    orgs,
    accountTypes,
    isLoading,
    /** Only organisations may publish campaigns. */
    canPublish: role === "organisation",
    /** Only contributors may submit proof of work. */
    canContribute: role === "contributor",
    /** Client account without an organisation yet — needs to finish setup. */
    needsOrganisation: !!address && accountTypes.includes("client") && !org,
  };
}
