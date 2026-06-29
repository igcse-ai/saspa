"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import {
  WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
  WallBedScene,
  WALL_BED_SCENE_LAYOUT,
  type WallBedSceneFitBounds,
  type WallBedRoomDimensions,
} from "../WallBedScene";
import {
  DEFAULT_VERTICAL_WALL_BED_SIZE,
  VERTICAL_WALL_BED_ASSETS,
  VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE,
  VERTICAL_WALL_BED_SIZE_OPTIONS,
  type VerticalWallBedDimensions,
  type VerticalWallBedSize,
} from "./constants";
import { useVerticalWallBedControls } from "./use-vertical-wall-bed";
import { VerticalWallBed } from "./VerticalWallBed";

const CABINET_BACK_WALL_GAP = 0.051;
const OPEN_CLOSE_BUTTON_CLASS =
  "relative z-10 rounded-full px-[clamp(0.5rem,1.5cqw,1rem)] text-center transition-colors duration-200 hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const ROOM_DIMENSION_INPUT_CLASS =
  "min-w-0 flex-1 bg-transparent text-center font-sans text-[0.78rem] font-semibold text-[#22352b] outline-none placeholder:text-[#98a491] sm:text-base";
const ROOM_DIMENSION_LABEL_CLASS =
  "mb-1 block px-0.5 font-sans text-[0.66rem] font-semibold leading-tight text-[#596d60] sm:mb-2 sm:px-1 sm:text-[0.8rem]";
const BED_CONTROL_FIELD_CLASS =
  "flex h-11 w-full items-center justify-between rounded-full border border-[#ccd9c8] bg-[#fdfcf8] px-3 font-sans text-[0.82rem] font-bold text-[#30483b] shadow-[0_10px_22px_rgba(48,72,59,0.1)] outline-none transition-colors hover:bg-[#f8faf5] focus:border-[#8ca084] focus:ring-2 focus:ring-[#dfe8dc]";
const BED_PARAMETER_LABEL_CLASS =
  "block text-center font-sans text-[0.66rem] font-bold leading-tight text-[#596d60] sm:text-xs";
const PILL_LABEL_MAX_FONT_SIZE_PX = 13.12;
const PILL_LABEL_MIN_FONT_SIZE_PX = 8.5;
const OFFSET_INPUT_MAX_FONT_SIZE_PX = 12.8;
const OFFSET_INPUT_MIN_FONT_SIZE_PX = 6.5;
const BED_ROOM_CLEARANCE = 0.12;
const OPEN_BED_CAMERA_FOREGROUND_CLEARANCE = 0.22;
const OPEN_BED_CAMERA_VERTICAL_CLEARANCE = 0.1;
const OFFSET_STEP_CM = 5;
const BED_INTERVAL_EPSILON = 0.0001;
const PARAMETER_PANEL_STACKED_LAYOUT_RATIO = 3 / 5;
const PARAMETER_PANEL_STACKED_WIDTH_PX = 520;

type BedOrientation = "vertical" | "horizontal";
type RoomDimensionId = keyof WallBedRoomDimensions;
type RoomDimensionInputValues = Record<RoomDimensionId, string>;
type RoomDimensionMinimums = Record<RoomDimensionId, number>;
type CabinetPlacement = "left" | "top" | "right";
type RoomDimensionValidation = {
  isValid: boolean;
  isEmpty: boolean;
  message: string;
  value: number;
};
type WallBedConfig = {
  id: number;
  name: string;
  orientation: BedOrientation;
  size: VerticalWallBedSize;
  offsetCm: number;
  textureUrl: string;
};
type BedInterval = {
  center: number;
  left: number;
  right: number;
  width: number;
};
type RoomGap = {
  center: number;
  left: number;
  right: number;
  width: number;
};
type NewBedPlacement = {
  offsetCm: number;
  size: VerticalWallBedSize;
};
type PillSelectOption<TValue extends string> = {
  disabled?: boolean;
  disabledReason?: string;
  label: string;
  value: TValue;
};
type BedTextureOption = {
  id: string;
  name: string;
  url: string;
};

const ROOM_DIMENSION_FIELDS = [
  { id: "width", label: "Width" },
  { id: "depth", label: "Depth" },
  { id: "height", label: "Height" },
] as const satisfies ReadonlyArray<{
  id: RoomDimensionId;
  label: string;
}>;
const BED_ORIENTATION_OPTIONS = [
  { id: "vertical", label: "Vertical" },
  { id: "horizontal", label: "Horizontal" },
] as const satisfies ReadonlyArray<{
  id: BedOrientation;
  label: string;
}>;
const CABINET_PLACEMENT_OPTIONS = [
  { id: "left", label: "Left side" },
  { id: "top", label: "Top" },
  { id: "right", label: "Right side" },
] as const satisfies ReadonlyArray<{
  id: CabinetPlacement;
  label: string;
}>;
const BED_TEXTURES_ENDPOINT = "/api/bed-textures";
const DEFAULT_BED_TEXTURE_OPTION = {
  id: "white wood.png",
  name: "white wood.png",
  url: VERTICAL_WALL_BED_ASSETS.whiteWoodTextureUrl,
} as const satisfies BedTextureOption;

type OpenCloseToggleProps = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

function OpenCloseToggle({ isOpen, open, close }: OpenCloseToggleProps) {
  return (
    <div
      className="relative grid h-[clamp(2.15rem,6.5cqw,3.25rem)] w-full grid-cols-2 overflow-hidden rounded-full border border-[#d3ddd0] bg-[#fdfcf8] font-sans text-[clamp(0.68rem,1.8cqw,0.95rem)] font-semibold text-[#30483b] shadow-[0_14px_32px_rgba(48,72,59,0.13)]"
      role="group"
      aria-label="Bed position"
    >
      <span
        className={`absolute inset-y-[8%] left-[2%] w-[48%] rounded-full bg-[#dfe8dc] transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        aria-hidden="true"
      />
      <button
        className={OPEN_CLOSE_BUTTON_CLASS}
        type="button"
        aria-pressed={isOpen}
        onClick={open}
      >
        Open bed
      </button>
      <button
        className={OPEN_CLOSE_BUTTON_CLASS}
        type="button"
        aria-pressed={!isOpen}
        onClick={close}
      >
        Close bed
      </button>
    </div>
  );
}

type MeasurementVisibilityToggleProps = {
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
};

function MeasurementVisibilityToggle({
  isChecked,
  onChange,
}: MeasurementVisibilityToggleProps) {
  return (
    <label className="flex w-full max-w-[32rem] items-center gap-2 px-1 font-sans text-sm font-semibold text-[#30483b] lg:max-w-[36rem]">
      <input
        checked={isChecked}
        className="h-4 w-4 accent-[#8ca084]"
        type="checkbox"
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <span>Show bed dimensions</span>
    </label>
  );
}

function formatRoomDimensionInputValue(value: number) {
  const centimeters = value * 100;

  return Number.isInteger(centimeters)
    ? String(centimeters)
    : String(Number(centimeters.toFixed(1)));
}

function formatMinimumRoomDimension(value: number) {
  return `${formatRoomDimensionInputValue(value)} cm`;
}

function roundRoomDimensionMinimum(value: number) {
  return Math.ceil(value * 100) / 100;
}

function roundOffsetCentimeters(value: number) {
  return Number(value.toFixed(1));
}

function formatOffsetCentimeters(value: number) {
  return Number.isInteger(value)
    ? String(value)
    : String(Number(value.toFixed(1)));
}

function formatTextureDisplayName(filename: string) {
  return filename.replace(/\.[^/.]+$/, "");
}

function isBedTextureOption(value: unknown): value is BedTextureOption {
  if (!value || typeof value !== "object") {
    return false;
  }

  const texture = value as Record<string, unknown>;

  return (
    typeof texture.id === "string" &&
    typeof texture.name === "string" &&
    typeof texture.url === "string"
  );
}

function parseBedTextureOptions(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return [];
  }

  const textures = (payload as { textures?: unknown }).textures;

  return Array.isArray(textures) ? textures.filter(isBedTextureOption) : [];
}

function createDefaultBed(
  id: number,
  offsetCm = 0,
  size: VerticalWallBedSize = DEFAULT_VERTICAL_WALL_BED_SIZE,
): WallBedConfig {
  return {
    id,
    name: `Bed ${id}`,
    orientation: "vertical",
    size,
    offsetCm: roundOffsetCentimeters(offsetCm),
    textureUrl: DEFAULT_BED_TEXTURE_OPTION.url,
  };
}

function renameBeds(beds: WallBedConfig[]) {
  return beds.map((bed, index) => ({
    ...bed,
    name: `Bed ${index + 1}`,
  }));
}

function removeRecordEntry<TValue>(
  record: Record<number, TValue>,
  key: number,
) {
  const nextRecord = { ...record };

  delete nextRecord[key];

  return nextRecord;
}

function getWallBedZ(dimensions: VerticalWallBedDimensions) {
  return (
    WALL_BED_SCENE_LAYOUT.wallSurfaceZ +
    dimensions.cabinet.depth / 2 +
    CABINET_BACK_WALL_GAP
  );
}

function getOpenBedForegroundZ(
  dimensions: VerticalWallBedDimensions,
  wallBedZ: number,
) {
  const { bed, hinge } = dimensions;
  const bedPivotZ = wallBedZ + hinge.z;

  return (
    bedPivotZ +
    bed.length -
    bed.pivotOffsetY +
    OPEN_BED_CAMERA_FOREGROUND_CLEARANCE
  );
}

function getBedDimensions(bed: WallBedConfig) {
  return VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE[bed.size];
}

function getBedWidthForSize(size: VerticalWallBedSize) {
  return VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE[size].cabinet.width;
}

function getOccupiedBedWidth(bed: WallBedConfig) {
  return getBedDimensions(bed).cabinet.width;
}

function getVisualBedWidth(dimensions: VerticalWallBedDimensions) {
  return Math.max(
    dimensions.cabinet.width,
    dimensions.bed.width + dimensions.leg.width * 2,
  );
}

function getBedInterval(bed: WallBedConfig): BedInterval {
  const width = getOccupiedBedWidth(bed);
  const center = bed.offsetCm / 100;

  return {
    center,
    left: center - width / 2,
    right: center + width / 2,
    width,
  };
}

function getBedPositionCentimeters(bed: WallBedConfig, roomWidth: number) {
  const interval = getBedInterval(bed);
  const roomLeft = -roomWidth / 2;

  return roundOffsetCentimeters((interval.left - roomLeft) * 100);
}

function getSortedBedIntervals(beds: WallBedConfig[]) {
  return beds
    .map((bed) => ({
      bed,
      interval: getBedInterval(bed),
    }))
    .sort((first, second) => {
      const offsetDifference = first.interval.left - second.interval.left;

      return offsetDifference === 0
        ? first.bed.id - second.bed.id
        : offsetDifference;
    });
}

function getPackedRoomWidthForBeds(beds: WallBedConfig[]) {
  return beds.reduce(
    (totalWidth, bed) => totalWidth + getOccupiedBedWidth(bed),
    0,
  );
}

function getMinimumRoomWidthForBeds(beds: WallBedConfig[]) {
  return roundRoomDimensionMinimum(getPackedRoomWidthForBeds(beds));
}

function normalizeBedOffsetsForRoom(
  beds: WallBedConfig[],
  roomWidth: number,
) {
  const sortedBeds = [...beds].sort((first, second) => {
    const offsetDifference = first.offsetCm - second.offsetCm;

    return offsetDifference === 0 ? first.id - second.id : offsetDifference;
  });
  const adjustedCenters = new Map<number, number>();
  const roomLeft = -roomWidth / 2;
  const roomRight = roomWidth / 2;
  let nextLeft = roomLeft;

  sortedBeds.forEach((bed) => {
    const width = getOccupiedBedWidth(bed);
    const center = Math.max(bed.offsetCm / 100, nextLeft + width / 2);

    adjustedCenters.set(bed.id, center);
    nextLeft = center + width / 2;
  });

  let nextRight = roomRight;

  sortedBeds
    .slice()
    .reverse()
    .forEach((bed) => {
      const width = getOccupiedBedWidth(bed);
      const currentCenter = adjustedCenters.get(bed.id) ?? bed.offsetCm / 100;
      const center = Math.min(currentCenter, nextRight - width / 2);

      adjustedCenters.set(bed.id, center);
      nextRight = center - width / 2;
    });

  return beds.map((bed) => {
    const center = adjustedCenters.get(bed.id);

    return center === undefined
      ? bed
      : {
          ...bed,
          offsetCm: roundOffsetCentimeters(center * 100),
        };
  });
}

function getAvailableBedSlot(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomWidth: number,
): RoomGap {
  const sortedBeds = getSortedBedIntervals(beds);
  const targetIndex = sortedBeds.findIndex(({ bed }) => bed.id === targetBed.id);
  const roomLeft = -roomWidth / 2;
  const roomRight = roomWidth / 2;
  const left =
    targetIndex > 0 ? sortedBeds[targetIndex - 1].interval.right : roomLeft;
  const right =
    targetIndex >= 0 && targetIndex < sortedBeds.length - 1
      ? sortedBeds[targetIndex + 1].interval.left
      : roomRight;

  return {
    center: (left + right) / 2,
    left,
    right,
    width: right - left,
  };
}

function getBedPositionBoundsCentimeters(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomWidth: number,
) {
  const slot = getAvailableBedSlot(beds, targetBed, roomWidth);
  const targetWidth = getOccupiedBedWidth(targetBed);
  const roomLeft = -roomWidth / 2;

  return {
    max: roundOffsetCentimeters((slot.right - targetWidth - roomLeft) * 100),
    min: roundOffsetCentimeters((slot.left - roomLeft) * 100),
  };
}

function canBedFitSize(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  size: VerticalWallBedSize,
  roomWidth: number,
) {
  return (
    getBedWidthForSize(size) <=
    getAvailableBedSlot(beds, targetBed, roomWidth).width + BED_INTERVAL_EPSILON
  );
}

function getBedOffsetFromPositionCentimeters(
  bed: WallBedConfig,
  positionCm: number,
  roomWidth: number,
) {
  const roomLeft = -roomWidth / 2;
  const bedLeft = roomLeft + positionCm / 100;
  const bedCenter = bedLeft + getOccupiedBedWidth(bed) / 2;

  return roundOffsetCentimeters(bedCenter * 100);
}

function getBedSizeAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomWidth: number,
) {
  return Object.fromEntries(
    VERTICAL_WALL_BED_SIZE_OPTIONS.map((option) => [
      option.id,
      option.id === targetBed.size ||
        canBedFitSize(beds, targetBed, option.id, roomWidth),
    ]),
  ) as Record<VerticalWallBedSize, boolean>;
}

function getRoomDimensionMinimums(
  beds: WallBedConfig[],
): RoomDimensionMinimums {
  const fallbackDimensions = VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE.single;
  const dimensions =
    beds.length > 0 ? beds.map(getBedDimensions) : [fallbackDimensions];
  const widthMinimum =
    beds.length > 0
      ? getMinimumRoomWidthForBeds(beds)
      : fallbackDimensions.cabinet.width;
  const heightMinimum = Math.max(
    ...dimensions.map(({ cabinet }) => cabinet.height + BED_ROOM_CLEARANCE),
  );
  const depthMinimum = Math.max(
    ...dimensions.map((bedDimensions) => {
      const wallBedZ = getWallBedZ(bedDimensions);

      return (
        getOpenBedForegroundZ(bedDimensions, wallBedZ) -
        WALL_BED_SCENE_LAYOUT.wallSurfaceZ
      );
    }),
  );

  return {
    width: widthMinimum,
    height: roundRoomDimensionMinimum(heightMinimum),
    depth: roundRoomDimensionMinimum(depthMinimum),
  };
}

function evaluateArithmeticExpression(input: string) {
  const expression = input.trim().replace(/,/g, ".").replace(/[xX]/g, "*");
  let index = 0;

  const skipWhitespace = () => {
    while (/\s/.test(expression[index] ?? "")) {
      index += 1;
    }
  };

  const parseNumber = () => {
    skipWhitespace();

    const startIndex = index;
    let hasDigit = false;

    while (/\d/.test(expression[index] ?? "")) {
      hasDigit = true;
      index += 1;
    }

    if (expression[index] === ".") {
      index += 1;

      while (/\d/.test(expression[index] ?? "")) {
        hasDigit = true;
        index += 1;
      }
    }

    if (!hasDigit) {
      return null;
    }

    const value = Number(expression.slice(startIndex, index));

    return Number.isFinite(value) ? value : null;
  };

  const parseExpression = (): number | null => {
    let value = parseTerm();

    if (value === null) {
      return null;
    }

    while (true) {
      skipWhitespace();

      const operator = expression[index];

      if (operator !== "+" && operator !== "-") {
        return value;
      }

      index += 1;

      const nextValue = parseTerm();

      if (nextValue === null) {
        return null;
      }

      value = operator === "+" ? value + nextValue : value - nextValue;
    }
  };

  const parseFactor = (): number | null => {
    skipWhitespace();

    const operator = expression[index];

    if (operator === "+" || operator === "-") {
      index += 1;

      const value = parseFactor();

      return value === null ? null : operator === "-" ? -value : value;
    }

    if (operator === "(") {
      index += 1;

      const value = parseExpression();

      skipWhitespace();

      if (value === null || expression[index] !== ")") {
        return null;
      }

      index += 1;

      return value;
    }

    return parseNumber();
  };

  function parseTerm(): number | null {
    let value = parseFactor();

    if (value === null) {
      return null;
    }

    while (true) {
      skipWhitespace();

      const operator = expression[index];

      if (operator !== "*" && operator !== "/") {
        return value;
      }

      index += 1;

      const nextValue = parseFactor();

      if (nextValue === null || (operator === "/" && nextValue === 0)) {
        return null;
      }

      value = operator === "*" ? value * nextValue : value / nextValue;
    }
  }

  if (!expression) {
    return null;
  }

  const value = parseExpression();

  skipWhitespace();

  return value !== null && index === expression.length && Number.isFinite(value)
    ? value
    : null;
}

function parseRoomDimensionInput(
  input: string,
  minimumValue: number,
): RoomDimensionValidation {
  const normalizedInput = input.trim();
  const invalidValue = {
    isValid: false,
    isEmpty: false,
    message: "Enter a number.",
    value: 0,
  };

  if (!normalizedInput) {
    return {
      isValid: false,
      isEmpty: true,
      message: "",
      value: 0,
    };
  }

  const centimeters = evaluateArithmeticExpression(normalizedInput);

  if (centimeters === null) {
    return invalidValue;
  }

  const value = centimeters / 100;

  if (!Number.isFinite(value) || value <= 0) {
    return invalidValue;
  }

  if (value < minimumValue) {
    return {
      isValid: false,
      isEmpty: false,
      message: `Needs at least ${formatMinimumRoomDimension(minimumValue)}.`,
      value: 0,
    };
  }

  return {
    isValid: true,
    isEmpty: false,
    message: "",
    value,
  };
}

function parseOffsetInput(input: string) {
  const normalizedInput = input.trim();

  if (!normalizedInput) {
    return 0;
  }

  const value = evaluateArithmeticExpression(normalizedInput);

  return value;
}

function findNextBedPlacementForSize(
  beds: WallBedConfig[],
  roomWidth: number,
  size: VerticalWallBedSize,
): number | null {
  const newBedWidth = getBedWidthForSize(size);
  const roomLeft = -roomWidth / 2;
  const roomRight = roomWidth / 2;
  const gaps: RoomGap[] = [];
  let previousRight = roomLeft;

  getSortedBedIntervals(beds).forEach(({ interval }) => {
    const gapLeft = previousRight;
    const gapRight = interval.left;
    const width = gapRight - gapLeft;

    if (width >= newBedWidth - BED_INTERVAL_EPSILON) {
      gaps.push({
        center: (gapLeft + gapRight) / 2,
        left: gapLeft,
        right: gapRight,
        width,
      });
    }

    previousRight = Math.max(previousRight, interval.right);
  });

  const width = roomRight - previousRight;

  if (width >= newBedWidth - BED_INTERVAL_EPSILON) {
    gaps.push({
      center: (previousRight + roomRight) / 2,
      left: previousRight,
      right: roomRight,
      width,
    });
  }

  const bestGap = gaps.sort((first, second) => {
    const widthDifference = second.width - first.width;

    return Math.abs(widthDifference) <= BED_INTERVAL_EPSILON
      ? second.center - first.center
      : widthDifference;
  })[0];

  return bestGap ? roundOffsetCentimeters(bestGap.center * 100) : null;
}

function findNextBedPlacement(
  beds: WallBedConfig[],
  roomWidth: number,
): NewBedPlacement | null {
  const preferredOffsetCm = findNextBedPlacementForSize(
    beds,
    roomWidth,
    DEFAULT_VERTICAL_WALL_BED_SIZE,
  );

  if (preferredOffsetCm !== null) {
    return {
      offsetCm: preferredOffsetCm,
      size: DEFAULT_VERTICAL_WALL_BED_SIZE,
    };
  }

  const singleOffsetCm = findNextBedPlacementForSize(beds, roomWidth, "single");

  return singleOffsetCm === null
    ? null
    : {
        offsetCm: singleOffsetCm,
        size: "single",
      };
}

type TopCornerCameraButtonProps = {
  isActive: boolean;
  onToggle: () => void;
};

function TopCornerCameraButton({
  isActive,
  onToggle,
}: TopCornerCameraButtonProps) {
  return (
    <button
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border shadow-[0_14px_32px_rgba(48,72,59,0.12)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-14 sm:w-14 ${
        isActive
          ? "border-[#8ca084] bg-[#dfe8dc] text-[#22352b]"
          : "border-[#d3ddd0] bg-[#fdfcf8] text-[#405a49] hover:bg-[#eef3eb]"
      }`}
      type="button"
      aria-label={isActive ? "Reset room camera view" : "View room from top corner"}
      aria-pressed={isActive}
      title={isActive ? "Reset room camera view" : "View room from top corner"}
      onClick={onToggle}
    >
      <svg
        className="h-6 w-6 sm:h-7 sm:w-7"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M8 4H4v4" />
        <path d="M16 4h4v4" />
        <path d="M20 16v4h-4" />
        <path d="M8 20H4v-4" />
        <path d="M8 16 16 8" />
        <path d="M16 8h-4" />
        <path d="M16 8v4" />
        <path d="M8 16h4" />
        <path d="M8 16v-4" />
      </svg>
    </button>
  );
}

type RoomDimensionControlsProps = {
  inputValues: RoomDimensionInputValues;
  isTopCornerViewActive: boolean;
  onInputCommit: (dimension: RoomDimensionId) => void;
  onInputChange: (dimension: RoomDimensionId, value: string) => void;
  onToggleTopCornerView: () => void;
  useStackedLayout: boolean;
  validation: Record<RoomDimensionId, RoomDimensionValidation>;
};

function RoomDimensionControls({
  inputValues,
  isTopCornerViewActive,
  onInputCommit,
  onInputChange,
  onToggleTopCornerView,
  useStackedLayout,
  validation,
}: RoomDimensionControlsProps) {
  return (
    <div
      className={`flex w-full max-w-[32rem] lg:max-w-[36rem] ${
        useStackedLayout
          ? "flex-col items-stretch gap-2.5"
          : "items-start gap-1 sm:gap-2"
      }`}
      role="group"
      aria-label="Room measurements"
    >
      <div
        className={`grid min-w-0 flex-1 ${
          useStackedLayout
            ? "grid-cols-1 gap-2.5"
            : "grid-cols-3 gap-1 sm:gap-2"
        }`}
      >
        {ROOM_DIMENSION_FIELDS.map((field) => {
          const fieldValidation = validation[field.id];
          const isInvalid =
            !fieldValidation.isValid && !fieldValidation.isEmpty;
          const messageId = `room-${field.id}-message`;

          return (
            <label key={field.id} className="min-w-0">
              <span className={ROOM_DIMENSION_LABEL_CLASS}>
                {field.label}
              </span>
              <span
                className={`flex h-12 items-center gap-1 rounded-full border bg-[#fdfcf8] px-1.5 shadow-[0_14px_32px_rgba(48,72,59,0.12)] transition-colors sm:h-14 sm:gap-1.5 sm:px-3 ${
                  isInvalid
                    ? "border-[#b86a5d] ring-2 ring-[#e9c7c0]"
                    : "border-[#d3ddd0] focus-within:border-[#9aac91] focus-within:ring-2 focus-within:ring-[#dfe8dc]"
                }`}
              >
                <input
                  className={ROOM_DIMENSION_INPUT_CLASS}
                  inputMode="text"
                  value={inputValues[field.id]}
                  aria-invalid={isInvalid}
                  aria-describedby={messageId}
                  onBlur={() => onInputCommit(field.id)}
                  onChange={(event) =>
                    onInputChange(field.id, event.currentTarget.value)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      onInputCommit(field.id);
                    }
                  }}
                />
                <span className="shrink-0 rounded-full bg-[#eaf0e6] px-1.5 py-0.5 font-sans text-[0.58rem] font-semibold text-[#405a49] sm:px-2.5 sm:py-1 sm:text-[0.7rem]">
                  cm
                </span>
              </span>
              <span
                id={messageId}
                className="block min-h-[1rem] px-1 pt-1 font-sans text-[0.68rem] font-medium leading-tight text-[#9a463a]"
                aria-live="polite"
              >
                {isInvalid ? fieldValidation.message : ""}
              </span>
            </label>
          );
        })}
      </div>

      <div
        className={
          useStackedLayout ? "flex justify-end" : "pt-4 sm:pt-6"
        }
      >
        <TopCornerCameraButton
          isActive={isTopCornerViewActive}
          onToggle={onToggleTopCornerView}
        />
      </div>
    </div>
  );
}

type ArrowIconProps = {
  direction: "left" | "right";
};

function ArrowIcon({ direction }: ArrowIconProps) {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === "left" ? (
        <>
          <path d="M15 18l-6-6 6-6" />
          <path d="M9 12h11" />
        </>
      ) : (
        <>
          <path d="M9 18l6-6-6-6" />
          <path d="M4 12h11" />
        </>
      )}
    </svg>
  );
}

type ChevronIconProps = {
  className?: string;
  isOpen?: boolean;
};

function ChevronIcon({ className = "", isOpen = false }: ChevronIconProps) {
  return (
    <svg
      className={`h-4 w-4 transition-transform duration-200 ease-out ${
        isOpen ? "rotate-180" : "rotate-0"
      } ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

type PillSelectProps<TValue extends string> = {
  ariaLabel: string;
  onChange: (value: TValue) => void;
  options: Array<PillSelectOption<TValue>>;
  value: TValue;
};

type AdaptivePillLabelProps = {
  text: string;
};

function AdaptivePillLabel({ text }: AdaptivePillLabelProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [fontSize, setFontSize] = useState(PILL_LABEL_MAX_FONT_SIZE_PX);

  const updateFontSize = useCallback(() => {
    const container = containerRef.current;
    const textElement = textRef.current;

    if (!container || !textElement) {
      return;
    }

    const availableWidth = container.clientWidth;

    if (availableWidth <= 0) {
      return;
    }

    const computedStyle = window.getComputedStyle(textElement);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    let textWidthAtMaxFontSize = textElement.scrollWidth;

    if (context) {
      context.font = `${computedStyle.fontStyle} ${computedStyle.fontWeight} ${PILL_LABEL_MAX_FONT_SIZE_PX}px ${computedStyle.fontFamily}`;
      textWidthAtMaxFontSize = context.measureText(text).width + 1;
    }

    const nextFontSize =
      textWidthAtMaxFontSize <= availableWidth
        ? PILL_LABEL_MAX_FONT_SIZE_PX
        : Math.max(
            PILL_LABEL_MIN_FONT_SIZE_PX,
            Math.min(
              PILL_LABEL_MAX_FONT_SIZE_PX,
              (availableWidth / textWidthAtMaxFontSize) *
                PILL_LABEL_MAX_FONT_SIZE_PX,
            ),
          );

    setFontSize((currentFontSize) =>
      Math.abs(currentFontSize - nextFontSize) < 0.2
        ? currentFontSize
        : nextFontSize,
    );
  }, [text]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    let animationFrameId: number | null = null;

    const scheduleFontSizeUpdate = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      animationFrameId = requestAnimationFrame(() => {
        animationFrameId = null;
        updateFontSize();
      });
    };
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(scheduleFontSizeUpdate);

    scheduleFontSizeUpdate();

    if (container) {
      resizeObserver?.observe(container);
    }

    window.addEventListener("resize", scheduleFontSizeUpdate);
    window.visualViewport?.addEventListener("resize", scheduleFontSizeUpdate);

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      resizeObserver?.disconnect();
      window.removeEventListener("resize", scheduleFontSizeUpdate);
      window.visualViewport?.removeEventListener(
        "resize",
        scheduleFontSizeUpdate,
      );
    };
  }, [updateFontSize]);

  return (
    <span ref={containerRef} className="min-w-0 flex-1 overflow-hidden">
      <span
        ref={textRef}
        className="block truncate whitespace-nowrap text-center leading-none"
        style={{ fontSize: `${fontSize}px` }}
      >
        {text}
      </span>
    </span>
  );
}

function PillSelect<TValue extends string>({
  ariaLabel,
  onChange,
  options,
  value,
}: PillSelectProps<TValue>) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find((option) => option.value === value);
  const selectedLabel = selectedOption?.label ?? value;

  return (
    <div
      className={`relative min-w-0 ${isOpen ? "z-50" : "z-0"}`}
      onBlur={(event) => {
        const nextFocus = event.relatedTarget;

        if (!(nextFocus instanceof Node) || !event.currentTarget.contains(nextFocus)) {
          setIsOpen(false);
        }
      }}
    >
      <button
        className={BED_CONTROL_FIELD_CLASS}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        title={selectedLabel}
        onClick={() => setIsOpen((currentIsOpen) => !currentIsOpen)}
      >
        <AdaptivePillLabel text={selectedLabel} />
        <span className="shrink-0 text-[#6d7d6f]">
          <ChevronIcon isOpen={isOpen} />
        </span>
      </button>

      {isOpen ? (
        <div
          className="absolute left-0 right-0 top-[calc(100%+0.35rem)] z-50 flex flex-col gap-1 overflow-hidden rounded-[1.25rem] border border-[#ccd9c8] bg-[#fdfcf8] p-1.5 shadow-[0_18px_44px_rgba(48,72,59,0.18)]"
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((option) => {
            const isSelected = option.value === value;

            return (
              <button
                key={option.value}
                className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-full px-3 text-left font-sans text-[0.8rem] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                  option.disabled
                    ? "cursor-not-allowed text-[#a5aca0]"
                    : isSelected
                      ? "bg-[#dfe8dc] text-[#22352b]"
                      : "text-[#30483b] hover:bg-[#eef3eb]"
                }`}
                type="button"
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled}
                disabled={option.disabled}
                title={option.disabledReason}
                onClick={() => {
                  if (option.disabled) {
                    return;
                  }

                  onChange(option.value);
                  setIsOpen(false);
                }}
              >
                <span>{option.label}</span>
                {option.disabledReason ? (
                  <span className="shrink-0 text-[0.66rem] font-bold text-[#b86a5d]">
                    {option.disabledReason}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

type AdaptiveOffsetInputProps = {
  ariaLabel: string;
  id: string;
  isInvalid: boolean;
  onBlur: () => void;
  onChange: (value: string) => void;
  value: string;
};

function AdaptiveOffsetInput({
  ariaLabel,
  id,
  isInvalid,
  onBlur,
  onChange,
  value,
}: AdaptiveOffsetInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fontSize, setFontSize] = useState(OFFSET_INPUT_MAX_FONT_SIZE_PX);

  const updateFontSize = useCallback(() => {
    const input = inputRef.current;

    if (!input) {
      return;
    }

    const availableWidth = input.clientWidth;

    if (availableWidth <= 0) {
      return;
    }

    const measuredText = value.trim() || "0";
    const computedStyle = window.getComputedStyle(input);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    let textWidthAtMaxFontSize = input.scrollWidth;

    if (context) {
      context.font = `${computedStyle.fontStyle} ${computedStyle.fontWeight} ${OFFSET_INPUT_MAX_FONT_SIZE_PX}px ${computedStyle.fontFamily}`;
      textWidthAtMaxFontSize = context.measureText(measuredText).width + 1;
    }

    const nextFontSize =
      textWidthAtMaxFontSize <= availableWidth
        ? OFFSET_INPUT_MAX_FONT_SIZE_PX
        : Math.max(
            OFFSET_INPUT_MIN_FONT_SIZE_PX,
            Math.min(
              OFFSET_INPUT_MAX_FONT_SIZE_PX,
              (availableWidth / textWidthAtMaxFontSize) *
                OFFSET_INPUT_MAX_FONT_SIZE_PX,
            ),
          );

    setFontSize((currentFontSize) =>
      Math.abs(currentFontSize - nextFontSize) < 0.2
        ? currentFontSize
        : nextFontSize,
    );
  }, [value]);

  useLayoutEffect(() => {
    const input = inputRef.current;
    let animationFrameId: number | null = null;

    const scheduleFontSizeUpdate = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      animationFrameId = requestAnimationFrame(() => {
        animationFrameId = null;
        updateFontSize();
      });
    };
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(scheduleFontSizeUpdate);

    scheduleFontSizeUpdate();

    if (input) {
      resizeObserver?.observe(input);
    }

    window.addEventListener("resize", scheduleFontSizeUpdate);
    window.visualViewport?.addEventListener("resize", scheduleFontSizeUpdate);

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      resizeObserver?.disconnect();
      window.removeEventListener("resize", scheduleFontSizeUpdate);
      window.visualViewport?.removeEventListener(
        "resize",
        scheduleFontSizeUpdate,
      );
    };
  }, [updateFontSize]);

  return (
    <input
      ref={inputRef}
      id={id}
      className="min-w-0 flex-1 bg-transparent text-center font-sans font-semibold leading-none text-[#30483b] outline-none"
      inputMode="text"
      type="text"
      value={value}
      aria-invalid={isInvalid}
      aria-label={ariaLabel}
      style={{ fontSize: `${fontSize}px` }}
      onBlur={onBlur}
      onChange={(event) => onChange(event.currentTarget.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          onBlur();
        }
      }}
    />
  );
}

type TexturePickerProps = {
  bedName: string;
  onChange: (textureUrl: string) => void;
  textures: BedTextureOption[];
  value: string;
};
type TexturePalettePosition = {
  left: number;
  maxHeight: number;
  top: number;
};

function TexturePicker({
  bedName,
  onChange,
  textures,
  value,
}: TexturePickerProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [palettePosition, setPalettePosition] =
    useState<TexturePalettePosition>({
      left: 0,
      maxHeight: 320,
      top: 0,
    });
  const selectedTexture =
    textures.find((texture) => texture.url === value) ??
    DEFAULT_BED_TEXTURE_OPTION;
  const texturePreviewStyle = (textureUrl: string) => ({
    backgroundImage: `url("${textureUrl}")`,
    backgroundPosition: "center",
    backgroundSize: "520%",
  });
  const updatePalettePosition = useCallback(() => {
    const button = buttonRef.current;

    if (!button) {
      return;
    }

    const viewportPadding = 12;
    const paletteWidth = 224;
    const preferredMaxHeight = 352;
    const buttonBounds = button.getBoundingClientRect();
    const spaceBelow = window.innerHeight - buttonBounds.bottom - viewportPadding;
    const spaceAbove = buttonBounds.top - viewportPadding;
    const opensUp = spaceBelow < 210 && spaceAbove > spaceBelow;
    const availableHeight = Math.max(
      144,
      Math.min(preferredMaxHeight, opensUp ? spaceAbove : spaceBelow),
    );
    const top = opensUp
      ? Math.max(
          viewportPadding,
          buttonBounds.top - availableHeight - viewportPadding,
        )
      : buttonBounds.bottom + 8;
    const maxLeft = Math.max(
      viewportPadding,
      window.innerWidth - paletteWidth - viewportPadding,
    );
    const left = Math.min(Math.max(viewportPadding, buttonBounds.left), maxLeft);

    setPalettePosition({
      left,
      maxHeight: availableHeight,
      top,
    });
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    updatePalettePosition();

    const closeIfOutside = (event: PointerEvent | FocusEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      if (
        buttonRef.current?.contains(target) ||
        paletteRef.current?.contains(target)
      ) {
        return;
      }

      setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    window.addEventListener("resize", updatePalettePosition);
    window.addEventListener("scroll", updatePalettePosition, true);
    document.addEventListener("pointerdown", closeIfOutside);
    document.addEventListener("focusin", closeIfOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      window.removeEventListener("resize", updatePalettePosition);
      window.removeEventListener("scroll", updatePalettePosition, true);
      document.removeEventListener("pointerdown", closeIfOutside);
      document.removeEventListener("focusin", closeIfOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen, updatePalettePosition]);
  const paletteStyle = {
    left: `${palettePosition.left}px`,
    maxHeight: `${palettePosition.maxHeight}px`,
    top: `${palettePosition.top}px`,
  } satisfies CSSProperties;

  return (
    <div className="relative flex justify-center">
      <button
        ref={buttonRef}
        className="relative h-12 w-12 overflow-visible rounded-full border border-[#c4d0bc] bg-[#fdfcf8] shadow-[inset_0_1px_4px_rgba(255,255,255,0.55),inset_0_-5px_8px_rgba(48,72,59,0.16),0_10px_22px_rgba(48,72,59,0.12)] ring-1 ring-white/70 transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f7f5ef]"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`${bedName} texture`}
        style={texturePreviewStyle(selectedTexture.url)}
        onClick={() => setIsOpen((currentIsOpen) => !currentIsOpen)}
      >
        <span className="pointer-events-none absolute left-1/2 top-[calc(100%+0.1rem)] -translate-x-1/2 text-[#6d7d6f] drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
          <ChevronIcon className="h-3.5 w-3.5" isOpen={isOpen} />
        </span>
      </button>

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={paletteRef}
              className="fixed z-[1000] w-[14rem] overflow-y-auto rounded-[1.15rem] border border-[#ccd9c8] bg-[#fdfcf8] p-2 shadow-[0_18px_44px_rgba(48,72,59,0.18)] [scrollbar-color:#a9b8a1_transparent] [scrollbar-width:thin]"
              style={paletteStyle}
              role="listbox"
              aria-label={`${bedName} textures`}
            >
              <div className="grid grid-cols-2 gap-2">
                {textures.map((texture) => {
                  const isSelected = texture.url === selectedTexture.url;

                  return (
                    <button
                      key={texture.id}
                      className={`min-w-0 rounded-xl p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                        isSelected ? "bg-[#dfe8dc]" : "hover:bg-[#eef3eb]"
                      }`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(texture.url);
                        setIsOpen(false);
                      }}
                    >
                      <span
                        className="block aspect-square w-full rounded-lg border border-[#c4d0bc] shadow-[0_8px_16px_rgba(48,72,59,0.12)]"
                        style={texturePreviewStyle(texture.url)}
                        aria-hidden="true"
                      />
                      <span className="mt-1.5 block break-words text-center font-sans text-[0.66rem] font-bold leading-tight text-[#30483b]">
                        {formatTextureDisplayName(texture.name)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>,
          document.body,
        )
        : null}
    </div>
  );
}

type CabinetPlacementToggleProps = {
  onChange: (placement: CabinetPlacement) => void;
  value: CabinetPlacement;
};

function CabinetPlacementToggle({
  onChange,
  value,
}: CabinetPlacementToggleProps) {
  const selectedIndex = Math.max(
    0,
    CABINET_PLACEMENT_OPTIONS.findIndex((option) => option.id === value),
  );
  const sliderStyle = {
    left: `calc(${selectedIndex * 33.333333}% + 0.25rem)`,
    width: "calc(33.333333% - 0.5rem)",
  } satisfies CSSProperties;

  return (
    <div
      className="relative grid h-12 w-full grid-cols-3 overflow-hidden rounded-full border border-[#d3ddd0] bg-[#fdfcf8] font-sans text-[0.72rem] font-semibold text-[#30483b] shadow-[0_14px_32px_rgba(48,72,59,0.13)] sm:text-[0.84rem]"
      role="group"
      aria-label="Cabinet position"
    >
      <span
        className="absolute inset-y-1 rounded-full bg-[#dfe8dc] transition-[left] duration-300 ease-out"
        style={sliderStyle}
        aria-hidden="true"
      />
      {CABINET_PLACEMENT_OPTIONS.map((option) => (
        <button
          key={option.id}
          className="relative z-10 flex h-full min-w-0 items-center justify-center rounded-full px-1 text-center leading-[1.05] transition-colors duration-200 hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-2"
          type="button"
          aria-pressed={option.id === value}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

type AddCabinetDropdownProps = {
  bedName: string;
};

function AddCabinetDropdown({ bedName }: AddCabinetDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [cabinetPlacement, setCabinetPlacement] =
    useState<CabinetPlacement>("left");

  return (
    <div
      className="relative col-start-2 row-start-3 min-w-0"
      onBlur={(event) => {
        const nextFocus = event.relatedTarget;

        if (!(nextFocus instanceof Node) || !event.currentTarget.contains(nextFocus)) {
          setIsOpen(false);
        }
      }}
    >
      <button
        className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#ccd9c8] bg-[#fdfcf8] px-4 font-sans text-sm font-bold text-[#30483b] shadow-[0_10px_22px_rgba(48,72,59,0.1)] transition-colors hover:bg-[#eef3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => setIsOpen((currentIsOpen) => !currentIsOpen)}
      >
        <span>Add cabinet</span>
        <span className="text-[#6d7d6f]">
          <ChevronIcon isOpen={isOpen} />
        </span>
      </button>

      {isOpen ? (
        <div
          className="absolute inset-x-[-2rem] top-[calc(100%+0.45rem)] z-40 rounded-[1.35rem] border border-[#ccd9c8] bg-[#fdfcf8] p-3 shadow-[0_18px_44px_rgba(48,72,59,0.18)]"
          role="dialog"
          aria-label={`${bedName} cabinet options`}
        >
          <CabinetPlacementToggle
            value={cabinetPlacement}
            onChange={setCabinetPlacement}
          />
        </div>
      ) : null}
    </div>
  );
}

type BedControlCardProps = {
  bed: WallBedConfig;
  bedTextures: BedTextureOption[];
  offsetError: string;
  offsetInputValue: string;
  onOffsetInputBlur: (bedId: number) => void;
  onOffsetInputChange: (bedId: number, value: string) => void;
  onOffsetStep: (bedId: number, direction: number) => void;
  onOrientationChange: (bedId: number, orientation: BedOrientation) => void;
  onRemove: (bedId: number) => void;
  onSizeChange: (bedId: number, size: VerticalWallBedSize) => void;
  onTextureChange: (bedId: number, textureUrl: string) => void;
  sizeAvailability: Record<VerticalWallBedSize, boolean>;
  useStackedLayout: boolean;
};

function BedControlCard({
  bed,
  bedTextures,
  offsetError,
  offsetInputValue,
  onOffsetInputBlur,
  onOffsetInputChange,
  onOffsetStep,
  onOrientationChange,
  onRemove,
  onSizeChange,
  onTextureChange,
  sizeAvailability,
  useStackedLayout,
}: BedControlCardProps) {
  const orientationOptions = BED_ORIENTATION_OPTIONS.map((option) => ({
    label: option.label,
    value: option.id,
  }));
  const sizeOptions = VERTICAL_WALL_BED_SIZE_OPTIONS.map((option) => ({
    disabled: !sizeAvailability[option.id],
    disabledReason: sizeAvailability[option.id] ? undefined : "Insufficient space",
    label: option.label,
    value: option.id,
  }));
  const offsetInputId = `bed-${bed.id}-offset-input`;

  return (
    <article className="relative grid min-h-[9.5rem] w-full grid-cols-[3.2rem_minmax(0,1fr)] grid-rows-[auto_minmax(4.75rem,1fr)_auto] items-start gap-x-3 gap-y-2 rounded-[1.65rem] border border-[#d4decf] bg-[#f7f5ef] px-3 py-4 pr-10 shadow-[0_18px_42px_rgba(48,72,59,0.13)] sm:min-h-[9.75rem] sm:pl-4">
      <button
        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border border-[#d6ddd1] bg-[#fdfcf8] text-[#6d5f58] shadow-[0_8px_18px_rgba(48,72,59,0.1)] transition-colors hover:border-[#c8b6ad] hover:bg-[#f3e9e3] hover:text-[#8c4b3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        type="button"
        aria-label={`Remove ${bed.name}`}
        title={`Remove ${bed.name}`}
        onClick={() => onRemove(bed.id)}
      >
        <CloseIcon />
      </button>

      <div className="col-start-2 row-start-1 flex items-center justify-center gap-2 font-sans text-[0.95rem] font-bold leading-tight text-[#22352b]">
        <span>{bed.name}</span>
        <span className="invisible text-[#6d7d6f]" aria-hidden="true">
          <ChevronIcon />
        </span>
      </div>

      <div
        className={`col-start-1 row-start-2 flex min-w-0 flex-col items-center gap-1.5 ${
          useStackedLayout ? "self-start" : "self-center"
        }`}
      >
        <span className={`${BED_PARAMETER_LABEL_CLASS} invisible`} aria-hidden="true">
          Texture
        </span>
        <div className="flex h-11 items-center justify-center">
          <TexturePicker
            bedName={bed.name}
            textures={bedTextures}
            value={bed.textureUrl}
            onChange={(textureUrl) => onTextureChange(bed.id, textureUrl)}
          />
        </div>
      </div>

      <div
        className={`relative z-20 col-start-2 row-start-2 grid w-full self-center gap-2.5 ${
          useStackedLayout
            ? "grid-cols-1"
            : "grid-cols-[minmax(5.55rem,0.86fr)_minmax(5.55rem,0.86fr)_minmax(8.1rem,1.2fr)]"
        }`}
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={BED_PARAMETER_LABEL_CLASS}>Type</span>
          <PillSelect
            ariaLabel={`${bed.name} type`}
            value={bed.orientation}
            options={orientationOptions}
            onChange={(orientation) =>
              onOrientationChange(bed.id, orientation)
            }
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={BED_PARAMETER_LABEL_CLASS}>Size</span>
          <PillSelect
            ariaLabel={`${bed.name} size`}
            value={bed.size}
            options={sizeOptions}
            onChange={(size) => onSizeChange(bed.id, size)}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label className={BED_PARAMETER_LABEL_CLASS} htmlFor={offsetInputId}>
            Offset
          </label>
          <span
            className={`flex h-11 items-center gap-0.5 rounded-full border bg-[#fdfcf8] px-1.5 shadow-[0_10px_22px_rgba(48,72,59,0.1)] transition-colors ${
              offsetError
                ? "border-[#b86a5d] ring-2 ring-[#e9c7c0]"
                : "border-[#ccd9c8] focus-within:border-[#8ca084]"
            }`}
          >
            <button
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#405a49] transition-colors hover:bg-[#eef3eb] hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]"
              type="button"
              aria-label={`Move ${bed.name} left`}
              onClick={() => onOffsetStep(bed.id, -OFFSET_STEP_CM)}
            >
              <ArrowIcon direction="left" />
            </button>
            <AdaptiveOffsetInput
              id={offsetInputId}
              value={offsetInputValue}
              aria-label={`${bed.name} position in centimeters from the left wall`}
              isInvalid={Boolean(offsetError)}
              onBlur={() => onOffsetInputBlur(bed.id)}
              onChange={(value) => onOffsetInputChange(bed.id, value)}
            />
            <span className="ml-1 mr-0.5 flex shrink-0 items-center font-sans text-[0.68rem] font-bold leading-none text-[#7a877a]">
              cm
            </span>
            <button
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#405a49] transition-colors hover:bg-[#eef3eb] hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]"
              type="button"
              aria-label={`Move ${bed.name} right`}
              onClick={() => onOffsetStep(bed.id, OFFSET_STEP_CM)}
            >
              <ArrowIcon direction="right" />
            </button>
          </span>
        </div>
      </div>

      <span
        className={
          offsetError
            ? "col-start-2 row-start-2 self-end px-2 font-sans text-[0.65rem] font-semibold leading-none text-[#9a463a]"
            : "sr-only"
        }
        aria-live="polite"
      >
        {offsetError}
      </span>

      <AddCabinetDropdown bedName={bed.name} />
    </article>
  );
}

type BedControlsProps = {
  bedTextures: BedTextureOption[];
  beds: WallBedConfig[];
  canAddBed: boolean;
  getOffsetError: (bedId: number) => string;
  getOffsetInputValue: (bed: WallBedConfig) => string;
  onAddBed: () => void;
  onOffsetInputBlur: (bedId: number) => void;
  onOffsetInputChange: (bedId: number, value: string) => void;
  onOffsetStep: (bedId: number, direction: number) => void;
  onOrientationChange: (bedId: number, orientation: BedOrientation) => void;
  onRemove: (bedId: number) => void;
  onSizeChange: (bedId: number, size: VerticalWallBedSize) => void;
  onTextureChange: (bedId: number, textureUrl: string) => void;
  roomWidth: number;
  useStackedLayout: boolean;
};

function BedControls({
  bedTextures,
  beds,
  canAddBed,
  getOffsetError,
  getOffsetInputValue,
  onAddBed,
  onOffsetInputBlur,
  onOffsetInputChange,
  onOffsetStep,
  onOrientationChange,
  onRemove,
  onSizeChange,
  onTextureChange,
  roomWidth,
  useStackedLayout,
}: BedControlsProps) {
  return (
    <section className="flex w-full max-w-[32rem] flex-col gap-3 lg:max-w-[36rem]">
      <div className="flex flex-col gap-3">
        {beds.map((bed) => (
          <BedControlCard
            key={bed.id}
            bed={bed}
            bedTextures={bedTextures}
            offsetError={getOffsetError(bed.id)}
            offsetInputValue={getOffsetInputValue(bed)}
            onOffsetInputBlur={onOffsetInputBlur}
            onOffsetInputChange={onOffsetInputChange}
            onOffsetStep={onOffsetStep}
            onOrientationChange={onOrientationChange}
            onRemove={onRemove}
            onSizeChange={onSizeChange}
            onTextureChange={onTextureChange}
            sizeAvailability={getBedSizeAvailability(beds, bed, roomWidth)}
            useStackedLayout={useStackedLayout}
          />
        ))}
      </div>

      <button
        className={`h-12 w-full rounded-full border px-4 font-sans text-sm font-bold shadow-[0_14px_32px_rgba(48,72,59,0.12)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
          canAddBed
            ? "border-[#ccd9c8] bg-[#fdfcf8] text-[#30483b] hover:bg-[#eef3eb]"
            : "cursor-not-allowed border-[#e1e4dc] bg-[#efede7] text-[#9aa394] shadow-none"
        }`}
        type="button"
        aria-disabled={!canAddBed}
        title={canAddBed ? "Add bed" : "Insufficient space"}
        onClick={() => {
          if (canAddBed) {
            onAddBed();
          }
        }}
      >
        {canAddBed ? "Add bed" : "Insufficient space"}
      </button>
    </section>
  );
}

export function VerticalWallBedShowcase() {
  const { isOpen, open, close } = useVerticalWallBedControls();
  const parameterPanelRef = useRef<HTMLDivElement>(null);
  const [beds, setBeds] = useState<WallBedConfig[]>(() => [createDefaultBed(1)]);
  const [bedTextures, setBedTextures] = useState<BedTextureOption[]>([
    DEFAULT_BED_TEXTURE_OPTION,
  ]);
  const [offsetInputErrors, setOffsetInputErrors] = useState<
    Record<number, string>
  >({});
  const [offsetInputValues, setOffsetInputValues] = useState<
    Record<number, string>
  >({});
  const [showMeasurements, setShowMeasurements] = useState(true);
  const [isTopCornerViewActive, setIsTopCornerViewActive] = useState(false);
  const [useStackedParameterControls, setUseStackedParameterControls] =
    useState(false);
  const [roomDimensionInputs, setRoomDimensionInputs] =
    useState<RoomDimensionInputValues>({
      width: formatRoomDimensionInputValue(
        WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS.width,
      ),
      depth: formatRoomDimensionInputValue(
        WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS.depth,
      ),
      height: formatRoomDimensionInputValue(
        WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS.height,
      ),
    });
  const [roomDimensions, setRoomDimensions] = useState<WallBedRoomDimensions>({
    ...WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
  });

  useLayoutEffect(() => {
    const parameterPanel = parameterPanelRef.current;

    if (!parameterPanel) {
      return;
    }

    let animationFrameId: number | null = null;
    const updateParameterControlLayout = () => {
      const { height, width } = parameterPanel.getBoundingClientRect();

      if (height <= 0 || width <= 0) {
        return;
      }

      const shouldStack =
        width < PARAMETER_PANEL_STACKED_WIDTH_PX ||
        width / height < PARAMETER_PANEL_STACKED_LAYOUT_RATIO;

      setUseStackedParameterControls((currentShouldStack) =>
        currentShouldStack === shouldStack ? currentShouldStack : shouldStack,
      );
    };
    const scheduleParameterControlLayoutUpdate = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      animationFrameId = requestAnimationFrame(() => {
        animationFrameId = null;
        updateParameterControlLayout();
      });
    };
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(scheduleParameterControlLayoutUpdate);

    updateParameterControlLayout();
    resizeObserver?.observe(parameterPanel);
    window.addEventListener("resize", scheduleParameterControlLayoutUpdate);
    window.addEventListener(
      "orientationchange",
      scheduleParameterControlLayoutUpdate,
    );
    window.visualViewport?.addEventListener(
      "resize",
      scheduleParameterControlLayoutUpdate,
    );

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      resizeObserver?.disconnect();
      window.removeEventListener(
        "resize",
        scheduleParameterControlLayoutUpdate,
      );
      window.removeEventListener(
        "orientationchange",
        scheduleParameterControlLayoutUpdate,
      );
      window.visualViewport?.removeEventListener(
        "resize",
        scheduleParameterControlLayoutUpdate,
      );
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadBedTextures() {
      try {
        const response = await fetch(BED_TEXTURES_ENDPOINT, {
          cache: "no-store",
        });

        if (!response.ok) {
          return;
        }

        const textures = parseBedTextureOptions(await response.json());

        if (isMounted && textures.length > 0) {
          setBedTextures(textures);
        }
      } catch {
        // The default texture remains available when the folder route fails.
      }
    }

    void loadBedTextures();

    return () => {
      isMounted = false;
    };
  }, []);

  const roomDimensionMinimums = getRoomDimensionMinimums(beds);
  const safeRoomDimensions = {
    width: Math.max(roomDimensions.width, roomDimensionMinimums.width),
    height: Math.max(roomDimensions.height, roomDimensionMinimums.height),
    depth: Math.max(roomDimensions.depth, roomDimensionMinimums.depth),
  } satisfies WallBedRoomDimensions;
  const roomDimensionValidation = {
    width: parseRoomDimensionInput(
      roomDimensionInputs.width,
      roomDimensionMinimums.width,
    ),
    height: parseRoomDimensionInput(
      roomDimensionInputs.height,
      roomDimensionMinimums.height,
    ),
    depth: parseRoomDimensionInput(
      roomDimensionInputs.depth,
      roomDimensionMinimums.depth,
    ),
  } satisfies Record<RoomDimensionId, RoomDimensionValidation>;
  const nextBedPlacement = useMemo(
    () => findNextBedPlacement(beds, safeRoomDimensions.width),
    [beds, safeRoomDimensions.width],
  );
  const wallBedFitBounds = useMemo<WallBedSceneFitBounds>(() => {
    const fitBeds =
      beds.length > 0 ? beds : [createDefaultBed(1, 0, "single")];
    const visualIntervals = fitBeds.map((bed) => {
      const dimensions = getBedDimensions(bed);
      const width = getVisualBedWidth(dimensions);
      const center = bed.offsetCm / 100;

      return {
        left: center - width / 2,
        right: center + width / 2,
      };
    });
    const width = Math.max(
      ...visualIntervals.map((interval) => interval.right),
    ) - Math.min(...visualIntervals.map((interval) => interval.left));
    const foregroundZ = Math.max(
      ...fitBeds.map((bed) => {
        const dimensions = getBedDimensions(bed);

        return getOpenBedForegroundZ(dimensions, getWallBedZ(dimensions));
      }),
    );
    const maxY = Math.max(
      ...fitBeds.map(
        (bed) =>
          WALL_BED_SCENE_LAYOUT.contentYOffset +
          getBedDimensions(bed).cabinet.height,
      ),
    );

    return {
      foregroundZ,
      maxY,
      minY:
        WALL_BED_SCENE_LAYOUT.floorWorldY -
        OPEN_BED_CAMERA_VERTICAL_CLEARANCE,
      width,
    };
  }, [beds]);
  const distanceGuideLevels = useMemo(() => {
    return new Map(
      beds
        .slice()
        .sort((firstBed, secondBed) => {
          const positionDifference =
            getBedPositionCentimeters(firstBed, safeRoomDimensions.width) -
            getBedPositionCentimeters(secondBed, safeRoomDimensions.width);

          return positionDifference === 0
            ? firstBed.id - secondBed.id
            : positionDifference;
        })
        .map((bed, index) => [bed.id, index]),
    );
  }, [beds, safeRoomDimensions.width]);

  const applyRoomDimensionValue = (
    dimension: RoomDimensionId,
    value: number,
  ) => {
    setRoomDimensions((currentDimensions) => ({
      ...currentDimensions,
      [dimension]: value,
    }));

    if (dimension === "width") {
      setBeds((currentBeds) =>
        normalizeBedOffsetsForRoom(currentBeds, value),
      );
      setOffsetInputErrors({});
      setOffsetInputValues({});
    }
  };
  const updateRoomDimensionInput = (
    dimension: RoomDimensionId,
    value: string,
  ) => {
    const parsedValue = parseRoomDimensionInput(
      value,
      roomDimensionMinimums[dimension],
    );

    setRoomDimensionInputs((currentInputs) => ({
      ...currentInputs,
      [dimension]: value,
    }));

    if (!parsedValue.isValid) {
      return;
    }

    applyRoomDimensionValue(dimension, parsedValue.value);
  };
  const commitRoomDimensionInput = (dimension: RoomDimensionId) => {
    const parsedValue = parseRoomDimensionInput(
      roomDimensionInputs[dimension],
      roomDimensionMinimums[dimension],
    );

    if (!parsedValue.isValid) {
      return;
    }

    applyRoomDimensionValue(dimension, parsedValue.value);
    setRoomDimensionInputs((currentInputs) => ({
      ...currentInputs,
      [dimension]: formatRoomDimensionInputValue(parsedValue.value),
    }));
  };
  const updateBedOrientation = (
    bedId: number,
    orientation: BedOrientation,
  ) => {
    setBeds((currentBeds) =>
      currentBeds.map((bed) =>
        bed.id === bedId
          ? {
              ...bed,
              orientation,
            }
          : bed,
      ),
    );
  };
  const updateBedSize = (bedId: number, size: VerticalWallBedSize) => {
    setBeds((currentBeds) => {
      const targetBed = currentBeds.find((bed) => bed.id === bedId);

      if (
        !targetBed ||
        !canBedFitSize(currentBeds, targetBed, size, safeRoomDimensions.width)
      ) {
        return currentBeds;
      }

      const slot = getAvailableBedSlot(
        currentBeds,
        targetBed,
        safeRoomDimensions.width,
      );
      const targetWidth = getBedWidthForSize(size);
      const minCenter = slot.left + targetWidth / 2;
      const maxCenter = slot.right - targetWidth / 2;
      const center =
        minCenter > maxCenter
          ? slot.center
          : Math.min(
              maxCenter,
              Math.max(minCenter, targetBed.offsetCm / 100),
            );

      return currentBeds.map((bed) =>
        bed.id === bedId
          ? {
              ...bed,
              offsetCm: roundOffsetCentimeters(center * 100),
              size,
            }
          : bed,
      );
    });
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );
  };
  const updateBedTexture = (bedId: number, textureUrl: string) => {
    if (!bedTextures.some((texture) => texture.url === textureUrl)) {
      return;
    }

    setBeds((currentBeds) =>
      currentBeds.map((bed) =>
        bed.id === bedId
          ? {
              ...bed,
              textureUrl,
            }
          : bed,
      ),
    );
  };
  const updateBedPosition = (bedId: number, positionCm: number) => {
    setBeds((currentBeds) => {
      const targetBed = currentBeds.find((bed) => bed.id === bedId);

      if (!targetBed) {
        return currentBeds;
      }

      return currentBeds.map((bed) =>
        bed.id === bedId
          ? {
              ...bed,
              offsetCm: getBedOffsetFromPositionCentimeters(
                targetBed,
                positionCm,
                safeRoomDimensions.width,
              ),
            }
          : bed,
      );
    });
  };
  const getOffsetInputValue = (bed: WallBedConfig) =>
    offsetInputValues[bed.id] ??
    formatOffsetCentimeters(
      getBedPositionCentimeters(bed, safeRoomDimensions.width),
    );
  const getOffsetError = (bedId: number) => offsetInputErrors[bedId] ?? "";
  const clearOffsetInputValue = (bedId: number) => {
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );
  };
  const updateOffsetInput = (bedId: number, value: string) => {
    setOffsetInputValues((currentValues) => ({
      ...currentValues,
      [bedId]: value,
    }));

    const targetBed = beds.find((bed) => bed.id === bedId);
    const parsedPosition = parseOffsetInput(value);

    if (!targetBed || value.trim() === "" || parsedPosition === null) {
      setOffsetInputErrors((currentErrors) => ({
        ...currentErrors,
        [bedId]: "Enter a number.",
      }));

      return;
    }

    const bounds = getBedPositionBoundsCentimeters(
      beds,
      targetBed,
      safeRoomDimensions.width,
    );

    if (
      parsedPosition < bounds.min - BED_INTERVAL_EPSILON ||
      parsedPosition > bounds.max + BED_INTERVAL_EPSILON
    ) {
      setOffsetInputErrors((currentErrors) => ({
        ...currentErrors,
        [bedId]: "Insufficient space.",
      }));

      return;
    }

    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    updateBedPosition(bedId, parsedPosition);
  };
  const commitOffsetInput = (bedId: number) => {
    const inputValue = offsetInputValues[bedId];

    if (inputValue === undefined) {
      return;
    }

    const targetBed = beds.find((bed) => bed.id === bedId);
    const parsedPosition = parseOffsetInput(inputValue);

    if (!targetBed || inputValue.trim() === "" || parsedPosition === null) {
      return;
    }

    const bounds = getBedPositionBoundsCentimeters(
      beds,
      targetBed,
      safeRoomDimensions.width,
    );

    if (
      parsedPosition < bounds.min - BED_INTERVAL_EPSILON ||
      parsedPosition > bounds.max + BED_INTERVAL_EPSILON
    ) {
      return;
    }

    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    clearOffsetInputValue(bedId);
  };
  const stepOffsetInput = (bedId: number, direction: number) => {
    const targetBed = beds.find((bed) => bed.id === bedId);

    if (!targetBed) {
      return;
    }

    const bounds = getBedPositionBoundsCentimeters(
      beds,
      targetBed,
      safeRoomDimensions.width,
    );
    const currentPosition = getBedPositionCentimeters(
      targetBed,
      safeRoomDimensions.width,
    );
    const nextPosition = Math.min(
      bounds.max,
      Math.max(bounds.min, currentPosition + direction),
    );

    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    clearOffsetInputValue(bedId);
    updateBedPosition(bedId, nextPosition);
  };
  const addBed = () => {
    setBeds((currentBeds) => {
      const placement = findNextBedPlacement(
        currentBeds,
        safeRoomDimensions.width,
      );

      if (placement === null) {
        return currentBeds;
      }

      const nextId =
        currentBeds.length > 0
          ? Math.max(...currentBeds.map((bed) => bed.id)) + 1
          : 1;

      return renameBeds([
        ...currentBeds,
        createDefaultBed(nextId, placement.offsetCm, placement.size),
      ]);
    });
  };
  const removeBed = (bedId: number) => {
    setBeds((currentBeds) =>
      renameBeds(currentBeds.filter((bed) => bed.id !== bedId)),
    );
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );
  };

  return (
    <div className="flex h-svh max-h-svh w-full flex-col gap-6 overflow-hidden p-4 sm:gap-8 sm:p-6 lg:flex-row lg:items-center lg:gap-10 lg:p-8 xl:p-10">
      <section
        className="relative mx-auto aspect-[4/3] w-full shrink-0 max-w-[min(100%,calc(88svh-9rem))] overflow-hidden rounded-[28px] border border-white/80 bg-[#fbfaf7] shadow-[0_24px_70px_rgba(31,28,24,0.14),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(99,87,69,0.08)] ring-1 ring-black/5 sm:max-w-[min(100%,calc(88svh-11rem))] lg:mx-0 lg:w-[min(61vw,calc(133.333svh-5.333rem))] lg:max-w-none xl:w-[min(64vw,calc(133.333svh-6.667rem))]"
        aria-label="Interactive wall bed viewer"
      >
        <WallBedScene
          className="h-full min-h-0 bg-[#fbfaf7]"
          controlsClassName="inset-x-0 top-[2.5%] z-20 flex justify-center px-[4%]"
          fitBounds={wallBedFitBounds}
          isTopCornerViewActive={isTopCornerViewActive}
          roomDimensions={safeRoomDimensions}
          controls={
            <div className="pointer-events-auto w-[clamp(9.75rem,27cqw,13.75rem)]">
              <OpenCloseToggle isOpen={isOpen} open={open} close={close} />
            </div>
          }
        >
          {beds.map((bed) => {
            const dimensions = getBedDimensions(bed);

            return (
              <group
                key={bed.id}
                position={[bed.offsetCm / 100, 0, getWallBedZ(dimensions)]}
              >
                <VerticalWallBed
                  isOpen={isOpen}
                  distanceFromLeftWall={
                    getBedPositionCentimeters(
                      bed,
                      safeRoomDimensions.width,
                    ) / 100
                  }
                  distanceGuideLevel={distanceGuideLevels.get(bed.id) ?? 0}
                  dimensions={dimensions}
                  label={bed.name}
                  showMeasurements={showMeasurements}
                  woodTextureUrl={bed.textureUrl}
                />
              </group>
            );
          })}
        </WallBedScene>
      </section>

      <aside className="flex min-h-0 w-full min-w-0 flex-1 lg:mt-0 lg:self-stretch lg:items-start lg:justify-center lg:pt-4">
        <div
          ref={parameterPanelRef}
          className="mx-auto flex h-full min-h-0 w-full max-w-[38rem] touch-pan-y flex-col items-center gap-5 overflow-y-auto overscroll-contain px-5 pb-16 pt-4 [scrollbar-color:#a9b8a1_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#b7c5ad] [&::-webkit-scrollbar-thumb:hover]:bg-[#9dad91] sm:px-8 sm:pt-8 lg:mx-0 lg:max-h-[calc(100svh-2rem)] lg:max-w-[42rem]"
        >
          <section className="flex w-full max-w-[32rem] flex-col gap-3 lg:max-w-[36rem]">
            <h2 className="px-1 font-sans text-sm font-bold text-[#22352b]">
              Room dimensions
            </h2>
            <RoomDimensionControls
              inputValues={roomDimensionInputs}
              isTopCornerViewActive={isTopCornerViewActive}
              onInputCommit={commitRoomDimensionInput}
              onInputChange={updateRoomDimensionInput}
              onToggleTopCornerView={() =>
                setIsTopCornerViewActive((isActive) => !isActive)
              }
              useStackedLayout={useStackedParameterControls}
              validation={roomDimensionValidation}
            />
            <MeasurementVisibilityToggle
              isChecked={showMeasurements}
              onChange={setShowMeasurements}
            />
          </section>

          <BedControls
            bedTextures={bedTextures}
            beds={beds}
            canAddBed={nextBedPlacement !== null}
            getOffsetError={getOffsetError}
            getOffsetInputValue={getOffsetInputValue}
            onAddBed={addBed}
            onOffsetInputBlur={commitOffsetInput}
            onOffsetInputChange={updateOffsetInput}
            onOffsetStep={stepOffsetInput}
            onOrientationChange={updateBedOrientation}
            onRemove={removeBed}
            onSizeChange={updateBedSize}
            onTextureChange={updateBedTexture}
            roomWidth={safeRoomDimensions.width}
            useStackedLayout={useStackedParameterControls}
          />
        </div>
      </aside>
    </div>
  );
}
