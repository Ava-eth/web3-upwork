import { uploadToIpfs } from "@/lib/ipfs-gateway";

export type UploadKind = "avatar" | "banner" | "resume" | "portfolio";

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

/**
 * Uploads media assets (Avatar, Banner, Resume, Portfolio) to decentralized IPFS.
 * Real binary files stay in IPFS while only the lightweight immutable IPFS URL
 * is saved in Supabase database to minimize database storage costs.
 */
export async function uploadProfileFile(
  address: string,
  kind: UploadKind,
  file: File,
): Promise<{ url: string; path: string; filename: string }> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("File is too large (max 15MB).");
  }

  // Upload to decentralized IPFS gateway
  const ipfsResult = await uploadToIpfs(file);

  return {
    url: ipfsResult.url,
    path: ipfsResult.cid,
    filename: ipfsResult.filename,
  };
}
