import React, { useRef, useState, useCallback, useEffect } from "react";
import {
  Upload,
  Loader2,
  X,
  Check,
  AlertCircle,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import type { MediaCategory, MediaUploadProgress } from "@/lib/media/types";
import { uploadMedia } from "@/lib/media/media-service";
import { resolveCidToUrl, extractCid, isValidCid } from "@/lib/media/gateway";
import { MEDIA_CATEGORY_CONFIG } from "@/lib/media/validation";

export interface MediaUploaderProps {
  /** Upload category determines size limit, MIME types, and preview layout */
  kind: MediaCategory;
  /** Current value: can be a pure CID, an ipfs:// URI, or legacy gateway URL */
  value?: string | null;
  /**
   * Callback fired when upload completes.
   * CRITICAL: Save result.cid to the database — never the full gateway URL or binary blob!
   */
  onChange: (result: {
    cid: string;
    gatewayUrl: string;
    filename: string;
    sizeBytes: number;
    mimeType: string;
  }) => void;
  /** Callback fired when user removes the asset */
  onClear?: () => void;
  /** Optional custom field label */
  label?: string;
  /** Optional custom helper text */
  hint?: string;
  /** Layout variant for the preview */
  previewVariant?: "avatar" | "banner" | "logo" | "proof" | "compact" | "auto";
  /** Optional wallet address of the uploader for audit tracking */
  uploaderAddress?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Custom CSS container class */
  className?: string;
}

export function MediaUploader({
  kind,
  value,
  onChange,
  onClear,
  label,
  hint,
  previewVariant = "auto",
  uploaderAddress,
  disabled = false,
  className = "",
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<MediaUploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justCompleted, setJustCompleted] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);

  const config = MEDIA_CATEGORY_CONFIG[kind] || MEDIA_CATEGORY_CONFIG.general_upload;
  const currentCid = value ? extractCid(value) : "";
  const resolvedUrl = value ? resolveCidToUrl(value) : "";

  // Reset load error if value changes
  useEffect(() => {
    setImageLoadError(false);
  }, [value]);

  // Determine effective preview variant
  const effectiveVariant =
    previewVariant === "auto"
      ? kind === "profile_avatar"
        ? "avatar"
        : kind === "campaign_banner"
        ? "banner"
        : kind === "logo"
        ? "logo"
        : kind === "task_proof"
        ? "proof"
        : "compact"
      : previewVariant;

  const handleFile = useCallback(
    async (file?: File | null) => {
      if (!file || disabled) return;

      setError(null);
      setImageLoadError(false);
      setIsUploading(true);
      setJustCompleted(false);
      setProgress({
        percentage: 0,
        loadedBytes: 0,
        totalBytes: file.size,
        stage: "validating",
        message: "Validating file...",
      });

      try {
        const result = await uploadMedia(file, {
          kind,
          uploaderAddress,
          onProgress: (p) => setProgress(p),
        });

        onChange({
          cid: result.cid,
          gatewayUrl: result.gatewayUrl,
          filename: result.filename,
          sizeBytes: result.sizeBytes,
          mimeType: result.mimeType,
        });

        setJustCompleted(true);
        setTimeout(() => setJustCompleted(false), 4000);
      } catch (err) {
        setError((err as Error).message || "Media upload failed.");
      } finally {
        setIsUploading(false);
        setProgress(null);
      }
    },
    [kind, uploaderAddress, disabled, onChange]
  );

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && !isUploading) setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) void handleFile(droppedFile);
  };

  const triggerPicker = () => {
    if (!disabled && !isUploading) {
      inputRef.current?.click();
    }
  };

  return (
    <div className={`space-y-2.5 ${className}`}>
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-foreground">{label}</label>
          <span className="text-[11px] text-muted-foreground">
            Max {(config.maxSizeBytes / (1024 * 1024)).toFixed(0)}MB
          </span>
        </div>
      )}

      {/* Hidden native input */}
      <input
        ref={inputRef}
        type="file"
        accept={config.allowedExtensions.join(",")}
        className="hidden"
        disabled={disabled || isUploading}
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {/* Current Value Preview Block */}
      {value && !isUploading && (
        <div className="relative group rounded-xl border border-border bg-card overflow-hidden transition-all shadow-sm">
          {effectiveVariant === "avatar" && (
            <div className="p-3 flex items-center gap-4">
              <div className="relative h-20 w-20 shrink-0 rounded-2xl overflow-hidden border border-border bg-muted flex items-center justify-center">
                {imageLoadError ? (
                  <ImageIcon className="h-8 w-8 text-muted-foreground" />
                ) : (
                  <img
                    src={resolvedUrl}
                    alt="Avatar"
                    className="h-full w-full object-cover"
                    onError={() => setImageLoadError(true)}
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-medium text-success">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>IPFS Decentralized Asset</span>
                </div>
                <p className="mt-0.5 font-mono text-[11px] text-muted-foreground truncate">
                  CID: {currentCid || "Legacy asset"}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={triggerPicker}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <RefreshCw className="h-3 w-3" /> Replace
                  </button>
                  {resolvedUrl && (
                    <a
                      href={resolvedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
                    >
                      <ExternalLink className="h-3 w-3" /> View Gateway
                    </a>
                  )}
                </div>
              </div>
              {onClear && (
                <button
                  type="button"
                  onClick={onClear}
                  aria-label="Remove image"
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {effectiveVariant === "banner" && (
            <div className="relative">
              <div className="h-28 sm:h-36 w-full bg-muted overflow-hidden">
                {imageLoadError ? (
                  <div className="h-full w-full flex items-center justify-center text-xs text-muted-foreground">
                    <ImageIcon className="h-6 w-6 mr-2" /> Failed to load banner preview
                  </div>
                ) : (
                  <img
                    src={resolvedUrl}
                    alt="Banner"
                    className="h-full w-full object-cover"
                    onError={() => setImageLoadError(true)}
                  />
                )}
              </div>
              <div className="p-2.5 bg-card border-t border-border flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 truncate">
                  <span className="inline-flex items-center gap-1 text-success font-medium text-[11px]">
                    <ShieldCheck className="h-3 w-3" /> IPFS Pinned
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground truncate">
                    {currentCid}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={triggerPicker}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Replace
                  </button>
                  {onClear && (
                    <button
                      type="button"
                      onClick={onClear}
                      className="text-xs font-semibold text-destructive hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {effectiveVariant === "logo" && (
            <div className="p-3 flex items-center gap-3">
              <div className="h-16 w-16 shrink-0 rounded-xl border border-border bg-muted/40 flex items-center justify-center overflow-hidden p-1">
                {imageLoadError ? (
                  <ImageIcon className="h-6 w-6 text-muted-foreground" />
                ) : (
                  <img
                    src={resolvedUrl}
                    alt="Logo"
                    className="max-h-full max-w-full object-contain"
                    onError={() => setImageLoadError(true)}
                  />
                )}
              </div>
              <div className="flex-1 min-w-0 text-xs">
                <p className="font-semibold text-foreground truncate">Organization Logo</p>
                <p className="font-mono text-[11px] text-muted-foreground truncate mt-0.5">
                  CID: {currentCid}
                </p>
                <div className="mt-1 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={triggerPicker}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Replace
                  </button>
                  {resolvedUrl && (
                    <a
                      href={resolvedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground"
                    >
                      Inspect <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
              {onClear && (
                <button
                  type="button"
                  onClick={onClear}
                  className="p-1 rounded text-muted-foreground hover:text-destructive transition"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {(effectiveVariant === "proof" || effectiveVariant === "compact") && (
            <div className="p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 shrink-0 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    Decentralized Proof Asset
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground truncate">
                    CID: {currentCid}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {resolvedUrl && (
                  <a
                    href={resolvedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
                  >
                    <ExternalLink className="h-3 w-3" /> View
                  </a>
                )}
                <button
                  type="button"
                  onClick={triggerPicker}
                  className="rounded-md border border-border px-2.5 py-1 text-xs font-semibold hover:bg-muted transition"
                >
                  Replace
                </button>
                {onClear && (
                  <button
                    type="button"
                    onClick={onClear}
                    className="p-1 text-muted-foreground hover:text-destructive transition"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Upload Dropzone (shown when no value or when uploading) */}
      {(!value || isUploading) && (
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={triggerPicker}
          className={`relative rounded-xl border-2 border-dashed p-5 text-center transition-all cursor-pointer ${
            isDragging
              ? "border-primary bg-primary/5 scale-[1.01]"
              : isUploading
              ? "border-primary/50 bg-muted/40 pointer-events-none"
              : "border-border hover:border-primary/60 hover:bg-muted/30"
          } ${disabled ? "opacity-50 pointer-events-none" : ""}`}
        >
          {isUploading ? (
            <div className="space-y-3 py-2">
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-primary">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{progress?.message || "Uploading to IPFS..."}</span>
              </div>

              {/* Progress bar */}
              <div className="w-full max-w-xs mx-auto bg-muted rounded-full h-2 overflow-hidden border border-border">
                <div
                  className="bg-primary h-full transition-all duration-300 ease-out"
                  style={{ width: `${progress?.percentage || 0}%` }}
                />
              </div>

              <div className="flex justify-between max-w-xs mx-auto text-[10px] text-muted-foreground font-mono">
                <span>Stage: {progress?.stage || "uploading"}</span>
                <span>{progress?.percentage || 0}%</span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="mx-auto h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Click to upload or drag & drop
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {config.allowedExtensions.map((e) => e.toUpperCase()).join(", ")} up to{" "}
                  {(config.maxSizeBytes / (1024 * 1024)).toFixed(0)}MB
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Completion feedback banner */}
      {justCompleted && (
        <div className="flex items-center gap-1.5 text-xs text-success bg-success/10 border border-success/20 px-3 py-1.5 rounded-lg">
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>Permanently pinned to IPFS! Pure CID saved to state.</span>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="flex items-start gap-2 text-xs text-destructive bg-destructive/10 border border-destructive/20 p-2.5 rounded-lg">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold">Upload Error</p>
            <p className="mt-0.5 text-[11px] opacity-90">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-destructive hover:opacity-70"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Custom hint */}
      {hint && !error && !justCompleted && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
