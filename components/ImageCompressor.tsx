"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CameraView } from "@/components/CameraView";
import { CompressionSettings } from "@/components/CompressionSettings";
import { ImageResult } from "@/components/ImageResult";
import { compressImage, type CompressionResult, type ImageFormat } from "@/lib/compressImage";

type CameraFacingMode = "environment" | "user";

export function ImageCompressor() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<CameraFacingMode>("environment");
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [original, setOriginal] = useState<Blob | null>(null);
  const [compression, setCompression] = useState<CompressionResult | null>(null);
  const [targetKb, setTargetKb] = useState(100);
  const [customTarget, setCustomTarget] = useState("100");
  const [format, setFormat] = useState<ImageFormat>("image/jpeg");
  const [compressing, setCompressing] = useState(false);
  const [processingError, setProcessingError] = useState("");
  const [compressionAttempt, setCompressionAttempt] = useState(0);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
  }, []);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const startCamera = useCallback(async (mode: CameraFacingMode = facingMode) => {
    stopCamera();
    setCameraError("");
    setCameraLoading(true);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access isn’t supported by this browser. Choose an image file instead.");
      }

      const nextStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: mode } },
      });
      streamRef.current = nextStream;
      setStream(nextStream);
      setFacingMode(mode);
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setCameraError("Camera access was denied. Allow camera access in your browser settings, or choose an image file.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setCameraError("No camera was found on this device. Choose an image file instead.");
      } else {
        setCameraError(
          error instanceof Error
            ? `${error.message} You can choose an image file instead.`
            : "The camera could not be started. Choose an image file instead.",
        );
      }
    } finally {
      setCameraLoading(false);
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    if (!original) {
      return;
    }

    let cancelled = false;

    compressImage(original, targetKb * 1024, format)
      .then((result) => {
        if (!cancelled) setCompression(result);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setProcessingError(
            error instanceof Error ? error.message : "The image could not be compressed.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setCompressing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [original, targetKb, format, compressionAttempt]);

  function acceptImage(image: Blob) {
    stopCamera();
    setOriginal(image);
    setCompression(null);
    setCompressing(true);
    setProcessingError("");
  }

  function chooseFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (file) acceptImage(file);
    event.currentTarget.value = "";
  }

  function changeTarget(kb: number) {
    if (!Number.isFinite(kb) || kb <= 0) return;
    if (kb !== targetKb) {
      setCompressing(true);
      setProcessingError("");
    }
    setTargetKb(kb);
    setCustomTarget(String(kb));
  }

  function changeFormat(nextFormat: ImageFormat) {
    if (nextFormat !== format) {
      setCompressing(true);
      setProcessingError("");
      setFormat(nextFormat);
    }
  }

  async function retake() {
    setOriginal(null);
    setCompression(null);
    setCompressing(false);
    setProcessingError("");
    await startCamera();
  }

  return (
    <main className="min-h-screen px-4 pb-10 pt-7 sm:px-6 sm:pt-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-7 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5" aria-label="SnapShrink home">
            <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-[#193b2c] text-lg text-[#b8edcf]">✳</span>
            <span className="text-lg font-extrabold tracking-tight">SnapShrink</span>
          </Link>
          <span className="hidden rounded-full border border-[#e1e7df] px-3 py-1.5 text-xs font-medium text-[#65736b] sm:block">
            Private by design · No uploads
          </span>
        </header>

        <section className="mb-7 max-w-2xl">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#58836b]">Camera to compressed image</p>
          <h1 className="text-3xl font-extrabold leading-tight tracking-[-0.04em] sm:text-5xl">
            Smaller photos,<br className="sm:hidden" /> right from your camera.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#68766e] sm:text-base">
            Take a photo, choose a size, and save it. Your image stays on this device throughout.
          </p>
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)] lg:items-start">
          <div className="space-y-4">
            {original && compression ? (
              <ImageResult
                original={original}
                compressed={compression.blob}
                width={compression.width}
                height={compression.height}
                format={format}
                onRetake={retake}
                busy={compressing}
              />
            ) : original ? (
              <section className="grid min-h-72 place-items-center rounded-[1.75rem] border border-[#e5e9e3] bg-white p-6 text-center">
                <div>
                  <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-[#edf8f1] text-xl text-[#1e593a]">
                    {processingError ? "!" : "…"}
                  </span>
                  <p className="font-bold">{processingError ? "Compression failed" : "Optimizing your photo…"}</p>
                  <p className="mt-2 text-sm text-[#738079]">
                    {processingError
                      ? "Try again, or choose a different image."
                      : "Your image is being processed privately on this device."}
                  </p>
                </div>
              </section>
            ) : stream ? (
              <CameraView
                stream={stream}
                facingMode={facingMode}
                onCapture={acceptImage}
                onSwitchCamera={() => {
                  void startCamera(facingMode === "environment" ? "user" : "environment");
                }}
                capturePending={cameraLoading}
              />
            ) : (
              <section className="rounded-[1.75rem] border border-[#e5e9e3] bg-white p-5 sm:p-7">
                <div className="mb-6 grid aspect-[4/3] min-h-52 place-items-center rounded-2xl bg-[#eef2ed]">
                  <div className="text-center">
                    <span className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-white text-3xl shadow-sm" aria-hidden="true">◎</span>
                    <p className="text-sm font-semibold text-[#33443c]">Your camera preview will appear here</p>
                    <p className="mt-1 text-xs text-[#738079]">Photos are processed locally on your device</p>
                  </div>
                </div>
                {cameraError && (
                  <p role="alert" className="mb-4 rounded-xl bg-[#fff4e8] p-3 text-sm leading-relaxed text-[#855426]">
                    {cameraError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  disabled={cameraLoading}
                  className="min-h-14 w-full rounded-2xl bg-[#193b2c] px-5 text-base font-bold text-white transition hover:bg-[#244e3a] disabled:cursor-wait disabled:opacity-60"
                >
                  {cameraLoading ? "Opening camera…" : "Open camera"}
                </button>
                <div className="my-4 flex items-center gap-3 text-xs text-[#96a098]">
                  <span className="h-px flex-1 bg-[#e8ece7]" />
                  OR
                  <span className="h-px flex-1 bg-[#e8ece7]" />
                </div>
                <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border border-[#dfe5df] px-5 text-sm font-bold text-[#24382e] transition hover:bg-[#f7f8f5]">
                  Choose an image
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={chooseFile}
                    className="sr-only"
                  />
                </label>
                <p className="mt-3 text-center text-xs text-[#8b978f]">JPEG, PNG, WebP and other common formats</p>
              </section>
            )}

            {compressing && original && (
              <p role="status" className="rounded-xl bg-[#edf8f1] px-4 py-3 text-sm font-medium text-[#1e593a]">
                Compressing your image…
              </p>
            )}
            {processingError && (
              <p role="alert" className="rounded-xl bg-[#fff4e8] px-4 py-3 text-sm text-[#855426]">
                {processingError}
              </p>
            )}
            {original && processingError && (
              <button
                type="button"
                onClick={() => {
                  setProcessingError("");
                  setCompressing(true);
                  setCompressionAttempt((attempt) => attempt + 1);
                }}
                className="min-h-12 rounded-xl bg-[#193b2c] px-4 text-sm font-bold text-white"
              >
                Try again
              </button>
            )}
            {original && (
              <label className="block cursor-pointer text-center text-sm font-semibold text-[#59675f] underline decoration-[#c8d1c9] underline-offset-4">
                Choose a different image
                <input type="file" accept="image/*" onChange={chooseFile} className="sr-only" />
              </label>
            )}
          </div>

          <div className="space-y-4">
            <CompressionSettings
              targetKb={targetKb}
              customTarget={customTarget}
              format={format}
              onTargetChange={changeTarget}
              onCustomTargetChange={setCustomTarget}
              onFormatChange={changeFormat}
            />
            <div className="rounded-2xl border border-[#e5e9e3] bg-[#f1f4ef] p-4">
              <p className="text-sm font-bold">How it works</p>
              <p className="mt-1 text-sm leading-6 text-[#68766e]">
                We adjust image quality first, then resize only when needed. Everything runs locally in your browser.
              </p>
            </div>
          </div>
        </div>

        <footer className="mt-8 text-center text-xs text-[#8b978f]">
          Your photos never leave your device.
        </footer>
      </div>
    </main>
  );
}
