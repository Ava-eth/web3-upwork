import { createServerFn } from "@tanstack/react-start";
import {
  getAttestation,
  submitHumanKyc,
  listAllKycSubmissions,
  approveKycSubmission,
  rejectKycSubmission,
  revokeKycSubmission,
  type WalletAuth,
} from "@/lib/kyc.server";
import { verifyAdminAuth, type AdminAuth } from "@/lib/admin-auth.server";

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
      txHash?: string;
    }) => d
  )
  .handler(async ({ data }) => {
    return await submitHumanKyc(data);
  });

export const adminListKycQueue = createServerFn({ method: "POST" })
  .validator((d: { auth: AdminAuth }) => d)
  .handler(async ({ data }) => {
    await verifyAdminAuth(data.auth);
    return await listAllKycSubmissions();
  });

export const adminApproveKyc = createServerFn({ method: "POST" })
  .validator((d: { auth: AdminAuth; id: string }) => d)
  .handler(async ({ data }) => {
    const reviewer = await verifyAdminAuth(data.auth);
    return await approveKycSubmission(data.id, reviewer);
  });

export const adminRejectKyc = createServerFn({ method: "POST" })
  .validator((d: { auth: AdminAuth; id: string; reason: string }) => d)
  .handler(async ({ data }) => {
    const reviewer = await verifyAdminAuth(data.auth);
    return await rejectKycSubmission(data.id, data.reason, reviewer);
  });

export const adminRevokeKyc = createServerFn({ method: "POST" })
  .validator((d: { auth: AdminAuth; id: string; reason: string }) => d)
  .handler(async ({ data }) => {
    const reviewer = await verifyAdminAuth(data.auth);
    return await revokeKycSubmission(data.id, data.reason, reviewer);
  });
