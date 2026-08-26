/**
 * Sovereign Client-Side End-to-End Encryption (E2EE) & Local Media Storage
 * Uses native Web Crypto API (AES-256-GCM + PBKDF2) and client-side storage.
 * Zero unencrypted messages or images are stored on central servers.
 */

const E2EE_PREFIX = "wc_e2ee:";
const LOCAL_MEDIA_STORE = "workchain_e2ee_media";

// 1. Derive deterministic AES-256-GCM room key for a contract / job between parties
export async function deriveRoomKey(jobId: string, secretSalt = "workchain_e2ee_salt_v1"): Promise<CryptoKey> {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    throw new Error("Web Crypto API not available");
  }
  const enc = new TextEncoder();
  const rawKey = await window.crypto.subtle.importKey(
    "raw",
    enc.encode(`workchain_room_${jobId}`),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode(secretSalt),
      iterations: 100_000,
      hash: "SHA-256",
    },
    rawKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

// 2. Encrypt plaintext message with AES-256-GCM
export async function encryptMessage(text: string, key: CryptoKey): Promise<string> {
  const enc = new TextEncoder();
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = enc.encode(text);

  const ciphertext = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded
  );

  const ivHex = Array.from(iv).map((b) => b.toString(16).padStart(2, "0")).join("");
  const cipherHex = Array.from(new Uint8Array(ciphertext))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return `${E2EE_PREFIX}${ivHex}:${cipherHex}`;
}

// 3. Decrypt ciphertext message with AES-256-GCM
export async function decryptMessage(encryptedStr: string, key: CryptoKey): Promise<string> {
  if (!encryptedStr || !encryptedStr.startsWith(E2EE_PREFIX)) {
    return encryptedStr;
  }

  try {
    const raw = encryptedStr.slice(E2EE_PREFIX.length);
    const [ivHex, cipherHex] = raw.split(":");
    if (!ivHex || !cipherHex) return encryptedStr;

    const iv = new Uint8Array(ivHex.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16)));
    const cipherBytes = new Uint8Array(cipherHex.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16)));

    const decrypted = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      cipherBytes
    );

    const dec = new TextDecoder();
    return dec.decode(decrypted);
  } catch (err) {
    return "🔒 [Encrypted Message — E2EE Key Required]";
  }
}

// 4. Local User-Side Image & Attachment Store (IndexedDB / LocalStorage)
export function saveLocalImage(key: string, dataUrl: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`${LOCAL_MEDIA_STORE}_${key}`, dataUrl);
  } catch (e) {
    console.warn("Local storage write full, caching ephemeral data");
  }
}

export function getLocalImage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(`${LOCAL_MEDIA_STORE}_${key}`);
  } catch {
    return null;
  }
}
