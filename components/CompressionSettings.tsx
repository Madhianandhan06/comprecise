"use client";

import type { ImageFormat } from "@/lib/compressImage";

const PRESETS = [20, 50, 100, 200] as const;

interface CompressionSettingsProps {
  targetKb: number;
  customTarget: string;
  format: ImageFormat;
  onTargetChange: (target: number) => void;
  onCustomTargetChange: (value: string) => void;
  onFormatChange: (format: ImageFormat) => void;
  disabled?: boolean;
}

export function CompressionSettings({
  targetKb,
  customTarget,
  format,
  onTargetChange,
  onCustomTargetChange,
  onFormatChange,
  disabled = false,
}: CompressionSettingsProps) {
  return (
    <section className="rounded-[1.75rem] border border-[#e5e9e3] bg-white p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="text-lg font-bold tracking-tight">Compression settings</h2>
        <p className="mt-1 text-sm text-[#738079]">Choose a size goal and format.</p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {PRESETS.map((preset) => (
          <button
            type="button"
            key={preset}
            disabled={disabled}
            onClick={() => onTargetChange(preset)}
            aria-pressed={targetKb === preset}
            className={`min-h-12 rounded-xl border px-3 text-sm font-semibold transition disabled:opacity-50 ${
              targetKb === preset
                ? "border-[#193b2c] bg-[#193b2c] text-white"
                : "border-[#e5e9e3] bg-white text-[#33443c] hover:border-[#a9b9ae]"
            }`}
          >
            {preset} KB
          </button>
        ))}
        <label className="col-span-2 flex min-h-12 items-center gap-2 rounded-xl border border-[#e5e9e3] px-3 sm:col-span-1">
          <span className="text-xs font-semibold text-[#738079]">Custom</span>
          <input
            type="number"
            min="1"
            max="50000"
            value={customTarget}
            disabled={disabled}
            onChange={(event) => onCustomTargetChange(event.target.value)}
            onBlur={() => {
              const value = Number(customTarget);
              if (value > 0 && value !== targetKb) onTargetChange(value);
            }}
            aria-label="Custom target size in kilobytes"
            className="min-w-0 flex-1 bg-transparent text-right text-sm font-semibold outline-none disabled:opacity-50"
          />
          <span className="text-xs text-[#738079]">KB</span>
        </label>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        {(["image/jpeg", "image/webp"] as const).map((option) => (
          <button
            type="button"
            key={option}
            disabled={disabled}
            onClick={() => onFormatChange(option)}
            aria-pressed={format === option}
            className={`min-h-12 rounded-xl border px-4 text-sm font-semibold transition disabled:opacity-50 ${
              format === option
                ? "border-[#c8e8d5] bg-[#edf8f1] text-[#1e593a]"
                : "border-[#e5e9e3] text-[#59675f] hover:border-[#a9b9ae]"
            }`}
          >
            {option === "image/jpeg" ? "JPEG" : "WebP"}
          </button>
        ))}
      </div>
    </section>
  );
}
