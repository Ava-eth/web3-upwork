/**
 * WorkChain Storage & Asset Service (Backward-Compatible Adapter)
 * Delegates all asset persistence to the Centralized IPFS Media Service.
 * Guarantees that raw images NEVER touch the database — only immutable CIDs.
 */

import { uploadMedia, resolveCidToUrl, extractCid } from "@/lib/media";
import type { MediaCategory } from "@/lib/media/types";

export type UploadKind = "avatar" | "banner" | "resume" | "portfolio";

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

/**
 * Maps legacy UploadKind strings to the canonical MediaCategory taxonomy.
 */
function mapLegacyKind(kind: UploadKind): MediaCategory {
  switch (kind) {
    case "avatar":
      return "profile_avatar";
    case "banner":
      return "campaign_banner";
    case "resume":
    case "portfolio":
    default:
      return "general_upload";
  }
}

/**
 * Uploads media assets (Avatar, Banner, Resume, Portfolio) to decentralized IPFS.
 * Ensures the binary file is pinned to IPFS while only the lightweight immutable CID
 * is returned for database storage.
 */
export async function uploadProfileFile(
  address: string,
  kind: UploadKind,
  file: File
): Promise<{ url: string; path: string; cid: string; filename: string }> {
  const mediaKind = mapLegacyKind(kind);

  const result = await uploadMedia(file, {
    kind: mediaKind,
    uploaderAddress: address,
  });

  return {
    url: result.gatewayUrl,
    path: result.cid,
    cid: result.cid,
    filename: result.filename,
  };
}

export { resolveCidToUrl, extractCid };
