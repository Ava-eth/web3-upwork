import { createServerFn } from "@tanstack/react-start";

export const getJobThread = createServerFn({ method: "POST" })
  .inputValidator((data: { jobId: string; viewer: string }) => data)
  .handler(async ({ data }) => {
    const { getThread } = await import("@/lib/appeals.server");
    return getThread(data.jobId, data.viewer);
  });

export const sendJobMessage = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { jobId: string; sender: string; body: string; attachmentUrl?: string }) => data,
  )
  .handler(async ({ data }) => {
    const { postMessage } = await import("@/lib/appeals.server");
    return postMessage(data);
  });

export const openAppeal = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { jobId: string; actor: string; appealType: string; reason: string }) => data,
  )
  .handler(async ({ data }) => {
    const { openAppealRecord } = await import("@/lib/appeals.server");
    return openAppealRecord(data);
  });

export const addAppealEvidence = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      appealId: string;
      submitter: string;
      title: string;
      description?: string;
      url?: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    const { addEvidenceRecord } = await import("@/lib/appeals.server");
    return addEvidenceRecord(data);
  });

export const listMyAppeals = createServerFn({ method: "POST" })
  .inputValidator((data: { viewer: string }) => data)
  .handler(async ({ data }) => {
    const { listAppealsForViewer } = await import("@/lib/appeals.server");
    return listAppealsForViewer(data.viewer);
  });

export const adminResolveAppeal = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      auth: { address: string; message: string; signature: `0x${string}` };
      appealId: string;
      status?: string;
      resolution?: string;
      clientRefundPercent?: number;
      freelancerPaymentPercent?: number;
    }) => data,
  )
  .handler(async ({ data }) => {
    const { adminUpdateAppeal } = await import("@/lib/appeals.server");
    return adminUpdateAppeal(data);
  });

export const adminSendJobMessage = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      auth: { address: string; message: string; signature: `0x${string}` };
      jobId: string;
      body: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    const { adminPostMessage } = await import("@/lib/appeals.server");
    return adminPostMessage(data);
  });

export const listMyThreads = createServerFn({ method: "POST" })
  .inputValidator((data: { viewer: string }) => data)
  .handler(async ({ data }) => {
    const { listThreadsForViewer } = await import("@/lib/appeals.server");
    return { threads: await listThreadsForViewer(data.viewer) };
  });
