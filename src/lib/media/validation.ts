/**
 * WorkChain Media Validation Service
 * Enforces file size limits, MIME type whitelists, and cryptographic magic-byte header inspection.
 */

import type { MediaCategory, MediaCategoryConfig, MediaValidationResult } from "./types";

export const MEDIA_CATEGORY_CONFIG: Record<MediaCategory, MediaCategoryConfig> = {
  profile_avatar: {
    maxSizeBytes: 5 * 1024 * 1024, // 5 MB
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/svg+xml",
    ],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"],
    recommendedDimensions: "400x400 (1:1 Square)",
    description: "Profile avatar displayed across WNS identity, proposals, and public profiles.",
  },
  campaign_banner: {
    maxSizeBytes: 10 * 1024 * 1024, // 10 MB
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".gif"],
    recommendedDimensions: "1920x640 (3:1) or 1200x630 (16:9)",
    description: "Wide header banner for ChainHub campaigns and organization branding.",
  },
  logo: {
    maxSizeBytes: 5 * 1024 * 1024, // 5 MB
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/svg+xml"],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".svg"],
    recommendedDimensions: "512x512 or scalable vector SVG",
    description: "Organization, token, or project branding logo.",
  },
  task_proof: {
    maxSizeBytes: 15 * 1024 * 1024, // 15 MB
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "application/pdf",
    ],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".gif", ".pdf"],
    description: "Cryptographic deliverables, milestone artifacts, and task completion proofs.",
  },
  general_upload: {
    maxSizeBytes: 15 * 1024 * 1024, // 15 MB
    allowedMimeTypes: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/svg+xml",
      "application/pdf",
    ],
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".pdf"],
    description: "General decentralized attachments and documentation.",
  },
};

/**
 * Inspects binary magic bytes to detect real file format and prevent masquerading attacks.
 */
export function detectMimeTypeFromMagicBytes(bytes: Uint8Array): string | null {
  if (!bytes || bytes.length < 4) return null;

  // PNG: 89 50 4E 47
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // GIF: GIF87a or GIF89a (47 49 46 38)
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return "image/gif";
  }

  // WEBP: "RIFF" (0..3) ... "WEBP" (8..11)
  if (bytes.length >= 12) {
    const isRiff =
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
    const isWebp =
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    if (isRiff && isWebp) return "image/webp";
  }

  // PDF: %PDF (25 50 44 46)
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return "application/pdf";
  }

  // SVG: textual scan for "<svg" or "<?xml" with "<svg"
  try {
    const headerStr = new TextDecoder("utf-8")
      .decode(bytes.slice(0, Math.min(bytes.length, 512)))
      .trim()
      .toLowerCase();
    if (headerStr.includes("<svg") || (headerStr.startsWith("<?xml") && headerStr.includes("<svg"))) {
      return "image/svg+xml";
    }
  } catch (_) {}

  return null;
}

/**
 * Validates a file buffer against category limits, MIME types, and magic bytes.
 */
export function validateMediaBuffer(
  buffer: Uint8Array,
  filename: string,
  kind: MediaCategory,
  claimedMimeType?: string
): MediaValidationResult {
  const config = MEDIA_CATEGORY_CONFIG[kind];
  if (!config) {
    return { valid: false, error: `Invalid media category: ${kind}` };
  }

  // 1. Validate File Size
  if (buffer.length === 0) {
    return { valid: false, error: "File payload is empty (0 bytes)." };
  }
  if (buffer.length > config.maxSizeBytes) {
    const maxMb = (config.maxSizeBytes / (1024 * 1024)).toFixed(0);
    const actualMb = (buffer.length / (1024 * 1024)).toFixed(2);
    return {
      valid: false,
      error: `File size exceeds the ${maxMb}MB maximum limit for ${kind} (Uploaded: ${actualMb}MB).`,
    };
  }

  // 2. Validate File Extension
  const lowerName = filename.toLowerCase();
  const hasValidExt = config.allowedExtensions.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    return {
      valid: false,
      error: `Unsupported file extension for ${kind}. Allowed: ${config.allowedExtensions.join(", ")}`,
    };
  }

  // 3. Inspect Magic Bytes
  const detectedMime = detectMimeTypeFromMagicBytes(buffer);
  const effectiveMime = detectedMime || claimedMimeType;

  if (!effectiveMime || !config.allowedMimeTypes.includes(effectiveMime)) {
    return {
      valid: false,
      error: `File content does not match allowed types for ${kind}. Allowed: ${config.allowedMimeTypes.join(", ")}`,
    };
  }

  return {
    valid: true,
    detectedMimeType: effectiveMime,
  };
}

/**
 * Helper to validate File object on the client side before upload starts.
 */
export async function validateMediaFile(
  file: File,
  kind: MediaCategory
): Promise<MediaValidationResult> {
  const config = MEDIA_CATEGORY_CONFIG[kind];
  if (!config) {
    return { valid: false, error: `Invalid media category: ${kind}` };
  }

  // Quick size check
  if (file.size > config.maxSizeBytes) {
    const maxMb = (config.maxSizeBytes / (1024 * 1024)).toFixed(0);
    return {
      valid: false,
      error: `File exceeds maximum allowed size of ${maxMb}MB.`,
    };
  }

  // Read header for magic bytes
  try {
    const slice = file.slice(0, 512);
    const arrayBuffer = await slice.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    return validateMediaBuffer(bytes, file.name, kind, file.type);
  } catch (err) {
    return {
      valid: false,
      error: `Failed to inspect file: ${(err as Error).message}`,
    };
  }
}
