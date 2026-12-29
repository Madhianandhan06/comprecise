"use client";

import { useEffect, useRef, useState } from "react";

interface CameraViewProps {
  stream: MediaStream;
  facingMode: "environment" | "user";
  onCapture: (image: Blob) => void;
  onSwitchCamera: () => void;
  capturePending: boolean;
}

export function CameraView({
  stream,
  facingMode,
  onCapture,
  onSwitchCamera,
  capturePending,
}: CameraViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.srcObject = stream;
    void video.play();

    return () => {
      video.srcObject = null;
    };
  }, [stream]);

  function capture() {
    const video = videoRef.current;
    if (isCapturing || !video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return;

    setIsCapturing(true);
    if (facingMode === "user") {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (image) => {
        if (image) onCapture(image);
        setIsCapturing(false);
      },
      "image/jpeg",
      0.98,
    );
  }

  return (
    <div className="overflow-hidden rounded-[1.75rem] bg-[#101815]">
      <div className="relative aspect-[4/5] max-h-[65vh] min-h-[300px]">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={`h-full w-full object-cover ${facingMode === "user" ? "-scale-x-100" : ""}`}
          aria-label="Live camera preview"
        />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
          <span className="rounded-full bg-black/45 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
            LIVE PREVIEW
          </span>
          <button
            type="button"
            onClick={onSwitchCamera}
            aria-label={`Switch to ${facingMode === "environment" ? "front" : "rear"} camera`}
            className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-lg text-[#18322a] shadow-lg transition hover:bg-white"
          >
            ↻
          </button>
        </div>
      </div>
      <div className="flex items-center gap-3 p-4">
        <button
          type="button"
          onClick={capture}
          disabled={capturePending || isCapturing}
          className="min-h-14 flex-1 rounded-2xl bg-[#b8edcf] px-5 text-base font-bold text-[#17372a] transition hover:bg-[#a7e4c1] disabled:cursor-wait disabled:opacity-60"
        >
          {capturePending || isCapturing ? "Processing…" : "Take photo"}
        </button>
      </div>
    </div>
  );
}
