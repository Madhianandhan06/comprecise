"use client";

import type { ImageFormat } from "@/lib/compressImage";

const PRESETS = [20, 50, 100, 200] as const;

interface CompressionSettingsProps {
  targetKb: number;
  customTarget: string;
  customSelected: boolean;
  format: ImageFormat;
  showFormat?: boolean;
  onTargetChange: (target: number, isCustom: boolean) => void;
  onCustomTargetChange: (value: string) => void;
  onCustomSelect: () => void;
  onFormatChange: (format: ImageFormat) => void;
}

export function CompressionSettings({
  targetKb,
  customTarget,
  customSelected,
  format,
  showFormat = false,
  onTargetChange,
  onCustomTargetChange,
  onCustomSelect,
  onFormatChange,
}: CompressionSettingsProps) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-5 gap-1 rounded-full bg-[#1a1622] p-1">
        {PRESETS.map((preset) => (
          <button
            type="button"
            key={preset}
            onClick={() => onTargetChange(preset, false)}
            aria-pressed={!customSelected && targetKb === preset}
            className={`min-h-8 whitespace-nowrap rounded-full px-1 text-xs font-bold transition ${
              !customSelected && targetKb === preset
                ? "bg-white text-[#17131e]"
                : "text-white hover:bg-white/10"
            }`}
          >
            {preset} KB
          </button>
        ))}
        <button
          type="button"
          onClick={onCustomSelect}
          aria-pressed={customSelected}
          className={`min-h-8 whitespace-nowrap rounded-full px-1 text-xs font-bold transition ${
            customSelected
              ? "bg-white text-[#17131e]"
              : "text-white hover:bg-white/10"
          }`}
        >
          Custom
        </button>
      </div>

      {customSelected && (
        <label className="flex h-9 items-center gap-2 rounded-lg border border-[#393241] bg-[#17131e] px-3 text-xs text-[#b6acbf] transition-colors focus-within:border-[#ff875f]/70">
          <span>Custom size</span>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={customTarget}
            onChange={(event) => onCustomTargetChange(event.target.value.replace(/\D/g, ""))}
            onBlur={() => {
              const value = Number(customTarget);
              if (Number.isSafeInteger(value) && value > 0) {
                onTargetChange(value, true);
              } else {
                onCustomTargetChange(String(targetKb));
              }
            }}
            aria-label="Custom target size in kilobytes"
            className="min-w-0 flex-1 bg-transparent text-right text-sm font-semibold text-white outline-none focus-visible:ring-0"
          />
          <span>KB</span>
        </label>
      )}

      {showFormat && (
        <div className="grid grid-cols-2 gap-1 rounded-full bg-[#1a1622] p-1">
          {(["image/jpeg", "image/webp"] as const).map((option) => (
            <button
              type="button"
              key={option}
              onClick={() => onFormatChange(option)}
              aria-pressed={format === option}
              className={`min-h-9 rounded-full text-xs font-bold transition ${
                format === option
                  ? "bg-white text-[#17131e]"
                  : "text-white hover:bg-white/10"
              }`}
            >
              {option === "image/jpeg" ? "JPEG" : "WebP"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
