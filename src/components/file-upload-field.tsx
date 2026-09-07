import { MediaUploader } from "@/components/media/MediaUploader";
import type { UploadKind } from "@/lib/storage";
import type { MediaCategory } from "@/lib/media/types";

type Props = {
  address?: string;
  kind: UploadKind;
  accept?: string;
  value: string;
  onUploaded: (result: { url: string; filename: string; cid?: string }) => void;
  onClear?: () => void;
  /** Show a square image preview instead of a filename chip. */
  preview?: "image" | "banner" | "none";
  hint?: string;
};

function mapKindToCategory(kind: UploadKind): MediaCategory {
  switch (kind) {
    case "avatar":
      return "profile_avatar";
    case "banner":
      return "campaign_banner";
    case "resume":
      return "task_proof";
    case "portfolio":
    default:
      return "general_upload";
  }
}

function mapPreviewVariant(
  preview: "image" | "banner" | "none",
  kind: UploadKind
): "avatar" | "banner" | "proof" | "compact" {
  if (preview === "image") return "avatar";
  if (preview === "banner") return "banner";
  if (kind === "resume") return "proof";
  return "compact";
}

export function FileUploadField({
  address,
  kind,
  value,
  onUploaded,
  onClear,
  preview = "none",
  hint,
}: Props) {
  const mediaCategory = mapKindToCategory(kind);
  const previewVariant = mapPreviewVariant(preview, kind);

  return (
    <MediaUploader
      kind={mediaCategory}
      value={value}
      uploaderAddress={address}
      hint={hint}
      previewVariant={previewVariant}
      onChange={(res) => {
        onUploaded({
          url: res.gatewayUrl,
          filename: res.filename,
          cid: res.cid,
        });
      }}
      onClear={onClear}
    />
  );
}
