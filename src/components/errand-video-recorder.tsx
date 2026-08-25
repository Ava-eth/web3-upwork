import { useState, useRef, useEffect } from "react";
import { Camera, Square, CheckCircle, Shield, AlertCircle, RefreshCw, Hash } from "lucide-react";
import { hashVideoBlob, storeLocalVideoProof, getLocalVideoProof, VideoProofRecord } from "@/lib/errands";

interface ErrandVideoRecorderProps {
  jobId: string;
  onProofGenerated?: (hash: string) => void;
}

export function ErrandVideoRecorder({ jobId, onProofGenerated }: ErrandVideoRecorderProps) {
  const [recording, setRecording] = useState(false);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [savedProof, setSavedProof] = useState<VideoProofRecord | null>(null);
  const [hashing, setHashing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    getLocalVideoProof(jobId).then((existing) => {
      if (existing) {
        setSavedProof(existing);
        onProofGenerated?.(existing.hash);
      }
    });
  }, [jobId, onProofGenerated]);

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setMediaStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      chunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        setHashing(true);
        const blob = new Blob(chunksRef.current, { type: "video/webm" });
        try {
          const hash = await hashVideoBlob(blob);
          await storeLocalVideoProof(jobId, blob, hash);
          const proofRecord = await getLocalVideoProof(jobId);
          setSavedProof(proofRecord);
          onProofGenerated?.(hash);
        } catch (err) {
          setError("Failed to generate SHA-256 video proof hash.");
        } finally {
          setHashing(false);
        }
      };

      recorder.start();
      setRecording(true);
    } catch (err) {
      setError("Camera permission denied or camera not available.");
    }
  };

  const stopCamera = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      setMediaStream(null);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-500" /> Tamper-Evident Video Log
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Encrypted locally on-device. SHA-256 hash is submitted on-chain. Never broadcast publicly.
          </p>
        </div>
      </div>

      {savedProof ? (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <div className="flex items-center gap-2 text-emerald-500 font-bold text-sm">
              <CheckCircle className="h-4 w-4" /> Video Log Hashed &amp; Secured Locally
            </div>
            <div className="mt-2 font-mono text-[11px] text-muted-foreground break-all flex items-center gap-1">
              <Hash className="h-3 w-3 shrink-0" /> {savedProof.hash}
            </div>
            <div className="mt-1 text-[10px] text-muted-foreground">
              Size: {(savedProof.sizeBytes / 1024 / 1024).toFixed(2)} MB • Captured: {new Date(savedProof.capturedAt).toLocaleString()}
            </div>
          </div>

          <div className="relative aspect-video rounded-xl overflow-hidden bg-black">
            <video src={savedProof.blobUrl} controls className="w-full h-full object-cover" />
          </div>

          <button
            onClick={() => {
              setSavedProof(null);
              startCamera();
            }}
            className="mt-2 text-xs font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
          >
            <RefreshCw className="h-3 w-3" /> Re-record Video Proof
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="relative aspect-video rounded-xl overflow-hidden bg-muted/60 flex items-center justify-center border border-border">
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            {!recording && !mediaStream && (
              <div className="text-center p-4">
                <Camera className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-xs text-muted-foreground font-medium">Record execution log for dual-confirmation proof</p>
              </div>
            )}
            {recording && (
              <div className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full animate-pulse flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-white" /> REC • Local Recording
              </div>
            )}
          </div>

          {error && (
            <div className="text-xs text-destructive flex items-center gap-1 font-semibold">
              <AlertCircle className="h-3.5 w-3.5" /> {error}
            </div>
          )}

          <div className="flex items-center gap-3">
            {!recording ? (
              <button
                onClick={startCamera}
                className="inline-flex items-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-xs font-bold text-background transition hover:opacity-90"
              >
                <Camera className="h-4 w-4" /> Start Video Log
              </button>
            ) : (
              <button
                onClick={stopCamera}
                disabled={hashing}
                className="inline-flex items-center gap-2 rounded-xl bg-destructive px-5 py-2.5 text-xs font-bold text-white transition hover:opacity-90"
              >
                <Square className="h-4 w-4 fill-white" /> {hashing ? "Hashing SHA-256..." : "Stop & Save Hash"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
