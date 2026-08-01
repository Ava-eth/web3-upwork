import { supabase } from "@/integrations/supabase/client";
import { normalizeAddress } from "@/lib/marketplace";

const BUCKET = "profile-files";
/** ~10 years, so stored links don't rot for profile assets. */
const SIGNED_URL_TTL = 60 * 60 * 24 * 365 * 10;

export type UploadKind = "avatar" | "banner" | "resume" | "portfolio";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
}

/** Uploads a file to the private profile bucket and returns a long-lived signed URL. */
export async function uploadProfileFile(
  address: string,
  kind: UploadKind,
  file: File,
): Promise<{ url: string; path: string; filename: string }> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("File is too large (max 10MB).");
  }
  const path = `${normalizeAddress(address)}/${kind}/${Date.now()}-${safeName(file.name)}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { cacheControl: "3600", upsert: true, contentType: file.type || undefined });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, SIGNED_URL_TTL);
  if (error) throw error;

  return { url: data.signedUrl, path, filename: file.name };
}
