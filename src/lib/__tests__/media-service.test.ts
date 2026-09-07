/**
 * WorkChain Centralized Media Upload Service - Comprehensive Test Suite
 * Validates magic-byte inspection, size boundaries, CID extraction, gateway resolution,
 * and the database "no raw images" invariant.
 */

import {
  detectMimeTypeFromMagicBytes,
  validateMediaBuffer,
  MEDIA_CATEGORY_CONFIG,
} from "../media/validation";
import {
  extractCid,
  isValidCid,
  resolveCidToUrl,
  getPrimaryIpfsGateway,
  buildIpfsUri,
} from "../media/gateway";
import type { MediaCategory } from "../media/types";

export function runMediaServiceTests() {
  console.log("===============================================================================");
  console.log("Starting WorkChain Centralized Media Service Verification Test Suite");
  console.log("===============================================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, details?: string) {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${testName}`);
      if (details) console.error(`    Details: ${details}`);
      failed++;
    }
  }

  // -------------------------------------------------------------------------
  // 1. Magic Byte Inspection & Anti-Masquerading Tests
  // -------------------------------------------------------------------------
  console.log("--- TEST GROUP 1: Magic Byte Inspection & File Format Integrity ---");

  // PNG: 89 50 4E 47
  const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert(
    detectMimeTypeFromMagicBytes(pngHeader) === "image/png",
    "Detects genuine PNG headers correctly"
  );

  // JPEG: FF D8 FF
  const jpegHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
  assert(
    detectMimeTypeFromMagicBytes(jpegHeader) === "image/jpeg",
    "Detects genuine JPEG headers correctly"
  );

  // GIF: GIF89a (47 49 46 38)
  const gifHeader = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
  assert(
    detectMimeTypeFromMagicBytes(gifHeader) === "image/gif",
    "Detects genuine GIF headers correctly"
  );

  // WEBP: RIFF....WEBP
  const webpHeader = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
  ]);
  assert(
    detectMimeTypeFromMagicBytes(webpHeader) === "image/webp",
    "Detects genuine WebP headers correctly"
  );

  // PDF: %PDF-
  const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x35]);
  assert(
    detectMimeTypeFromMagicBytes(pdfHeader) === "application/pdf",
    "Detects genuine PDF headers correctly"
  );

  // SVG text
  const svgHeader = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
  assert(
    detectMimeTypeFromMagicBytes(svgHeader) === "image/svg+xml",
    "Detects valid SVG markup headers correctly"
  );

  // Malicious Executable disguised as PNG
  const fakePng = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]); // Windows PE EXE header
  assert(
    detectMimeTypeFromMagicBytes(fakePng) === null,
    "Rejects executable binary disguised with .png extension"
  );

  // -------------------------------------------------------------------------
  // 2. Category Buffer Validation & Size Limits
  // -------------------------------------------------------------------------
  console.log("\n--- TEST GROUP 2: Category Validation & Size Boundaries ---");

  // Valid 1MB PNG Avatar
  const validAvatar = new Uint8Array(1024 * 1024);
  validAvatar.set(pngHeader);
  const avatarCheck = validateMediaBuffer(validAvatar, "avatar.png", "profile_avatar");
  assert(avatarCheck.valid === true, "Valid 1MB PNG avatar passes validation");

  // Oversized 6MB Avatar (Limit: 5MB)
  const oversizedAvatar = new Uint8Array(6 * 1024 * 1024);
  oversizedAvatar.set(pngHeader);
  const avatarOverCheck = validateMediaBuffer(oversizedAvatar, "huge.png", "profile_avatar");
  assert(
    avatarOverCheck.valid === false && Boolean(avatarOverCheck.error?.includes("exceeds the 5MB")),
    "Rejects avatar exceeding 5MB ceiling with descriptive error"
  );

  // Valid 8MB Campaign Banner (Limit: 10MB)
  const validBanner = new Uint8Array(8 * 1024 * 1024);
  validBanner.set(jpegHeader);
  const bannerCheck = validateMediaBuffer(validBanner, "banner.jpg", "campaign_banner");
  assert(bannerCheck.valid === true, "Valid 8MB JPEG banner passes validation");

  // Invalid File Extension for Avatar (.exe)
  const badExt = validateMediaBuffer(validAvatar, "virus.exe", "profile_avatar");
  assert(
    badExt.valid === false && Boolean(badExt.error?.includes("Unsupported file extension")),
    "Rejects forbidden file extension .exe"
  );

  // Valid Task Proof PDF (Limit: 15MB)
  const validProof = new Uint8Array(12 * 1024 * 1024);
  validProof.set(pdfHeader);
  const proofCheck = validateMediaBuffer(validProof, "milestone-proof.pdf", "task_proof");
  assert(proofCheck.valid === true, "Valid 12MB PDF task proof passes validation");

  // -------------------------------------------------------------------------
  // 3. CID Extraction & Database Invariant Verification
  // -------------------------------------------------------------------------
  console.log("\n--- TEST GROUP 3: CID Extraction & 'No Raw Images in DB' Invariant ---");

  const rawCidV0 = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";
  const rawCidV1 = "bafybeihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku";

  // Validate CID checks
  assert(isValidCid(rawCidV0) === true, "Recognizes valid IPFS CIDv0 (Base58)");
  assert(isValidCid(rawCidV1) === true, "Recognizes valid IPFS CIDv1 (Base32)");
  assert(isValidCid("not-a-valid-cid") === false, "Rejects invalid string as CID");

  // Extract from plain CID
  assert(extractCid(rawCidV0) === rawCidV0, "Extracts pure CID from clean CIDv0");
  assert(extractCid(rawCidV1) === rawCidV1, "Extracts pure CID from clean CIDv1");

  // Extract from ipfs:// protocol
  assert(
    extractCid(`ipfs://${rawCidV1}`) === rawCidV1,
    "Extracts pure CID from ipfs:// URI"
  );

  // Extract from public Gateway URL with query string and anchors
  const complexGatewayUrl = `https://gateway.pinata.cloud/ipfs/${rawCidV0}?filename=contract_audit.pdf#section-2`;
  assert(
    extractCid(complexGatewayUrl) === rawCidV0,
    "Extracts pure CID from complex gateway URL with query params and anchors"
  );

  // INVARIANT CHECK: Guarantee no base64 or raw data URLs ever pass as CIDs
  const fakeBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  assert(
    isValidCid(extractCid(fakeBase64)) === false,
    "INVARIANT: Raw base64 data URLs cannot be treated as valid CIDs"
  );

  // -------------------------------------------------------------------------
  // 4. Configurable Gateway Resolution Tests
  // -------------------------------------------------------------------------
  console.log("\n--- TEST GROUP 4: Configurable Gateway Resolution ---");

  const defaultGateway = getPrimaryIpfsGateway();
  assert(
    defaultGateway.startsWith("http") && defaultGateway.endsWith("/"),
    "Default gateway is a properly formatted URL ending with slash"
  );

  // Resolving pure CID to gateway URL
  const resolvedV1 = resolveCidToUrl(rawCidV1);
  assert(
    resolvedV1 === `${defaultGateway}${rawCidV1}`,
    "Resolves pure CID to primary gateway URL"
  );

  // Resolving with custom gateway override
  const customGateway = "https://custom.workchain.website/ipfs/";
  const resolvedCustom = resolveCidToUrl(rawCidV1, { gateway: customGateway });
  assert(
    resolvedCustom === `${customGateway}${rawCidV1}`,
    "Resolves CID through custom configurable gateway override"
  );

  // Resolving with filename hint
  const resolvedWithFilename = resolveCidToUrl(rawCidV1, { filename: "profile avatar.png" });
  assert(
    resolvedWithFilename.includes("?filename=profile%20avatar.png"),
    "Appends URL-encoded filename query parameter for browser downloads"
  );

  // External non-IPFS URL pass-through
  const externalTwitterUrl = "https://pbs.twimg.com/profile_images/123/avatar.jpg";
  assert(
    resolveCidToUrl(externalTwitterUrl) === externalTwitterUrl,
    "Safely passes through external non-IPFS HTTPS image URLs without corruption"
  );

  // Build IPFS URI
  assert(
    buildIpfsUri(complexGatewayUrl) === `ipfs://${rawCidV0}`,
    "Builds canonical ipfs:// URI from gateway URL"
  );

  console.log("\n===============================================================================");
  console.log(`Test Execution Finished: ${passed} Passed, ${failed} Failed`);
  console.log("===============================================================================\n");

  return { passed, failed };
}

// Direct CLI execution support
if (typeof process !== "undefined" && process.argv[1]?.includes("media-service.test")) {
  runMediaServiceTests();
}
