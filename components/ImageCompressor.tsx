"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CameraView } from "@/components/CameraView";
import { CompressionSettings } from "@/components/CompressionSettings";
import { ImageResult } from "@/components/ImageResult";
import { ProcessingView } from "@/components/ProcessingView";
import { compressImage, type CompressionResult, type ImageFormat } from "@/lib/compressImage";
import {
  PASSPORT_ASPECT_RATIO,
  PASSPORT_TARGET_KB,
  type CameraAspectRatio,
} from "@/lib/cameraPresets";

type CameraFacingMode = "environment" | "user";

export function ImageCompressor() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraRequestRef = useRef(0);
  const [facingMode, setFacingMode] = useState<CameraFacingMode>("environment");
  const [aspectRatio, setAspectRatio] = useState<CameraAspectRatio>("4:5");
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [original, setOriginal] = useState<Blob | null>(null);
  const [compression, setCompression] = useState<CompressionResult | null>(null);
  const [targetKb, setTargetKb] = useState(50);
  const [customTarget, setCustomTarget] = useState("50");
  const [customSelected, setCustomSelected] = useState(false);
  const [format, setFormat] = useState<ImageFormat>("image/jpeg");
  const [processingError, setProcessingError] = useState("");
  const [compressionAttempt, setCompressionAttempt] = useState(0);

  const stopCamera = useCallback(() => {
    cameraRequestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
    setCameraLoading(false);
  }, []);

  useEffect(() => () => {
    cameraRequestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const startCamera = useCallback(async (mode: CameraFacingMode) => {
    stopCamera();
    const requestId = ++cameraRequestRef.current;
    setCameraError("");
    setCameraLoading(true);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access isn’t supported by this browser. Choose an image from your gallery.");
      }

      const nextStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: mode } },
      });
      if (requestId !== cameraRequestRef.current) {
        nextStream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = nextStream;
      setStream(nextStream);
      setFacingMode(mode);
    } catch (error) {
      if (requestId !== cameraRequestRef.current) return;
      const name = error instanceof DOMException ? error.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setCameraError("Camera access was denied. Allow camera access, or choose an image from your gallery.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setCameraError("No camera was found. Choose an image from your gallery instead.");
      } else {
        setCameraError(
          error instanceof Error
            ? `${error.message} You can choose an image from your gallery instead.`
            : "The camera could not be started. Choose an image from your gallery instead.",
        );
      }
    } finally {
      if (requestId === cameraRequestRef.current) setCameraLoading(false);
    }
  }, [stopCamera]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void startCamera("environment"), 0);
    return () => window.clearTimeout(timeoutId);
  }, [startCamera]);

  useEffect(() => {
    if (!original) return;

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
      });

    return () => {
      cancelled = true;
    };
  }, [original, targetKb, format, compressionAttempt]);

  function acceptImage(image: Blob) {
    stopCamera();
    setOriginal(image);
    setCompression(null);
    setProcessingError("");
  }

  function changeTarget(kb: number, isCustom: boolean) {
    if (!Number.isSafeInteger(kb) || kb <= 0) return;

    setCustomSelected(isCustom);
    setCustomTarget(String(kb));
    if (kb !== targetKb) {
      setTargetKb(kb);
      if (original) {
        setProcessingError("");
      }
    }
  }

  function selectCustomTarget() {
    setCustomSelected(true);
  }

  function changeFormat(nextFormat: ImageFormat) {
    if (nextFormat !== format) {
      setFormat(nextFormat);
      if (original) {
        setProcessingError("");
      }
    }
  }

  function applyPassportPreset() {
    setAspectRatio(PASSPORT_ASPECT_RATIO);
    changeTarget(PASSPORT_TARGET_KB, false);
    changeFormat("image/jpeg");
  }

  function retryCompression() {
    setProcessingError("");
    setCompressionAttempt((attempt) => attempt + 1);
  }

  async function retake() {
    setOriginal(null);
    setCompression(null);
    setProcessingError("");
    await startCamera(facingMode);
  }

  const hasResult = Boolean(original && compression);

  return (
    <main className="min-h-dvh bg-[#17131e] text-white">
      <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-[#0e0b14] px-4 pb-6 pt-4">
        <header className={`relative mb-3 flex h-8 items-center ${hasResult ? "justify-between" : "justify-center"}`}>
          {hasResult ? (
            <button
              type="button"
              onClick={() => void retake()}
              className="flex items-center gap-1 text-xs font-bold text-white"
            >
              <span aria-hidden="true">←</span>
              Retake
            </button>
          ) : (
            <Link href="/" aria-label="SnapShrink home" className="text-sm font-extrabold tracking-wide">
              SnapShrink
            </Link>
          )}
          {hasResult && (
            <h1 className="absolute left-1/2 -translate-x-1/2 text-sm font-bold">Your photo</h1>
          )}
        </header>

        {original ? (
          compression ? (
            <ImageResult
              original={original}
              compressed={compression.blob}
              width={compression.width}
              height={compression.height}
              targetKb={targetKb}
              customTarget={customTarget}
              customSelected={customSelected}
              format={format}
              error={processingError}
              onTargetChange={changeTarget}
              onCustomTargetChange={setCustomTarget}
              onCustomSelect={selectCustomTarget}
              onFormatChange={changeFormat}
              onRetry={retryCompression}
            />
          ) : (
            <ProcessingView
              image={original}
              targetKb={targetKb}
              error={processingError}
              onRetry={retryCompression}
            />
          )
        ) : (
          <CameraView
            stream={stream}
            facingMode={facingMode}
            aspectRatio={aspectRatio}
            cameraLoading={cameraLoading}
            cameraError={cameraError}
            onCapture={acceptImage}
            onOpenCamera={() => void startCamera(facingMode)}
            onChooseFile={acceptImage}
            onCancel={() => {
              stopCamera();
              setCameraError("");
            }}
            onSwitchCamera={() => {
              void startCamera(facingMode === "environment" ? "user" : "environment");
            }}
            onAspectRatioChange={setAspectRatio}
            onPassportPreset={applyPassportPreset}
          >
            <CompressionSettings
              targetKb={targetKb}
              customTarget={customTarget}
              customSelected={customSelected}
              format={format}
              onTargetChange={changeTarget}
              onCustomTargetChange={setCustomTarget}
              onCustomSelect={selectCustomTarget}
              onFormatChange={changeFormat}
            />
          </CameraView>
        )}
      </div>
    </main>
  );
}
