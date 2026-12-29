"use client";

import { useEffect, useState } from "react";

interface ProcessingViewProps {
  image: Blob;
  targetKb: number;
  error: string;
  onRetry: () => void;
}

export function ProcessingView({
  image,
  targetKb,
  error,
  onRetry,
}: ProcessingViewProps) {
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    const preview = URL.createObjectURL(image);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreviewUrl(preview);

    return () => URL.revokeObjectURL(preview);
  }, [image]);

  return (
    <section className="relative aspect-[3/5] w-full overflow-hidden rounded-2xl bg-[#20182a]">
      {previewUrl ? (
        // The original image is already available as a local blob.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt="Photo being compressed"
          className="absolute inset-0 h-full w-full object-cover brightness-[0.4]"
        />
      ) : (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-b from-[#2a2051] via-[#5f365c] to-[#171321]" />
      )}
      <div className="absolute inset-0 bg-[#130f1e]/35" />
      <div className="absolute left-5 right-5 top-1/2 -translate-y-1/2 rounded-3xl bg-[#17121e]/95 px-5 py-7 text-center shadow-2xl" aria-live="polite">
        {error ? (
          <>
            <p role="alert" className="text-sm leading-relaxed text-[#ffd0bd]">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 rounded-full bg-[#ff875f] px-5 py-2 text-sm font-bold text-[#27151b]"
            >
              Try again
            </button>
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className="mx-auto mb-5 block h-16 w-16 animate-spin rounded-full border-[5px] border-[#393143] border-t-[#ff875f]"
            />
            <p className="text-base font-bold text-white">Shrinking your photo</p>
            <p className="mt-2 text-xs text-[#b6acbf]">Target {targetKb} KB · stays on your phone</p>
          </>
        )}
      </div>
    </section>
  );
}
