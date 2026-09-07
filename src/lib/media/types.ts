/**
 * WorkChain Centralized Media Upload Service
 * Type definitions for media categories, upload options, progress, and results.
 */

export type MediaCategory =
  | "profile_avatar"
  | "campaign_banner"
  | "logo"
  | "task_proof"
  | "general_upload";

export interface MediaCategoryConfig {
  maxSizeBytes: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  recommendedDimensions?: string;
  description: string;
}

export interface MediaUploadProgress {
  percentage: number;
  loadedBytes: number;
  totalBytes: number;
  stage: "validating" | "hashing" | "uploading" | "pinning" | "complete" | "error";
  message?: string;
}

export interface MediaUploadOptions {
  kind: MediaCategory;
  uploaderAddress?: string;
  onProgress?: (progress: MediaUploadProgress) => void;
  metadata?: Record<string, string>;
}

export interface MediaUploadResult {
  /** The pure IPFS Content Identifier (CID). MUST be the only string stored in the database! */
  cid: string;
  /** Resolved public gateway URL for immediate browser rendering */
  gatewayUrl: string;
  /** Upload category */
  kind: MediaCategory;
  /** Original uploaded filename */
  filename: string;
  /** Uploaded file size in bytes */
  sizeBytes: number;
  /** Verified MIME type */
  mimeType: string;
  /** Whether the asset was pinned to remote IPFS clusters */
  pinned: boolean;
  /** Timestamp of upload */
  uploadedAt: string;
}

export interface MediaValidationResult {
  valid: boolean;
  error?: string;
  detectedMimeType?: string;
}

export interface ServerUploadPayload {
  kind: MediaCategory;
  filename: string;
  mimeType: string;
  base64Data: string;
  uploaderAddress?: string;
  metadata?: Record<string, string>;
}
