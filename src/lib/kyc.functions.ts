import { createServerFn } from "@tanstack/react-start";
import {
  getAttestation,
  submitHumanKyc,
  listAllKycSubmissions,
  approveKycSubmission,
  rejectKycSubmission,
  type WalletAuth,
} from "@/lib/kyc.server";

export const getMyAttestation = createServerFn({ method: "GET" })
  .validator((d: { address: string }) => d)
  .handler(async ({ data }) => {
    return await getAttestation(data.address);
  });

export const submitKycApplication = createServerFn({ method: "POST" })
  .validator(
    (d: {
      auth: WalletAuth;
      fullName: string;
      country: string;
      idType: string;
      documentFrontUrl: string;
      documentBackUrl?: string;
      selfieUrl: string;
      contactHandle?: string;
    }) => d
  )
  .handler(async ({ data }) => {
    return await submitHumanKyc(data);
  });

export const adminListKycQueue = createServerFn({ method: "GET" })
  .handler(async () => {
    return await listAllKycSubmissions();
  });

export const adminApproveKyc = createServerFn({ method: "POST" })
  .validator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    return await approveKycSubmission(data.id);
  });

export const adminRejectKyc = createServerFn({ method: "POST" })
  .validator((d: { id: string; reason: string }) => d)
  .handler(async ({ data }) => {
    return await rejectKycSubmission(data.id, data.reason);
  });
