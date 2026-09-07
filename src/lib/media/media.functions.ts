/**
 * WorkChain TanStack Start Server Functions for Media Service
 * Handles client-to-server RPC bridging for backend IPFS uploads and validations.
 */

import { createServerFn } from "@tanstack/react-start";
import type { ServerUploadPayload } from "./types";

export const uploadMediaServerFn = createServerFn({ method: "POST" })
  .inputValidator((data: ServerUploadPayload) => data)
  .handler(async ({ data }) => {
    const { processMediaUploadAuthoritative } = await import("./media.server");
    return processMediaUploadAuthoritative(data);
  });
