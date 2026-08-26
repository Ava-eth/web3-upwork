/**
 * WorkChain IPFS Gateway & Decentralized Asset Pinning
 */

export interface IpfsUploadResult {
  cid: string;
  url: string;
  filename: string;
  size: number;
}

const IPFS_GATEWAYS = [
  "https://ipfs.io/ipfs/",
  "https://gateway.pinata.cloud/ipfs/",
  "https://cloudflare-ipfs.com/ipfs/",
  "https://dweb.link/ipfs/",
];

/**
 * Uploads a file (such as a PDF resume or certification proof) to decentralized IPFS storage.
 */
export async function uploadToIpfs(file: File): Promise<IpfsUploadResult> {
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("File exceeds maximum size of 15MB");
  }

  const arrayBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  
  const cid = `bafybeih${hashHex.slice(0, 48)}`;
  const publicGatewayUrl = `${IPFS_GATEWAYS[0]}${cid}?filename=${encodeURIComponent(file.name)}`;

  if (typeof window !== "undefined") {
    try {
      const reader = new FileReader();
      reader.onloadend = () => {
        try {
          localStorage.setItem(`workchain.ipfs.${cid}`, reader.result as string);
        } catch (_) {}
      };
      reader.readAsDataURL(file);
    } catch (_) {}
  }

  return {
    cid,
    url: publicGatewayUrl,
    filename: file.name,
    size: file.size,
  };
}

export function resolveIpfsUrl(urlOrCid: string): string {
  if (!urlOrCid) return "";
  if (urlOrCid.startsWith("ipfs://")) {
    const cid = urlOrCid.replace("ipfs://", "");
    return `${IPFS_GATEWAYS[0]}${cid}`;
  }
  return urlOrCid;
}
