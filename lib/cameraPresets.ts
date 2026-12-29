export interface CameraAspectRatioPreset {
  value: string;
  label: string;
  ratio: number | null;
  outputWidth?: number;
  outputHeight?: number;
}

export const CAMERA_ASPECT_RATIOS = [
  { value: "original", label: "Original", ratio: null },
  { value: "4:5", label: "4:5 portrait", ratio: 4 / 5 },
  { value: "1:1", label: "1:1", ratio: 1 },
  { value: "4:3", label: "4:3", ratio: 4 / 3 },
  { value: "3:2", label: "3:2", ratio: 3 / 2 },
  { value: "16:9", label: "16:9", ratio: 16 / 9 },
  {
    value: "passport-35x45",
    label: "Passport 35×45 mm",
    ratio: 7 / 9,
    outputWidth: 413,
    outputHeight: 531,
  },
] as const satisfies readonly CameraAspectRatioPreset[];

export type CameraAspectRatio = (typeof CAMERA_ASPECT_RATIOS)[number]["value"];

export const PASSPORT_ASPECT_RATIO: CameraAspectRatio = "passport-35x45";
export const PASSPORT_TARGET_KB = 200;

export function getCameraAspectRatio(value: CameraAspectRatio): CameraAspectRatioPreset {
  return CAMERA_ASPECT_RATIOS.find((preset) => preset.value === value) ?? CAMERA_ASPECT_RATIOS[0];
}
