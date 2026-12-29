"use client";

import { useEffect, useState } from "react";
import { CompressionSettings } from "@/components/CompressionSettings";
import type { ImageFormat } from "@/lib/compressImage";

interface ImageResultProps {
  original: Blob;
  compressed: Blob;
  width: number;
  height: number;
  targetKb: number;
  customTarget: string;
  customSelected: boolean;
  format: ImageFormat;
  error: string;
  onTargetChange: (target: number, isCustom: boolean) => void;
  onCustomTargetChange: (value: string) => void;
  onCustomSelect: () => void;
  onFormatChange: (format: ImageFormat) => void;
  onRetry: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export function ImageResult({
  original,
  compressed,
  width,
  height,
  targetKb,
  customTarget,
  customSelected,
  format,
  error,
  onTargetChange,
  onCustomTargetChange,
  onCustomSelect,
  onFormatChange,
  onRetry,
}: ImageResultProps) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [shareMessage, setShareMessage] = useState("");

  useEffect(() => {
    const preview = URL.createObjectURL(compressed);
    // Object URLs are tied to this result and revoked when it changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviewUrl(preview);

    return () => URL.revokeObjectURL(preview);
  }, [compressed]);

  const savedPercent =
    original.size === 0
      ? 0
      : Math.round((1 - compressed.size / original.size) * 100);
  const outputFormat: ImageFormat = compressed.type === "image/webp" ? "image/webp" : "image/jpeg";
  const extension = outputFormat === "image/jpeg" ? "jpg" : "webp";

  async function shareImage() {
    setShareMessage("");
    const file = new File([compressed], `snapsrink.${extension}`, { type: outputFormat });

    if (!navigator.share || !navigator.canShare?.({ files: [file] })) {
      setShareMessage("Sharing isn’t available here. Download the image instead.");
      return;
    }

    try {
      await navigator.share({ files: [file], title: "Compressed image" });
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        setShareMessage("The image couldn’t be shared. Try downloading it instead.");
      }
    }
  }

  return (
    <section className="space-y-3">
      {previewUrl ? (
        // The image is already compressed locally; sending it through Image Optimization is unnecessary.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt="Compressed photo preview"
          className="aspect-[9/10] w-full rounded-2xl bg-[#392942] object-cover"
        />
      ) : (
        <div className="aspect-[9/10] w-full animate-pulse rounded-2xl bg-[#392942]" />
      )}

      <div className="rounded-2xl bg-[#1a1622] p-3.5">
        <p className="mb-2 text-xl font-extrabold text-[#ff875f]">
          {savedPercent >= 0 ? `${savedPercent}% smaller` : `${Math.abs(savedPercent)}% larger`}
        </p>
        <div className="flex justify-between text-[10px] text-[#b6acbf]">
          <span>Original</span>
          <span className="font-bold text-white">{formatBytes(original.size)}</span>
        </div>
        <div className="my-1 h-1 rounded-full bg-[#322a3c]">
          <div className="h-full w-full rounded-full bg-[#81778d]" />
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-[#b6acbf]">
          <span>Compressed</span>
          <span className="font-bold text-white">{formatBytes(compressed.size)}</span>
        </div>
        <div className="mt-1 h-1 rounded-full bg-[#322a3c]">
          <div
            className="h-full rounded-full bg-[#ff875f]"
            style={{
              width: `${Math.min(100, Math.max(5, (compressed.size / Math.max(original.size, 1)) * 100))}%`,
            }}
          />
        </div>
      </div>

      <CompressionSettings
        targetKb={targetKb}
        customTarget={customTarget}
        customSelected={customSelected}
        format={format}
        showFormat
        onTargetChange={onTargetChange}
        onCustomTargetChange={onCustomTargetChange}
        onCustomSelect={onCustomSelect}
        onFormatChange={onFormatChange}
      />

      {error && (
        <div role="alert" className="rounded-xl bg-[#33232d] p-3 text-xs text-[#ffd0bd]">
          <p>{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 rounded-full bg-[#ff875f] px-3 py-1.5 font-bold text-[#27151b]"
          >
            Retry compression
          </button>
        </div>
      )}

      <div className="grid grid-cols-[0.7fr_1.3fr] gap-2 pt-1">
        <button
          type="button"
          onClick={shareImage}
          className="min-h-10 rounded-full bg-[#1a1622] text-sm font-extrabold text-white transition hover:bg-[#292333]"
        >
          Share
        </button>
        <a
          href={previewUrl || undefined}
          download={`snapsrink.${extension}`}
          aria-disabled={!previewUrl}
          className={`flex min-h-10 items-center justify-center rounded-full bg-[#ff875f] text-sm font-extrabold text-[#27151b] transition hover:bg-[#ffa17f] ${
            !previewUrl ? "pointer-events-none opacity-50" : ""
          }`}
        >
          Download
        </a>
      </div>
      {shareMessage && <p role="status" className="text-center text-xs text-[#b6acbf]">{shareMessage}</p>}
      <p className="sr-only">Image dimensions: {width} by {height} pixels</p>
    </section>
  );
}
