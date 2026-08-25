/**
 * Core Errands Library
 * Handles Geolocation proximity calculations, SHA-256 local video hashing,
 * IndexedDB storage, and 24-hour timeout auto-release tracking.
 */

import { haversineKm } from "./vpn-detector";

export interface ErrandLocation {
  latitude: number;
  longitude: number;
  addressName?: string;
}

export interface VideoProofRecord {
  jobId: string;
  hash: string;
  blobUrl: string;
  capturedAt: string;
  sizeBytes: number;
}

/** Check if runner is within maximum allowed proximity (default 500m / 0.5km) */
export function isWithinProximity(
  userLat: number,
  userLng: number,
  targetLat: number,
  targetLng: number,
  maxDistanceKm = 0.5
): { inRange: boolean; distanceKm: number } {
  const dist = haversineKm(userLat, userLng, targetLat, targetLng);
  return {
    inRange: dist <= maxDistanceKm,
    distanceKm: Math.round(dist * 100) / 100,
  };
}

/** Hashes a video Blob on-device using Web Crypto SHA-256 */
export async function hashVideoBlob(videoBlob: Blob): Promise<string> {
  const arrayBuffer = await videoBlob.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

const DB_NAME = "workchain_errand_proofs";
const STORE_NAME = "video_proofs";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "jobId" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Stores an encrypted/raw video log locally in IndexedDB */
export async function storeLocalVideoProof(jobId: string, blob: Blob, hash: string): Promise<void> {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put({
      jobId,
      blob,
      hash,
      capturedAt: new Date().toISOString(),
      sizeBytes: blob.size,
    });
  } catch (err) {
    console.warn("Failed to store local video proof in IndexedDB:", err);
  }
}

/** Retrieves local video proof from IndexedDB */
export async function getLocalVideoProof(jobId: string): Promise<VideoProofRecord | null> {
  try {
    const db = await openDb();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(jobId);
      req.onsuccess = () => {
        if (!req.result) return resolve(null);
        const url = URL.createObjectURL(req.result.blob);
        resolve({
          jobId: req.result.jobId,
          hash: req.result.hash,
          blobUrl: url,
          capturedAt: req.result.capturedAt,
          sizeBytes: req.result.sizeBytes,
        });
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

/** Formats 24-hour timeout remaining for auto-release */
export function getAutoReleaseTimeoutRemaining(submittedAtIso?: string | null): {
  expired: boolean;
  hoursRemaining: number;
  minutesRemaining: number;
  label: string;
} {
  if (!submittedAtIso) {
    return { expired: false, hoursRemaining: 24, minutesRemaining: 0, label: "24h remaining" };
  }
  const submittedMs = new Date(submittedAtIso).getTime();
  const deadlineMs = submittedMs + 24 * 60 * 60 * 1000;
  const nowMs = Date.now();
  const remainingMs = deadlineMs - nowMs;

  if (remainingMs <= 0) {
    return { expired: true, hoursRemaining: 0, minutesRemaining: 0, label: "Auto-release eligible" };
  }

  const hours = Math.floor(remainingMs / (1000 * 60 * 60));
  const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));

  return {
    expired: false,
    hoursRemaining: hours,
    minutesRemaining: minutes,
    label: `${hours}h ${minutes}m remaining until auto-release`,
  };
}
