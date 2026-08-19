import { createServerFn } from "@tanstack/react-start";

type WalletAuthInput = { address: string; message: string; signature: `0x${string}` };

export const getMyAttestation = createServerFn({ method: "POST" })
  .inputValidator((data: { address: string }) => data)
  .handler(async ({ data }) => {
    const { getAttestation } = await import("@/lib/kyc.server");
    return getAttestation(data.address);
  });

export const issueKycAttestation = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      auth: WalletAuthInput;
      provider: string;
      fullName: string;
      country: string;
      documentRef: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    const { issueAttestation } = await import("@/lib/kyc.server");
    return issueAttestation(data);
  });

export const revokeKycAttestation = createServerFn({ method: "POST" })
  .inputValidator((data: { auth: WalletAuthInput }) => data)
  .handler(async ({ data }) => {
    const { revokeAttestation } = await import("@/lib/kyc.server");
    return revokeAttestation(data.auth);
  });
