"use client";

import { useState } from "react";
import {
  CAMERA_ASPECT_RATIOS,
  type CameraAspectRatio,
} from "@/lib/cameraPresets";

interface NumericRange {
  min: number;
  max: number;
  step?: number;
}

interface ExtendedCameraCapabilities extends MediaTrackCapabilities {
  zoom?: NumericRange;
  exposureCompensation?: NumericRange;
  focusDistance?: NumericRange;
  focusMode?: string[];
  torch?: boolean;
}

interface ExtendedCameraSettings extends MediaTrackSettings {
  exposureCompensation?: number;
  focusDistance?: number;
  focusMode?: string;
}

interface AdvancedCameraConstraintSet extends MediaTrackConstraintSet {
  zoom?: number;
  exposureCompensation?: number;
  focusDistance?: number;
  focusMode?: string;
  torch?: boolean;
}

interface CameraControls {
  capabilities: ExtendedCameraCapabilities | null;
  error: string;
}

interface AdvancedCameraControlsProps {
  stream: MediaStream;
  aspectRatio: CameraAspectRatio;
  onAspectRatioChange: (ratio: CameraAspectRatio) => void;
  onPassportPreset: () => void;
}

function discoverControls(track: MediaStreamTrack): CameraControls {
  if (typeof track.getCapabilities !== "function") {
    return { capabilities: null, error: "This browser does not expose advanced camera controls." };
  }

  try {
    return {
      capabilities: track.getCapabilities() as ExtendedCameraCapabilities,
      error: "",
    };
  } catch (error) {
    return {
      capabilities: null,
      error: error instanceof Error ? error.message : "Camera controls could not be loaded.",
    };
  }
}

function isNumericRange(range: NumericRange | undefined): range is NumericRange {
  return Boolean(
    range &&
      Number.isFinite(range.min) &&
      Number.isFinite(range.max) &&
      range.max > range.min,
  );
}

function initialValue(value: number | undefined, range: NumericRange): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return range.min;
  return Math.min(range.max, Math.max(range.min, value));
}

function sliderStep(range: NumericRange): number {
  return range.step && range.step > 0 ? range.step : (range.max - range.min) / 100;
}

function formatExposure(value: number): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)} EV`;
}

function isCameraAspectRatio(value: string): value is CameraAspectRatio {
  return CAMERA_ASPECT_RATIOS.some((preset) => preset.value === value);
}

export function AdvancedCameraControls({
  stream,
  aspectRatio,
  onAspectRatioChange,
  onPassportPreset,
}: AdvancedCameraControlsProps) {
  const track = stream.getVideoTracks()[0];
  const [controls] = useState<CameraControls>(() =>
    track
      ? discoverControls(track)
      : { capabilities: null, error: "No active camera track was found." },
  );
  const capabilities = controls.capabilities;
  const settings = track?.getSettings() as ExtendedCameraSettings | undefined;
  const zoomRange = isNumericRange(capabilities?.zoom) ? capabilities.zoom : null;
  const exposureRange = isNumericRange(capabilities?.exposureCompensation)
    ? capabilities.exposureCompensation
    : null;
  const focusRange = isNumericRange(capabilities?.focusDistance) ? capabilities.focusDistance : null;
  const focusModes = capabilities?.focusMode ?? [];
  const [isOpen, setIsOpen] = useState(false);
  const [zoom, setZoom] = useState(() => (zoomRange ? initialValue(settings?.zoom, zoomRange) : 0));
  const [exposure, setExposure] = useState(() =>
    exposureRange ? initialValue(settings?.exposureCompensation, exposureRange) : 0,
  );
  const [focusDistance, setFocusDistance] = useState(() =>
    focusRange ? initialValue(settings?.focusDistance, focusRange) : 0,
  );
  const [focusMode, setFocusMode] = useState(settings?.focusMode ?? focusModes[0] ?? "");
  const [torchEnabled, setTorchEnabled] = useState(settings?.torch ?? false);
  const [error, setError] = useState("");

  async function applyControl(
    constraint: AdvancedCameraConstraintSet,
    description: string,
    update: () => void,
  ) {
    if (!track) return;

    setError("");
    try {
      await track.applyConstraints({ advanced: [constraint] });
      update();
    } catch (error) {
      setError(
        error instanceof Error
          ? `Could not adjust ${description}: ${error.message}`
          : `Could not adjust ${description}.`,
      );
    }
  }

  const hasNumericControls = Boolean(zoomRange || exposureRange || focusRange);
  const hasTorch = capabilities?.torch === true;
  const hasFocusModes = focusModes.length > 0;
  const hasControls = hasNumericControls || hasTorch || hasFocusModes;

  return (
    <div className="mt-2 rounded-xl bg-[#1a1622] px-3">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="advanced-camera-controls"
        onClick={() => setIsOpen((open) => !open)}
        className="flex min-h-10 w-full items-center justify-between text-left text-xs font-semibold text-white"
      >
        <span>Advanced camera controls</span>
        <span aria-hidden="true" className="text-base text-[#b6acbf]">
          {isOpen ? "−" : "+"}
        </span>
      </button>

      {isOpen && (
        <div id="advanced-camera-controls" className="space-y-3 border-t border-white/10 py-3">
          {controls.error ? (
            <p role="alert" className="text-xs text-[#ffd0bd]">{controls.error}</p>
          ) : hasControls ? (
            <>
              <p className="text-[10px] text-[#b6acbf]">
                Only settings supported by this camera are shown.
              </p>
              {zoomRange && (
                <label className="block space-y-1 text-xs text-[#d1c9d8]">
                  <span className="flex justify-between">
                    <span>Zoom</span>
                    <output>{zoom.toFixed(1)}×</output>
                  </span>
                  <input
                    type="range"
                    aria-label="Camera zoom"
                    min={zoomRange.min}
                    max={zoomRange.max}
                    step={sliderStep(zoomRange)}
                    value={zoom}
                    onChange={(event) => {
                      const value = Number(event.currentTarget.value);
                      setZoom(value);
                      void applyControl({ zoom: value }, "zoom", () => setZoom(value));
                    }}
                    className="w-full accent-[#ff875f]"
                  />
                </label>
              )}

              {exposureRange && (
                <label className="block space-y-1 text-xs text-[#d1c9d8]">
                  <span className="flex justify-between">
                    <span>Exposure</span>
                    <output>{formatExposure(exposure)}</output>
                  </span>
                  <input
                    type="range"
                    aria-label="Exposure compensation"
                    min={exposureRange.min}
                    max={exposureRange.max}
                    step={sliderStep(exposureRange)}
                    value={exposure}
                    onChange={(event) => {
                      const value = Number(event.currentTarget.value);
                      setExposure(value);
                      void applyControl(
                        { exposureCompensation: value },
                        "exposure",
                        () => setExposure(value),
                      );
                    }}
                    className="w-full accent-[#ff875f]"
                  />
                </label>
              )}

              {focusRange && (
                <label className="block space-y-1 text-xs text-[#d1c9d8]">
                  <span className="flex justify-between">
                    <span>Focus distance</span>
                    <output>{focusDistance.toFixed(2)}</output>
                  </span>
                  <input
                    type="range"
                    aria-label="Focus distance"
                    min={focusRange.min}
                    max={focusRange.max}
                    step={sliderStep(focusRange)}
                    value={focusDistance}
                    onChange={(event) => {
                      const value = Number(event.currentTarget.value);
                      setFocusDistance(value);
                      void applyControl(
                        { focusDistance: value },
                        "focus",
                        () => setFocusDistance(value),
                      );
                    }}
                    className="w-full accent-[#ff875f]"
                  />
                </label>
              )}

              {hasFocusModes && (
                <label className="flex items-center justify-between gap-3 text-xs text-[#d1c9d8]">
                  <span>Focus mode</span>
                  <select
                    aria-label="Focus mode"
                    value={focusMode}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      setFocusMode(value);
                      void applyControl(
                        { focusMode: value },
                        "focus mode",
                        () => setFocusMode(value),
                      );
                    }}
                    className="max-w-[60%] rounded-lg border border-white/10 bg-[#0e0b14] px-2 py-1.5 text-xs text-white"
                  >
                    {focusModes.map((mode) => (
                      <option key={mode} value={mode}>{mode.replaceAll("-", " ")}</option>
                    ))}
                  </select>
                </label>
              )}

              {hasTorch && (
                <button
                  type="button"
                  aria-pressed={torchEnabled}
                  onClick={() => {
                    const value = !torchEnabled;
                    setTorchEnabled(value);
                    void applyControl({ torch: value }, "torch", () => setTorchEnabled(value));
                  }}
                  className="flex min-h-9 w-full items-center justify-between rounded-lg bg-[#0e0b14] px-3 text-xs font-semibold text-white"
                >
                  <span>Flashlight</span>
                  <span className={torchEnabled ? "text-[#ff875f]" : "text-[#b6acbf]"}>
                    {torchEnabled ? "On" : "Off"}
                  </span>
                </button>
              )}
            </>
          ) : (
            <p className="text-xs leading-relaxed text-[#b6acbf]">
              This camera does not expose zoom, exposure, focus, or flashlight controls.
            </p>
          )}

          <div className="space-y-2 border-t border-white/10 pt-3">
            <label className="flex items-center justify-between gap-3 text-xs text-[#d1c9d8]">
              <span>Aspect ratio</span>
              <select
                aria-label="Camera aspect ratio"
                value={aspectRatio}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (isCameraAspectRatio(value)) onAspectRatioChange(value);
                }}
                className="max-w-[65%] rounded-lg border border-white/10 bg-[#0e0b14] px-2 py-1.5 text-xs text-white"
              >
                {CAMERA_ASPECT_RATIOS.map((preset) => (
                  <option key={preset.value} value={preset.value}>{preset.label}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={onPassportPreset}
              className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg bg-[#0e0b14] px-3 text-left text-xs font-semibold text-white transition hover:bg-[#292333]"
            >
              <span>Passport Ready</span>
              <span className="text-right text-[10px] font-normal text-[#b6acbf]">
                35 × 45 mm · JPEG · 200 KB
              </span>
            </button>
            <p className="text-[10px] leading-relaxed text-[#b6acbf]">
              Crops to 7:9 and exports at 413 × 531 px (300 DPI). Check your destination’s requirements.
            </p>
          </div>

          {error && <p role="alert" className="text-xs leading-relaxed text-[#ffd0bd]">{error}</p>}
        </div>
      )}
    </div>
  );
}
