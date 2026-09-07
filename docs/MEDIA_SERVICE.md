# WorkChain Centralized IPFS Media Service Architecture

## 1. Executive Summary & Core Invariant

The **WorkChain Centralized Media Upload Service** is the protocol's canonical pipeline for persisting, verifying, and resolving user media assets (campaign banners, organization logos, profile avatars, task proofs, and general deliverables).

### ⚠️ THE ARCHITECTURAL INVARIANT: NO RAW IMAGES IN DATABASE
> **Under NO circumstances may raw binary buffers, Base64 data URLs (`data:image/...`), or multi-megabyte payloads be written to the database (Supabase/Postgres).**
> 
> Only **immutable Content Identifiers (CIDs)**—e.g. `bafybeih...` or `Qm...`—are stored in database columns. Gateway URLs are dynamically reconstructed at the presentation layer using the configurable gateway resolver.

---

## 2. Media Category Matrix & Validation Limits

All uploads are strictly partitioned into functional categories with tailored size limits, MIME type whitelists, and cryptographic magic-byte header inspection:

| Category Key | Max Size | Allowed MIME Types | Allowed Extensions | Typical Usage |
| :--- | :--- | :--- | :--- | :--- |
| `profile_avatar` | **5 MB** | `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/svg+xml` | `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.svg` | Freelancer & client profile pictures, WNS identity avatars |
| `campaign_banner`| **10 MB** | `image/jpeg`, `image/png`, `image/webp`, `image/gif` | `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif` | ChainHub campaign headers, quest banners, profile backgrounds |
| `logo` | **5 MB** | `image/jpeg`, `image/png`, `image/webp`, `image/svg+xml` | `.jpg`, `.jpeg`, `.png`, `.webp`, `.svg` | Verified organization logos, token emblems, enterprise branding |
| `task_proof` | **15 MB** | `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `application/pdf` | `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.pdf` | Milestone deliverable proofs, errand completion receipts |
| `general_upload`| **15 MB** | All supported image types + `application/pdf` | All supported extensions | General decentralized attachments, contracts, and specs |

### Magic Byte Anti-Masquerading Verification
To prevent malicious files (e.g., `.exe` or `.sh` binaries disguised with a `.png` extension) from infiltrating the network, the service inspects binary headers:
- **PNG**: `89 50 4E 47 0D 0A 1A 0A`
- **JPEG**: `FF D8 FF`
- **GIF**: `47 49 46 38 37 61` or `47 49 46 38 39 61`
- **WebP**: `RIFF` (offset 0) + `WEBP` (offset 8)
- **PDF**: `%PDF-` (`25 50 44 46 2D`)
- **SVG**: Sanitized XML/SVG header markup inspection

---

## 3. Environment Variables & Gateway Configuration

The media service is configured via environment variables in `.env`:

```bash
# Primary IPFS Gateway (must include trailing slash or will be normalized)
# Production default: https://ipfs.io/ipfs/
# Custom node example: https://ipfs.workchain.website/ipfs/
VITE_IPFS_GATEWAY_URL="https://ipfs.io/ipfs/"
IPFS_GATEWAY_URL="https://ipfs.io/ipfs/"

# Remote Pinata / IPFS Pinning Cluster Credentials (Server-side or Build-time)
# When configured, assets are permanently pinned to multi-region IPFS clusters.
VITE_PINATA_JWT="your_pinata_jwt_token_here"
PINATA_JWT="your_pinata_jwt_token_here"

# Optional: Local Kubo/IPFS node API endpoint
IPFS_API_URL="http://127.0.0.1:5001/api/v0"
```

### Multi-Cluster Fallback Chain
If the primary gateway suffers latency or network partitions, the resolver can utilize the built-in resilient gateway chain:
1. Primary configured gateway (`VITE_IPFS_GATEWAY_URL`)
2. `https://cloudflare-ipfs.com/ipfs/`
3. `https://gateway.pinata.cloud/ipfs/`
4. `https://dweb.link/ipfs/`
5. `https://w3s.link/ipfs/`

---

## 4. Front-End Reusable Component: `<MediaUploader />`

Located at: `src/components/media/MediaUploader.tsx`.

The component provides a complete drag-and-drop dropzone, real-time progress bar, stage transitions (`validating` -> `hashing` -> `uploading` -> `pinning` -> `complete`), error alert states, and live decentralized image previews.

### Example: Uploading a Profile Avatar
```tsx
import { useState } from "react";
import { MediaUploader } from "@/components/media/MediaUploader";

export function EditAvatarSection({ currentCid, onSave }: { currentCid: string; onSave: (cid: string) => void }) {
  const [avatarCid, setAvatarCid] = useState(currentCid);

  return (
    <MediaUploader
      kind="profile_avatar"
      value={avatarCid}
      previewVariant="avatar"
      label="Profile Avatar"
      hint="Square image up to 5MB. Pinned permanently to IPFS."
      onChange={({ cid, gatewayUrl }) => {
        // ALWAYS store the pure CID in database state!
        setAvatarCid(cid);
        onSave(cid);
      }}
      onClear={() => {
        setAvatarCid("");
        onSave("");
      }}
    />
  );
}
```

### Example: Uploading a Campaign Banner
```tsx
<MediaUploader
  kind="campaign_banner"
  value={bannerCid}
  previewVariant="banner"
  label="Campaign Banner"
  hint="1920x640 or 16:9 banner for ChainHub."
  onChange={({ cid }) => setBannerCid(cid)}
  onClear={() => setBannerCid("")}
/>
```

### Example: Task Proof Submission
```tsx
<MediaUploader
  kind="task_proof"
  value={submissionProofCid}
  previewVariant="proof"
  label="Deliverable Proof (Screenshot or PDF)"
  onChange={({ cid }) => setSubmissionProofCid(cid)}
/>
```

---

## 5. Programmatic Service Usage

For programmatic uploads without the UI component:

```typescript
import { uploadMedia, uploadProfileAvatar, resolveCidToUrl, extractCid } from "@/lib/media";

// 1. Upload a file directly
const result = await uploadMedia(file, {
  kind: "logo",
  uploaderAddress: "0x1234...",
  onProgress: (p) => {
    console.log(`Stage: ${p.stage}, Progress: ${p.percentage}%`);
  },
});

console.log("Save this to DB:", result.cid); // e.g. "bafybeih..."
console.log("Display in UI:", result.gatewayUrl); // e.g. "https://ipfs.io/ipfs/bafybeih..."

// 2. Resolve any CID or legacy URL to a live gateway link for rendering
const displayUrl = resolveCidToUrl(profile.avatar_url);

// 3. Extract pure CID from any dirty gateway URL or ipfs:// link
const pureCid = extractCid("https://ipfs.io/ipfs/QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco?filename=test.png");
// Returns: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco"
```

---

## 6. Verification & Test Suite

The test suite in `src/lib/__tests__/media-service.test.ts` executes 26 deterministic verification checks covering:
1. **Magic Byte Inspection**: Genuine PNG, JPEG, GIF, WebP, PDF, and SVG vs spoofed binaries.
2. **Category Boundaries**: Enforcing 5MB, 10MB, and 15MB limits.
3. **CID Extraction**: Handling `ipfs://`, gateway URLs, query strings, and nested paths.
4. **Database Invariants**: Ensuring raw Base64 data URLs are never treated as valid CIDs.
5. **Gateway Resolution**: Custom overrides, filename parameters, and external non-IPFS pass-through.

To run the test suite:
```bash
npx tsx src/lib/__tests__/media-service.test.ts
```
