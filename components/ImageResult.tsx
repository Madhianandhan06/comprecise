"use client";

import { useEffect, useState } from "react";
import type { ImageFormat } from "@/lib/compressImage";

interface ImageResultProps {
  original: Blob;
  compressed: Blob;
  width: number;
  height: number;
  format: ImageFormat;
  onRetake: () => void;
  busy?: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function ImageResult({
  original,
  compressed,
  width,
  height,
  format,
  onRetake,
  busy = false,
}: ImageResultProps) {
  const [urls, setUrls] = useState({ preview: "", download: "" });
  const [shareMessage, setShareMessage] = useState("");

  useEffect(() => {
    const preview = URL.createObjectURL(compressed);
    const download = URL.createObjectURL(compressed);
    // Object URLs are tied to this result and revoked together in the cleanup.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrls({ preview, download });

    return () => {
      URL.revokeObjectURL(preview);
      URL.revokeObjectURL(download);
    };
  }, [compressed]);

  const savedPercent =
    original.size === 0
      ? 0
      : Math.max(0, Math.round((1 - compressed.size / original.size) * 100));
  const extension = format === "image/jpeg" ? "jpg" : "webp";

  async function shareImage() {
    setShareMessage("");
    const file = new File([compressed], `snapsrink.${extension}`, { type: format });

    if (!navigator.share || !navigator.canShare?.({ files: [file] })) {
      setShareMessage("Sharing isn’t available in this browser. You can download the image instead.");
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
    <section className="overflow-hidden rounded-[1.75rem] border border-[#e5e9e3] bg-white">
      {urls.preview ? (
        // The blob is already compressed locally; sending it through Image Optimization is unnecessary.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={urls.preview}
          alt="Compressed photo preview"
          className="max-h-[58vh] min-h-64 w-full bg-[#edf0ec] object-contain"
        />
      ) : (
        <div className="grid min-h-64 place-items-center text-sm text-[#738079]">Preparing preview…</div>
      )}
      <div className="p-5 sm:p-6">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm font-bold">Your image is ready</p>
            <p className="mt-1 text-xs text-[#738079]">{width} × {height} px · {extension.toUpperCase()}</p>
          </div>
          <span className="rounded-full bg-[#edf8f1] px-3 py-1.5 text-sm font-bold text-[#1e593a]">
            {savedPercent}% smaller
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#f7f8f5] p-4">
            <p className="text-xs text-[#738079]">Original size</p>
            <p className="mt-1 text-lg font-bold">{formatBytes(original.size)}</p>
          </div>
          <div className="rounded-2xl bg-[#f7f8f5] p-4">
            <p className="text-xs text-[#738079]">Compressed size</p>
            <p className="mt-1 text-lg font-bold">{formatBytes(compressed.size)}</p>
          </div>
        </div>
        {compressed.size > original.size && (
          <p className="mt-3 text-xs leading-relaxed text-[#738079]">
            This format made the image larger. You can still download it or switch formats below.
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <a
            href={urls.download || undefined}
            download={`snapsrink.${extension}`}
            aria-disabled={!urls.download || busy}
            className={`flex min-h-14 items-center justify-center rounded-2xl bg-[#193b2c] px-4 text-sm font-bold text-white transition hover:bg-[#244e3a] ${
              !urls.download || busy ? "pointer-events-none opacity-50" : ""
            }`}
          >
            Download
          </a>
          <button
            type="button"
            onClick={shareImage}
            disabled={busy}
            className="min-h-14 rounded-2xl border border-[#dfe5df] px-4 text-sm font-bold text-[#24382e] transition hover:bg-[#f7f8f5] disabled:opacity-50"
          >
            Share
          </button>
        </div>
        {shareMessage && <p role="status" className="mt-3 text-sm text-[#59675f]">{shareMessage}</p>}
        <button
          type="button"
          onClick={onRetake}
          disabled={busy}
          className="mt-3 min-h-12 w-full rounded-2xl px-4 text-sm font-semibold text-[#59675f] transition hover:bg-[#f7f8f5] disabled:opacity-50"
        >
          Retake photo
        </button>
      </div>
    </section>
  );
}
