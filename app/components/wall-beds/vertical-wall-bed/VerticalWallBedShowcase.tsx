"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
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
  WALL_BED_CABINET_OPTIONS,
  WALL_BED_CABINET_PLACEMENT_OPTIONS,
  WALL_BED_ORIENTATION_OPTIONS,
  type WallBedCabinetPlacement,
  type WallBedOrientation,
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
  "flex h-11 w-full items-center justify-between rounded-full border border-[#ccd9c8] bg-[#fdfcf8] px-3 font-sans text-[0.82rem] font-bold text-[#30483b] outline-none transition-colors hover:bg-[#f8faf5] focus:border-[#8ca084] focus:ring-2 focus:ring-[#dfe8dc]";
const BED_PARAMETER_LABEL_CLASS =
  "block text-center font-sans text-[0.66rem] font-bold leading-tight text-[#596d60] sm:text-xs";
const BED_OPTION_PALETTE_CLASS =
  "fixed z-[1100] overflow-y-auto rounded-[1.35rem] border border-[#ccd9c8] bg-[#fdfcf8] p-3 [scrollbar-color:#a9b8a1_transparent] [scrollbar-width:thin]";
const BED_OPTION_GRID_CLASS =
  "mt-3 grid grid-cols-3 gap-2";
const BED_OPTION_BUTTON_CLASS =
  "min-w-0 rounded-xl p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]";
const BED_OPTION_THUMBNAIL_CLASS =
  "block aspect-square w-full rounded-lg border border-[#c4d0bc] bg-white";
const BED_OPTION_LABEL_CLASS =
  "mt-1.5 block break-words text-center font-sans text-[0.64rem] font-bold leading-tight text-[#30483b]";
const PILL_LABEL_MAX_FONT_SIZE_PX = 13.12;
const PILL_LABEL_MIN_FONT_SIZE_PX = 8.5;
const OFFSET_INPUT_MAX_FONT_SIZE_PX = 16;
const OFFSET_INPUT_MIN_FONT_SIZE_PX = 9;
const BED_ROOM_CLEARANCE = 0.12;
const OPEN_BED_CAMERA_FOREGROUND_CLEARANCE = 0.22;
const OPEN_BED_CAMERA_VERTICAL_CLEARANCE = 0.1;
const OFFSET_STEP_CM = 5;
const BED_INTERVAL_EPSILON = 0.0001;
const PARAMETER_PANEL_STACKED_LAYOUT_RATIO = 3 / 5;
const PARAMETER_PANEL_STACKED_WIDTH_PX = 520;
const FLOATING_DROPDOWN_VIEWPORT_PADDING_PX = 12;
const BED_CONTROL_GRID_GAP_PX = 10;
const CABINET_DROPDOWN_HORIZONTAL_INSET_PX = 32;
const PARAMETER_DRAG_SCROLL_IGNORE_SELECTOR =
  'a, button, input, label, select, textarea, [contenteditable="true"], [role="button"], [role="option"]';
const WALL_BED_BASE_PRICE_BY_SIZE_KWD = {
  single: 225,
  twin: 275,
  queen: 330,
  simple: 275,
} satisfies Record<VerticalWallBedSize, number>;

type BedOrientation = WallBedOrientation;
type RoomDimensionId = keyof WallBedRoomDimensions;
type RoomDimensionInputValues = Record<RoomDimensionId, string>;
type RoomDimensionMinimums = Record<RoomDimensionId, number>;
type CabinetPlacement = WallBedCabinetPlacement;
type CabinetOptionId = (typeof WALL_BED_CABINET_OPTIONS)[number]["id"];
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
type OrderReviewChildItem = {
  id: string;
  label: string;
  priceKwd: number;
};
type OrderReviewBedItem = {
  id: string;
  name: string;
  description: string;
  basePriceKwd: number;
  childItems: OrderReviewChildItem[];
  subtotalKwd: number;
};
type OrderReviewSummary = {
  bedItems: OrderReviewBedItem[];
  totalKwd: number;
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
type BedTextureOption = {
  id: string;
  name: string;
  url: string;
};
type ThumbnailUrlMap = Record<string, string>;
type WallBedThumbnailGroups = {
  cabinets: Record<CabinetPlacement, ThumbnailUrlMap>;
  types: Record<BedOrientation, ThumbnailUrlMap>;
};
type ParameterDragScrollState = {
  pointerId: number;
  scrollTop: number;
  startY: number;
};

const ROOM_DIMENSION_FIELDS = [
  { id: "width", label: "Width" },
  { id: "depth", label: "Depth" },
  { id: "height", label: "Height" },
] as const satisfies ReadonlyArray<{
  id: RoomDimensionId;
  label: string;
}>;
const BED_TEXTURES_ENDPOINT = "/api/bed-textures";
const WALL_BED_THUMBNAILS_ENDPOINT = "/api/wall-bed-thumbnails";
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
      className="relative grid h-[clamp(2.15rem,6.5cqw,3.25rem)] w-full grid-cols-2 overflow-hidden rounded-full border border-[#d3ddd0] bg-[#fdfcf8] font-sans text-[clamp(0.68rem,1.8cqw,0.95rem)] font-semibold text-[#30483b]"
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
    <label className="flex min-w-[11rem] flex-1 items-center gap-2 font-sans text-sm font-semibold text-[#30483b]">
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

type MeasurementAndTextureControlsProps = {
  bedTextures: BedTextureOption[];
  beds: WallBedConfig[];
  isMeasurementsChecked: boolean;
  onMeasurementChange: (isChecked: boolean) => void;
  onTextureChange: (bedId: number, textureUrl: string) => void;
};

function MeasurementAndTextureControls({
  bedTextures,
  beds,
  isMeasurementsChecked,
  onMeasurementChange,
  onTextureChange,
}: MeasurementAndTextureControlsProps) {
  return (
    <div className="flex w-full max-w-[32rem] flex-col gap-2 px-1 sm:flex-row sm:items-center sm:justify-between lg:max-w-[36rem]">
      <MeasurementVisibilityToggle
        isChecked={isMeasurementsChecked}
        onChange={onMeasurementChange}
      />
      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
        {beds.map((bed) => (
          <TexturePicker
            key={bed.id}
            bedName={bed.name}
            textures={bedTextures}
            value={bed.textureUrl}
            onChange={(textureUrl) => onTextureChange(bed.id, textureUrl)}
          />
        ))}
      </div>
    </div>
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

function formatKwdPrice(value: number) {
  return `${value.toLocaleString("en-US")} KWD`;
}

function getOrientationLabel(orientation: BedOrientation) {
  return (
    WALL_BED_ORIENTATION_OPTIONS.find((option) => option.id === orientation)
      ?.label ?? orientation
  );
}

function getSizeLabel(size: VerticalWallBedSize) {
  return (
    VERTICAL_WALL_BED_SIZE_OPTIONS.find((option) => option.id === size)
      ?.label ?? size
  );
}

function getWallBedBasePriceKwd(bed: WallBedConfig) {
  return WALL_BED_BASE_PRICE_BY_SIZE_KWD[bed.size];
}

function createOrderReviewBedItem(bed: WallBedConfig): OrderReviewBedItem {
  const childItems: OrderReviewChildItem[] = [];
  const basePriceKwd = getWallBedBasePriceKwd(bed);

  return {
    id: `bed-${bed.id}`,
    name: bed.name,
    description: `${getOrientationLabel(bed.orientation)} ${getSizeLabel(
      bed.size,
    )}`,
    basePriceKwd,
    childItems,
    subtotalKwd:
      basePriceKwd +
      childItems.reduce((total, item) => total + item.priceKwd, 0),
  };
}

function createOrderReviewSummary(beds: WallBedConfig[]): OrderReviewSummary {
  const bedItems = beds.map(createOrderReviewBedItem);

  return {
    bedItems,
    totalKwd: bedItems.reduce((total, item) => total + item.subtotalKwd, 0),
  };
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

function createEmptyWallBedThumbnailGroups(): WallBedThumbnailGroups {
  return {
    cabinets: {
      left: {},
      right: {},
      top: {},
    },
    types: {
      horizontal: {},
      vertical: {},
    },
  };
}

function isThumbnailUrlMap(value: unknown): value is ThumbnailUrlMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  return Object.values(value).every((url) => typeof url === "string");
}

function parseWallBedThumbnailGroups(payload: unknown): WallBedThumbnailGroups {
  const emptyGroups = createEmptyWallBedThumbnailGroups();

  if (!payload || typeof payload !== "object") {
    return emptyGroups;
  }

  const thumbnailGroups = payload as {
    cabinets?: Record<string, unknown>;
    types?: Record<string, unknown>;
  };

  return {
    cabinets: {
      left: isThumbnailUrlMap(thumbnailGroups.cabinets?.left)
        ? thumbnailGroups.cabinets.left
        : {},
      right: isThumbnailUrlMap(thumbnailGroups.cabinets?.right)
        ? thumbnailGroups.cabinets.right
        : {},
      top: isThumbnailUrlMap(thumbnailGroups.cabinets?.top)
        ? thumbnailGroups.cabinets.top
        : {},
    },
    types: {
      horizontal: isThumbnailUrlMap(thumbnailGroups.types?.horizontal)
        ? thumbnailGroups.types.horizontal
        : {},
      vertical: isThumbnailUrlMap(thumbnailGroups.types?.vertical)
        ? thumbnailGroups.types.vertical
        : {},
    },
  };
}

function shouldIgnoreParameterDragScroll(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest(PARAMETER_DRAG_SCROLL_IGNORE_SELECTOR))
  );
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
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-14 sm:w-14 ${
        isActive
          ? "border-[#8ca084] bg-[#dfe8dc] text-[#22352b]"
          : "border-[#d3ddd0] bg-[#fdfcf8] text-[#405a49] hover:bg-[#eef3eb]"
      }`}
      type="button"
      aria-label={isActive ? "Reset room camera view" : "View room from top corner"}
      aria-pressed={isActive}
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
                className={`flex h-12 items-center gap-1 rounded-full border bg-[#fdfcf8] px-1.5 transition-colors sm:h-14 sm:gap-1.5 sm:px-3 ${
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
  direction?: "down" | "right" | "up";
  isOpen?: boolean;
};

function ChevronIcon({
  className = "",
  direction = "down",
  isOpen = false,
}: ChevronIconProps) {
  const effectiveDirection = isOpen ? "up" : direction;
  const rotationClass =
    effectiveDirection === "right"
      ? "rotate-[270deg]"
      : effectiveDirection === "up"
        ? "rotate-180"
        : "rotate-0";

  return (
    <svg
      className={`h-4 w-4 transition-transform duration-200 ease-out ${rotationClass} ${className}`}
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

type AdaptivePillLabelProps = {
  align?: "center" | "left";
  text: string;
};

function AdaptivePillLabel({
  align = "center",
  text,
}: AdaptivePillLabelProps) {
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
        className={`block truncate whitespace-nowrap leading-[1.2] ${
          align === "left" ? "text-left" : "text-center"
        }`}
        style={{ fontSize: `${fontSize}px` }}
      >
        {text}
      </span>
    </span>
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
  className?: string;
  onChange: (textureUrl: string) => void;
  textures: BedTextureOption[];
  value: string;
};
type TexturePalettePosition = {
  left: number;
  maxHeight: number;
  top: number;
};
type FloatingDropdownPosition = TexturePalettePosition & {
  width: number;
};

function getFloatingDropdownPosition(
  triggerBounds: DOMRect,
  preferredWidth: number,
  preferredLeft: number,
): FloatingDropdownPosition {
  const viewportPadding = FLOATING_DROPDOWN_VIEWPORT_PADDING_PX;
  const availableWidth = Math.max(
    triggerBounds.width,
    window.innerWidth - viewportPadding * 2,
  );
  const width = Math.min(Math.max(triggerBounds.width, preferredWidth), availableWidth);
  const maxLeft = Math.max(
    viewportPadding,
    window.innerWidth - width - viewportPadding,
  );
  const left = Math.min(Math.max(viewportPadding, preferredLeft), maxLeft);
  const preferredMaxHeight = 420;
  const spaceBelow = window.innerHeight - triggerBounds.bottom - viewportPadding;
  const maxHeight = Math.max(
    180,
    Math.min(preferredMaxHeight, spaceBelow),
  );
  const top = triggerBounds.bottom + 8;

  return {
    left,
    maxHeight,
    top,
    width,
  };
}

function TexturePicker({
  bedName,
  className = "max-w-full",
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
  const selectedTextureName = formatTextureDisplayName(selectedTexture.name);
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
    <div className={`relative min-w-0 ${className}`}>
      <button
        ref={buttonRef}
        className="flex h-10 max-w-full min-w-0 items-center gap-2 rounded-full px-1 font-sans text-sm font-bold text-[#30483b] transition-colors hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`${bedName} texture: ${selectedTextureName}`}
        onClick={() => setIsOpen((currentIsOpen) => !currentIsOpen)}
      >
        <span className="min-w-0 max-w-[9.5rem] truncate text-left">
          {selectedTextureName}
        </span>
        <span className="shrink-0 text-[#6d7d6f]">
          <ChevronIcon className="h-3.5 w-3.5" isOpen={isOpen} />
        </span>
      </button>

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={paletteRef}
              className="fixed z-[1000] w-[14rem] overflow-y-auto rounded-[1.15rem] border border-[#ccd9c8] bg-[#fdfcf8] p-2 [scrollbar-color:#a9b8a1_transparent] [scrollbar-width:thin]"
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
                        className="block aspect-square w-full rounded-lg border border-[#c4d0bc]"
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

function createThumbnailPreviewStyle(thumbnailUrl?: string) {
  return thumbnailUrl
    ? ({
        backgroundImage: `url("${thumbnailUrl}")`,
        backgroundPosition: "center",
        backgroundSize: "cover",
      } satisfies CSSProperties)
    : undefined;
}

type PaletteSegmentedToggleProps<TValue extends string> = {
  ariaLabel: string;
  onChange: (value: TValue) => void;
  options: ReadonlyArray<{
    id: TValue;
    label: string;
  }>;
  value: TValue;
};

function PaletteSegmentedToggle<TValue extends string>({
  ariaLabel,
  onChange,
  options,
  value,
}: PaletteSegmentedToggleProps<TValue>) {
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.id === value),
  );
  const optionWidth = 100 / options.length;
  const sliderStyle = {
    left: `calc(${selectedIndex * optionWidth}% + 0.25rem)`,
    width: `calc(${optionWidth}% - 0.5rem)`,
  } satisfies CSSProperties;
  const gridStyle = {
    gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
  } satisfies CSSProperties;

  return (
    <div
      className="relative grid h-12 w-full overflow-hidden rounded-full border border-[#d3ddd0] bg-[#fdfcf8] font-sans text-[0.72rem] font-semibold text-[#30483b] sm:text-[0.84rem]"
      style={gridStyle}
      role="group"
      aria-label={ariaLabel}
    >
      <span
        className="absolute inset-y-1 rounded-full bg-[#dfe8dc] transition-[left] duration-300 ease-out"
        style={sliderStyle}
        aria-hidden="true"
      />
      {options.map((option) => (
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

type WallBedTypeDropdownProps = {
  bedName: string;
  onOrientationChange: (orientation: BedOrientation) => void;
  onSizeChange: (size: VerticalWallBedSize) => void;
  orientation: BedOrientation;
  size: VerticalWallBedSize;
  sizeAvailability: Record<VerticalWallBedSize, boolean>;
  thumbnails: WallBedThumbnailGroups["types"];
  useStackedLayout: boolean;
};

function WallBedTypeDropdown({
  bedName,
  onOrientationChange,
  onSizeChange,
  orientation,
  size,
  sizeAvailability,
  thumbnails,
  useStackedLayout,
}: WallBedTypeDropdownProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [palettePosition, setPalettePosition] =
    useState<FloatingDropdownPosition>({
      left: 0,
      maxHeight: 360,
      top: 0,
      width: 320,
    });
  const selectedOrientationLabel =
    WALL_BED_ORIENTATION_OPTIONS.find((option) => option.id === orientation)
      ?.label ?? orientation;
  const selectedSizeLabel =
    VERTICAL_WALL_BED_SIZE_OPTIONS.find((option) => option.id === size)?.label ??
    size;
  const selectedLabel = `${selectedOrientationLabel} ${selectedSizeLabel}`;
  const currentThumbnails = thumbnails[orientation] ?? {};
  const updatePalettePosition = useCallback(() => {
    const button = buttonRef.current;

    if (!button) {
      return;
    }

    const buttonBounds = button.getBoundingClientRect();
    const preferredWidth = useStackedLayout
      ? buttonBounds.width + CABINET_DROPDOWN_HORIZONTAL_INSET_PX * 2
      : buttonBounds.width * 2 +
        BED_CONTROL_GRID_GAP_PX +
        CABINET_DROPDOWN_HORIZONTAL_INSET_PX * 2;
    const preferredLeft =
      buttonBounds.left - CABINET_DROPDOWN_HORIZONTAL_INSET_PX;

    setPalettePosition(
      getFloatingDropdownPosition(buttonBounds, preferredWidth, preferredLeft),
    );
  }, [useStackedLayout]);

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
    width: `${palettePosition.width}px`,
  } satisfies CSSProperties;

  return (
    <div className={`relative min-w-0 ${isOpen ? "z-[1100]" : "z-0"}`}>
      <button
        ref={buttonRef}
        className={BED_CONTROL_FIELD_CLASS}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`${bedName} type`}
        onClick={() => setIsOpen((currentIsOpen) => !currentIsOpen)}
      >
        <AdaptivePillLabel text={selectedLabel} />
        <span className="shrink-0 text-[#6d7d6f]">
          <ChevronIcon isOpen={isOpen} />
        </span>
      </button>

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={paletteRef}
              className={BED_OPTION_PALETTE_CLASS}
              style={paletteStyle}
              role="dialog"
              aria-label={`${bedName} type options`}
            >
              <PaletteSegmentedToggle
                ariaLabel={`${bedName} orientation`}
                value={orientation}
                options={WALL_BED_ORIENTATION_OPTIONS}
                onChange={onOrientationChange}
              />

              <div className={BED_OPTION_GRID_CLASS}>
                {VERTICAL_WALL_BED_SIZE_OPTIONS.map((option) => {
                  const isSelected = option.id === size;
                  const isAvailable = sizeAvailability[option.id];
                  const thumbnailUrl = currentThumbnails[option.label];

                  return (
                    <button
                      key={option.id}
                      className={`${BED_OPTION_BUTTON_CLASS} ${
                        !isAvailable
                          ? "cursor-not-allowed opacity-55"
                          : isSelected
                            ? "bg-[#dfe8dc]"
                            : "hover:bg-[#eef3eb]"
                      }`}
                      type="button"
                      aria-disabled={!isAvailable}
                      aria-pressed={isSelected}
                      disabled={!isAvailable}
                      onClick={() => {
                        if (!isAvailable) {
                          return;
                        }

                        onSizeChange(option.id);
                        setIsOpen(false);
                      }}
                    >
                      <span
                        className={BED_OPTION_THUMBNAIL_CLASS}
                        style={createThumbnailPreviewStyle(thumbnailUrl)}
                        aria-hidden="true"
                      />
                      <span className={BED_OPTION_LABEL_CLASS}>
                        {option.label}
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
  return (
    <PaletteSegmentedToggle
      ariaLabel="Cabinet position"
      value={value}
      options={WALL_BED_CABINET_PLACEMENT_OPTIONS}
      onChange={onChange}
    />
  );
}

type AddCabinetDropdownProps = {
  bedName: string;
  thumbnails: WallBedThumbnailGroups["cabinets"];
};

function AddCabinetDropdown({
  bedName,
  thumbnails,
}: AddCabinetDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [cabinetPlacement, setCabinetPlacement] =
    useState<CabinetPlacement>("left");
  const [selectedCabinetId, setSelectedCabinetId] = useState<CabinetOptionId>(
    WALL_BED_CABINET_OPTIONS[0].id,
  );
  const currentThumbnails = thumbnails[cabinetPlacement] ?? {};

  return (
    <div
      className="relative col-start-1 row-start-3 min-w-0"
      onBlur={(event) => {
        const nextFocus = event.relatedTarget;

        if (!(nextFocus instanceof Node) || !event.currentTarget.contains(nextFocus)) {
          setIsOpen(false);
        }
      }}
    >
      <button
        className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#ccd9c8] bg-[#fdfcf8] px-4 font-sans text-sm font-bold text-[#30483b] transition-colors hover:bg-[#eef3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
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
          className="absolute inset-x-[-2rem] top-[calc(100%+0.45rem)] z-40 rounded-[1.35rem] border border-[#ccd9c8] bg-[#fdfcf8] p-3"
          role="dialog"
          aria-label={`${bedName} cabinet options`}
        >
          <CabinetPlacementToggle
            value={cabinetPlacement}
            onChange={setCabinetPlacement}
          />

          <div className="mt-3 grid grid-cols-3 gap-2">
            {WALL_BED_CABINET_OPTIONS.map((option) => {
              const isSelected = option.id === selectedCabinetId;
              const thumbnailUrl = currentThumbnails[option.label];

              return (
                <button
                  key={option.id}
                  className={`min-w-0 rounded-xl p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                    isSelected ? "bg-[#dfe8dc]" : "hover:bg-[#eef3eb]"
                  }`}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCabinetId(option.id)}
                >
                  <span
                    className="block aspect-square w-full rounded-lg border border-[#c4d0bc] bg-white"
                    style={createThumbnailPreviewStyle(thumbnailUrl)}
                    aria-hidden="true"
                  />
                  <span className="mt-1.5 block break-words text-center font-sans text-[0.64rem] font-bold leading-tight text-[#30483b]">
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

type BedControlCardProps = {
  bed: WallBedConfig;
  offsetError: string;
  offsetInputValue: string;
  onOffsetInputBlur: (bedId: number) => void;
  onOffsetInputChange: (bedId: number, value: string) => void;
  onOffsetStep: (bedId: number, direction: number) => void;
  onOrientationChange: (bedId: number, orientation: BedOrientation) => void;
  onRemove: (bedId: number) => void;
  onSizeChange: (bedId: number, size: VerticalWallBedSize) => void;
  sizeAvailability: Record<VerticalWallBedSize, boolean>;
  thumbnails: WallBedThumbnailGroups;
  useStackedLayout: boolean;
};

function BedControlCard({
  bed,
  offsetError,
  offsetInputValue,
  onOffsetInputBlur,
  onOffsetInputChange,
  onOffsetStep,
  onOrientationChange,
  onRemove,
  onSizeChange,
  sizeAvailability,
  thumbnails,
  useStackedLayout,
}: BedControlCardProps) {
  const offsetInputId = `bed-${bed.id}-offset-input`;

  return (
    <article className="relative grid min-h-[9rem] w-full grid-cols-1 grid-rows-[auto_minmax(4.75rem,1fr)_auto] items-start gap-y-2 rounded-[1.65rem] border border-[#d4decf] bg-[#f7f5ef] px-3 py-4 shadow-[0_8px_18px_rgba(48,72,59,0.08)] sm:min-h-[9.25rem] sm:px-4 lg:px-[2.125rem]">
      <button
        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full border border-[#d6ddd1] bg-[#fdfcf8] text-[#6d5f58] transition-colors hover:border-[#c8b6ad] hover:bg-[#f3e9e3] hover:text-[#8c4b3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        type="button"
        aria-label={`Remove ${bed.name}`}
        onClick={() => onRemove(bed.id)}
      >
        <CloseIcon />
      </button>

      <div className="col-start-1 row-start-1 flex items-center justify-center font-sans text-[0.95rem] font-bold leading-tight text-[#22352b]">
        <span>{bed.name}</span>
      </div>

      <div
        className={`relative z-20 col-start-1 row-start-2 grid w-full self-center gap-2.5 ${
          useStackedLayout
            ? "grid-cols-1"
            : "grid-cols-[minmax(8.75rem,1fr)_minmax(8.75rem,1fr)]"
        }`}
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={BED_PARAMETER_LABEL_CLASS}>Type</span>
          <WallBedTypeDropdown
            bedName={bed.name}
            orientation={bed.orientation}
            size={bed.size}
            sizeAvailability={sizeAvailability}
            thumbnails={thumbnails.types}
            useStackedLayout={useStackedLayout}
            onOrientationChange={(orientation) =>
              onOrientationChange(bed.id, orientation)
            }
            onSizeChange={(size) => onSizeChange(bed.id, size)}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label className={BED_PARAMETER_LABEL_CLASS} htmlFor={offsetInputId}>
            Distance
          </label>
          <span
            className={`flex h-11 items-center gap-1 rounded-full border bg-[#fdfcf8] px-1.5 transition-colors sm:gap-1.5 ${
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
              ariaLabel={`${bed.name} position in centimeters from the left wall`}
              isInvalid={Boolean(offsetError)}
              onBlur={() => onOffsetInputBlur(bed.id)}
              onChange={(value) => onOffsetInputChange(bed.id, value)}
            />
            <span className="shrink-0 rounded-full bg-[#eaf0e6] px-2 py-0.5 font-sans text-[0.64rem] font-semibold text-[#405a49] sm:px-2.5 sm:py-1 sm:text-[0.7rem]">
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
            ? "col-start-1 row-start-2 self-end px-2 font-sans text-[0.65rem] font-semibold leading-none text-[#9a463a]"
            : "sr-only"
        }
        aria-live="polite"
      >
        {offsetError}
      </span>

      <AddCabinetDropdown
        bedName={bed.name}
        thumbnails={thumbnails.cabinets}
      />
    </article>
  );
}

type BedControlsProps = {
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
  roomWidth: number;
  thumbnails: WallBedThumbnailGroups;
  useStackedLayout: boolean;
};

function BedControls({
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
  roomWidth,
  thumbnails,
  useStackedLayout,
}: BedControlsProps) {
  return (
    <section className="flex w-full max-w-[32rem] flex-col gap-3 lg:max-w-[36rem]">
      <div className="flex flex-col gap-3">
        {beds.map((bed) => (
          <BedControlCard
            key={bed.id}
            bed={bed}
            offsetError={getOffsetError(bed.id)}
            offsetInputValue={getOffsetInputValue(bed)}
            onOffsetInputBlur={onOffsetInputBlur}
            onOffsetInputChange={onOffsetInputChange}
            onOffsetStep={onOffsetStep}
            onOrientationChange={onOrientationChange}
            onRemove={onRemove}
            onSizeChange={onSizeChange}
            sizeAvailability={getBedSizeAvailability(beds, bed, roomWidth)}
            thumbnails={thumbnails}
            useStackedLayout={useStackedLayout}
          />
        ))}
      </div>

      <button
        className={`h-12 w-full rounded-full border px-4 font-sans text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
          canAddBed
            ? "border-[#ccd9c8] bg-[#fdfcf8] text-[#30483b] shadow-[0_8px_18px_rgba(48,72,59,0.05)] hover:bg-[#eef3eb]"
            : "cursor-not-allowed border-[#e1e4dc] bg-[#efede7] text-[#9aa394]"
        }`}
        type="button"
        aria-disabled={!canAddBed}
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

type PricePaySectionProps = {
  beds: WallBedConfig[];
};

function PricePaySection({ beds }: PricePaySectionProps) {
  const reviewRootRef = useRef<HTMLDivElement>(null);
  const reviewButtonRef = useRef<HTMLButtonElement>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const orderReview = useMemo(() => createOrderReviewSummary(beds), [beds]);

  useEffect(() => {
    if (!isReviewOpen) {
      return;
    }

    const closeIfOutside = (event: PointerEvent | FocusEvent) => {
      const target = event.target;

      if (
        target instanceof Node &&
        !reviewRootRef.current?.contains(target)
      ) {
        setIsReviewOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsReviewOpen(false);
        reviewButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeIfOutside);
    document.addEventListener("focusin", closeIfOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeIfOutside);
      document.removeEventListener("focusin", closeIfOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isReviewOpen]);

  return (
    <section
      className="w-full shrink-0 px-5 pt-3 sm:px-8"
      aria-label="Price and payment"
    >
      <div className="mx-auto flex w-full max-w-[32rem] flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-[#d8e2d4] pt-4 lg:max-w-[36rem]">
        <div className="min-w-0">
          <span className="block truncate font-sans text-xl font-bold leading-none text-[#22352b] sm:text-2xl">
            {formatKwdPrice(orderReview.totalKwd)}
          </span>
          <span className="mt-1 block font-sans text-xs font-semibold leading-tight text-[#6b7a6b]">
            Includes delivery + installation
          </span>
        </div>
        <div
          ref={reviewRootRef}
          className="relative ml-auto flex shrink-0 items-center justify-end gap-3"
        >
          <button
            ref={reviewButtonRef}
            className="flex h-10 cursor-pointer items-center gap-1.5 px-1 font-sans text-sm font-bold text-[#30483b] transition-colors hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8]"
            type="button"
            aria-controls={isReviewOpen ? "wall-bed-order-review" : undefined}
            aria-expanded={isReviewOpen}
            aria-haspopup="dialog"
            onClick={() => setIsReviewOpen((currentIsOpen) => !currentIsOpen)}
          >
            <span>Review order</span>
            <span className="text-[#6d7d6f]">
              <ChevronIcon
                className="h-3.5 w-3.5"
                direction={isReviewOpen ? "down" : "up"}
              />
            </span>
          </button>

          {isReviewOpen ? (
            <div
              id="wall-bed-order-review"
              className="absolute bottom-[calc(100%+0.65rem)] right-0 z-[1200] w-[min(20rem,calc(100vw-2rem))] rounded-[1.15rem] border border-[#ccd9c8] bg-[#fdfcf8] p-3 shadow-[0_18px_42px_rgba(48,72,59,0.18)]"
              role="dialog"
              aria-label="Order review"
            >
              <div className="max-h-[min(18rem,55svh)] overflow-y-auto pr-1 [scrollbar-color:#a9b8a1_transparent] [scrollbar-width:thin]">
                {orderReview.bedItems.length > 0 ? (
                  orderReview.bedItems.map((item) => (
                    <div
                      key={item.id}
                      className="border-t border-[#d8e2d4] px-1 py-2 first:border-t-0 first:pt-0"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate font-sans text-sm font-bold leading-tight text-[#22352b]">
                            {item.name}
                          </span>
                          <span className="mt-0.5 block truncate font-sans text-[0.72rem] font-semibold leading-tight text-[#6b7a6b]">
                            {item.description}
                          </span>
                        </span>
                        <span className="shrink-0 font-sans text-sm font-bold text-[#30483b]">
                          {formatKwdPrice(item.basePriceKwd)}
                        </span>
                      </div>

                      {item.childItems.length > 0 ? (
                        <div className="mt-2 space-y-1 border-l border-[#d8e2d4] pl-3">
                          {item.childItems.map((childItem) => (
                            <div
                              key={childItem.id}
                              className="flex items-start justify-between gap-3 font-sans text-xs font-semibold text-[#596d60]"
                            >
                              <span className="min-w-0 truncate">
                                {childItem.label}
                              </span>
                              <span className="shrink-0">
                                {formatKwdPrice(childItem.priceKwd)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))
                ) : (
                  <p className="px-1 py-3 font-sans text-sm font-semibold text-[#6b7a6b]">
                    No beds selected
                  </p>
                )}
              </div>

              <div className="mt-2 flex items-center justify-between gap-4 border-t border-[#d8e2d4] px-1 pt-3 font-sans text-sm font-bold text-[#22352b]">
                <span>Total</span>
                <span>{formatKwdPrice(orderReview.totalKwd)}</span>
              </div>
            </div>
          ) : null}

          <button
            className="h-12 shrink-0 cursor-pointer rounded-full bg-[#30483b] px-8 font-sans text-base font-bold text-[#fdfcf8] transition-colors hover:bg-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8]"
            type="button"
            onClick={() => setIsReviewOpen(false)}
          >
            Order
          </button>
        </div>
      </div>
    </section>
  );
}

export function VerticalWallBedShowcase() {
  const { isOpen, open, close } = useVerticalWallBedControls();
  const parameterPanelRef = useRef<HTMLDivElement>(null);
  const parameterDragScrollRef = useRef<ParameterDragScrollState | null>(null);
  const [beds, setBeds] = useState<WallBedConfig[]>(() => [createDefaultBed(1)]);
  const [bedTextures, setBedTextures] = useState<BedTextureOption[]>([
    DEFAULT_BED_TEXTURE_OPTION,
  ]);
  const [wallBedThumbnails, setWallBedThumbnails] =
    useState<WallBedThumbnailGroups>(() => createEmptyWallBedThumbnailGroups());
  const [offsetInputErrors, setOffsetInputErrors] = useState<
    Record<number, string>
  >({});
  const [offsetInputValues, setOffsetInputValues] = useState<
    Record<number, string>
  >({});
  const [showMeasurements, setShowMeasurements] = useState(true);
  const [isTopCornerViewActive, setIsTopCornerViewActive] = useState(false);
  const [isParameterDragScrolling, setIsParameterDragScrolling] =
    useState(false);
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

    async function loadWallBedThumbnails() {
      try {
        const response = await fetch(WALL_BED_THUMBNAILS_ENDPOINT, {
          cache: "no-store",
        });

        if (!response.ok) {
          return;
        }

        const thumbnails = parseWallBedThumbnailGroups(await response.json());

        if (isMounted) {
          setWallBedThumbnails(thumbnails);
        }
      } catch {
        // Placeholder swatches stay white when thumbnail discovery fails.
      }
    }

    void loadWallBedThumbnails();

    return () => {
      isMounted = false;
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
  const startParameterDragScroll = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (
        event.button !== 0 ||
        event.pointerType === "touch" ||
        shouldIgnoreParameterDragScroll(event.target)
      ) {
        return;
      }

      parameterDragScrollRef.current = {
        pointerId: event.pointerId,
        scrollTop: event.currentTarget.scrollTop,
        startY: event.clientY,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsParameterDragScrolling(true);
    },
    [],
  );
  const moveParameterDragScroll = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const dragScroll = parameterDragScrollRef.current;

      if (!dragScroll || dragScroll.pointerId !== event.pointerId) {
        return;
      }

      const deltaY = event.clientY - dragScroll.startY;

      if (Math.abs(deltaY) > 1) {
        event.preventDefault();
      }

      event.currentTarget.scrollTop = dragScroll.scrollTop - deltaY;
    },
    [],
  );
  const endParameterDragScroll = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const dragScroll = parameterDragScrollRef.current;

      if (!dragScroll || dragScroll.pointerId !== event.pointerId) {
        return;
      }

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      parameterDragScrollRef.current = null;
      setIsParameterDragScrolling(false);
    },
    [],
  );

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
          {beds.map((bed, index) => {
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
                  showExtendedMeasurements={beds.length === 1 || index === 0}
                  showMeasurements={showMeasurements}
                  woodTextureUrl={bed.textureUrl}
                />
              </group>
            );
          })}
        </WallBedScene>
      </section>

      <aside className="flex min-h-0 w-full min-w-0 flex-1 lg:mt-0 lg:self-stretch lg:items-start lg:justify-center lg:pt-4">
        <div className="mx-auto flex h-full min-h-0 w-full max-w-[38rem] flex-col pt-4 sm:pt-8 lg:mx-0 lg:max-h-[calc(100svh-2rem)] lg:max-w-[42rem]">
          <div
            ref={parameterPanelRef}
            className={`flex min-h-0 w-full flex-1 touch-pan-y flex-col items-center gap-5 overflow-y-auto overscroll-contain px-5 pb-5 [scrollbar-color:#a9b8a1_transparent] [scrollbar-gutter:stable] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#b7c5ad] [&::-webkit-scrollbar-thumb:hover]:bg-[#9dad91] sm:px-8 ${
              isParameterDragScrolling
                ? "cursor-grabbing select-none"
                : "cursor-grab"
            }`}
            onLostPointerCapture={endParameterDragScroll}
            onPointerCancel={endParameterDragScroll}
            onPointerDown={startParameterDragScroll}
            onPointerMove={moveParameterDragScroll}
            onPointerUp={endParameterDragScroll}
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
              <MeasurementAndTextureControls
                bedTextures={bedTextures}
                beds={beds}
                isMeasurementsChecked={showMeasurements}
                onMeasurementChange={setShowMeasurements}
                onTextureChange={updateBedTexture}
              />
            </section>

            <BedControls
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
              roomWidth={safeRoomDimensions.width}
              thumbnails={wallBedThumbnails}
              useStackedLayout={useStackedParameterControls}
            />
          </div>

          <PricePaySection beds={beds} />
        </div>
      </aside>
    </div>
  );
}
