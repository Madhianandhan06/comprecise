"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";

interface CameraViewProps {
  stream: MediaStream | null;
  facingMode: "environment" | "user";
  cameraLoading: boolean;
  cameraError: string;
  children: ReactNode;
  onCapture: (image: Blob) => void;
  onOpenCamera: () => void;
  onChooseFile: (file: File) => void;
  onCancel: () => void;
  onSwitchCamera: () => void;
}

export function CameraView({
  stream,
  facingMode,
  cameraLoading,
  cameraError,
  children,
  onCapture,
  onOpenCamera,
  onChooseFile,
  onCancel,
  onSwitchCamera,
}: CameraViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;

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

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (file) onChooseFile(file);
    event.currentTarget.value = "";
  }

  return (
    <section>
      <div className="relative aspect-[4/5] max-h-[58dvh] w-full overflow-hidden rounded-2xl bg-[#171321]">
        {stream ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`absolute inset-0 h-full w-full object-cover ${facingMode === "user" ? "-scale-x-100" : ""}`}
            aria-label="Live camera preview"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-[#17131e]">
            <div className="flex flex-col items-center gap-3 text-center text-white/65">
              {cameraLoading ? (
                <span className="h-7 w-7 animate-spin rounded-full border-2 border-white/20 border-t-white/80" />
              ) : (
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-8 w-8">
                  <path d="M4 7h3l1.5-2h7L17 7h3v12H4V7Z" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="12" cy="13" r="3.5" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              )}
              <span className="text-xs font-medium">
                {cameraLoading ? "Opening camera..." : "Camera preview unavailable"}
              </span>
            </div>
          </div>
        )}
        {stream && (
          <div className="pointer-events-none absolute inset-x-5 top-[18%] bottom-[18%]">
            <span className="absolute left-0 top-0 h-5 w-5 rounded-tl-lg border-l-2 border-t-2 border-white/70" />
            <span className="absolute right-0 top-0 h-5 w-5 rounded-tr-lg border-r-2 border-t-2 border-white/70" />
            <span className="absolute bottom-0 left-0 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-white/70" />
            <span className="absolute bottom-0 right-0 h-5 w-5 rounded-br-lg border-b-2 border-r-2 border-white/70" />
          </div>
        )}
        {(stream || cameraLoading) && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel camera"
            className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-black/45 text-xl text-white backdrop-blur"
          >
            ×
          </button>
        )}
        <div className="absolute inset-x-3 bottom-3">{children}</div>
      </div>

      {cameraError && (
        <p role="alert" className="mt-2 rounded-lg bg-[#33232d] px-3 py-2 text-xs leading-relaxed text-[#ffd0bd]">
          {cameraError}
        </p>
      )}

      <div className="mt-4 flex items-center justify-between px-2">
        <label className="grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-[#1a1622] text-white transition hover:bg-[#292333]" aria-label="Choose from gallery">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
            <rect x="3.5" y="3.5" width="17" height="17" rx="3" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="9" cy="9" r="1.5" fill="currentColor" />
            <path d="m5 18 5-5 3 3 2-2 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          </svg>
          <input type="file" accept="image/*" onChange={chooseFile} className="sr-only" />
        </label>

        <button
          type="button"
          onClick={stream ? capture : onOpenCamera}
          disabled={cameraLoading || isCapturing}
          aria-label={
            stream
              ? isCapturing
                ? "Processing photo"
                : "Take photo"
              : cameraLoading
                ? "Opening camera"
                : "Open camera"
          }
          className="grid h-[70px] w-[70px] place-items-center rounded-full border-4 border-white bg-[#ff875f] p-1 shadow-lg transition active:scale-95 disabled:cursor-wait disabled:opacity-60"
        >
          <span className="grid h-full w-full place-items-center rounded-full bg-[#ff875f] text-2xl font-bold text-[#27151b]">
            {cameraLoading || isCapturing ? "…" : stream ? "" : "↗"}
          </span>
        </button>

        <button
          type="button"
          onClick={onSwitchCamera}
          disabled={!stream || cameraLoading}
          className="grid h-12 w-12 place-items-center rounded-full bg-[#1a1622] text-xl text-white transition hover:bg-[#292333] disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={`Flip to ${facingMode === "environment" ? "front" : "rear"} camera`}
        >
          ↻
        </button>
      </div>
    </section>
  );
}
