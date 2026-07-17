"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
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
  HORIZONTAL_WALL_BED_DIMENSIONS_BY_SIZE,
  HorizontalWallBed,
  type HorizontalWallBedDimensions,
} from "../horizontal-wall-bed";
import {
  DEFAULT_VERTICAL_WALL_BED_SIZE,
  HORIZONTAL_OVERBED_CABINET_OPTIONS,
  SIMPLE_HORIZONTAL_OVERBED_SHELF_OPTIONS,
  SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS,
  TOP_WALL_BED_CABINET_OPTION,
  VERTICAL_WALL_BED_ASSETS,
  VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE,
  VERTICAL_WALL_BED_SIZE_OPTIONS,
  VERTICAL_TOP_WALL_BED_CABINET_LABEL,
  WALL_BED_CABINET_OPTIONS,
  WALL_BED_ORIENTATION_OPTIONS,
  isSimpleHorizontalOverbedShelfType,
  type WallBedCabinetPlacement,
  type WallBedOrientation,
  type HorizontalOverbedCabinetType,
  type SimpleHorizontalOverbedShelfType,
  type SimpleVerticalSideAccessoryType,
  type VerticalWallBedDimensions,
  type VerticalWallBedSize,
} from "./constants";
import {
  CABINET_ONE_HEIGHT,
  CABINET_TOP_LEVEL,
  Cabinet,
  getCabinetDoorCount,
  getSimpleOverbedShelfTopY,
  OverbedShelf,
  SideShelf,
  SIMPLE_VERTICAL_SIDE_SHELF_BED_GAP,
  SIMPLE_VERTICAL_SIDE_SHELF_WIDTH_RATIO,
  SIMPLE_VERTICAL_WALL_HANGER_BED_GAP,
  SIMPLE_VERTICAL_WALL_HANGER_WIDTH,
  TopCabinet,
  VERTICAL_TOP_CABINET_HEIGHT,
  type CabinetDoorStyle,
  type CabinetVariant,
  type VerticalWallBedAddOn,
} from "./add-ons";
import {
  decodeSceneCode,
  encodeSceneCode,
  type SceneCodeAttachment,
  type SceneCodeBedGroup,
  type SceneCodeMode,
  type SceneCodeStandaloneCabinetGroup,
  type SceneCodeState,
} from "./scene-code";
import { useVerticalWallBedControls } from "./use-vertical-wall-bed";
import { VerticalWallBed } from "./VerticalWallBed";

const CABINET_BACK_WALL_GAP = WALL_BED_SCENE_LAYOUT.floorRailDepth;
const BED_WALL_END_CLEARANCE = WALL_BED_SCENE_LAYOUT.floorRailDepth;
const BED_ROOM_PROJECTION_CLEARANCE = 0.05;
const OPEN_CLOSE_BUTTON_CLASS =
  "relative z-10 rounded-full text-center transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const ROOM_DIMENSION_LABEL_CLASS =
  "row-start-1 mb-1 h-3.5 w-full whitespace-nowrap text-center font-sans text-[0.6rem] font-semibold leading-none text-[#596d60] desktop-landscape:h-4 desktop-landscape:text-[0.68rem]";
const BED_CONTROL_FIELD_CLASS =
  "flex h-11 min-w-0 w-full items-center justify-between rounded-full border border-[#ccd9c8] bg-[#fdfcf8] px-2 font-sans text-[0.82rem] font-bold text-[#30483b] outline-none transition-colors hover:bg-[#f8faf5] focus:border-[#8ca084] focus:ring-2 focus:ring-[#dfe8dc] sm:px-3";
const BED_PARAMETER_LABEL_CLASS =
  "block min-w-0 whitespace-nowrap text-center font-sans text-[clamp(0.58rem,3vw,0.72rem)] font-bold leading-tight text-[#596d60] sm:text-xs";
const BED_CARD_TITLE_CLASS =
  "font-sans text-[0.95rem] font-bold leading-tight text-[#22352b]";
const CABINET_CARD_TITLE_CLASS =
  "font-sans text-[0.9rem] font-bold leading-tight text-[#22352b]";
const BED_CARD_TITLE_MAX_FONT_SIZE_PX = 15.2;
const CABINET_CARD_TITLE_MAX_FONT_SIZE_PX = 14.4;
const ROOM_DIMENSIONS_TITLE_MAX_FONT_SIZE_PX = 22;
const MOBILE_PRICE_VALUE_MAX_FONT_SIZE_PX = 20;
const BED_OPTION_PALETTE_CLASS =
  "absolute top-[calc(100%+0.45rem)] z-[1100] max-h-[26rem] overflow-y-auto rounded-[1.35rem] border border-[#ccd9c8] bg-[#fdfcf8] p-3 shadow-[0_18px_40px_rgba(48,72,59,0.16)] [scrollbar-color:#b0b0b0_transparent] [scrollbar-width:thin]";
const PILL_LABEL_MAX_FONT_SIZE_PX = 13.12;
const PILL_LABEL_MIN_FONT_SIZE_PX = 8.5;
const BED_TYPE_PILL_LABEL_MAX_FONT_SIZE_PX = 12;
const MOBILE_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX = 10.88;
const COMPACT_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX = 11.5;
const OFFSET_INPUT_MAX_FONT_SIZE_PX = 16;
const OFFSET_INPUT_MIN_FONT_SIZE_PX = 9;
const ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX = 16;
const ROOM_DIMENSION_VALUE_MIN_FONT_SIZE_PX = 8;
const ROOM_DIMENSION_UNIT_FONT_RATIO = 0.65;
const ROOM_DIMENSION_VALUE_UNIT_GAP_PX = 4;
const BED_ROOM_CLEARANCE = 0.12;
const TOP_CABINET_CEILING_CLEARANCE = 0.05;
const OPEN_BED_CAMERA_FOREGROUND_CLEARANCE = 0.22;
const OPEN_BED_CAMERA_VERTICAL_CLEARANCE = 0.1;
const BED_FOOTPRINT_CLEARANCE = 0.04;
const SIDE_CABINET_DOOR_CLEARANCE = 0.05;
const OFFSET_STEP_CM = 5;
const CABINET_ONE_DEFAULT_WIDTH_CM = 30;
const HANGER_CABINET_DEFAULT_WIDTH_CM = 50;
const DEFAULT_ROOM_WIDTH_METERS = 3.2;
const CABINET_ONE_WIDTH_OPTIONS_CM = [
  30, 40, 50, 60, 70, 80, 90, 100,
] as const;
const HANGER_CABINET_WIDTH_OPTIONS_CM = [50, 100] as const;
const TALL_SIDE_CABINET_COMPARTMENT_COUNT = 5;
const STANDALONE_CABINET_DEPTH_METERS = 0.5;
const STANDALONE_CABINET_NORMAL_HEIGHT_METERS = 2;
const STANDALONE_CABINET_TALL_HEIGHT_METERS = 2.4;
const SHORT_SIDE_CABINET_COMPARTMENT_COUNT_BY_SIZE = {
  single: 2,
  twin: 3,
  queen: 4,
  simple: 3,
} satisfies Record<VerticalWallBedSize, number>;
const OFFSET_CENTER_PRECISION = 0.001;
const BED_INTERVAL_EPSILON = 0.0001;
const ROOM_DIMENSION_MAX_METERS = 10;
const ROOM_LAYOUT_MAX_CENTER_CANDIDATES = 18;
const ROOM_LAYOUT_CENTER_FRACTIONS = [
  0,
  0.125,
  0.25,
  0.375,
  0.5,
  0.625,
  0.75,
  0.875,
  1,
] as const;
const FLOATING_DROPDOWN_VIEWPORT_PADDING_PX = 12;
const OPEN_DROPDOWN_SCROLL_PADDING_PX = 12;
const TEXTURE_PALETTE_PREFERRED_MAX_HEIGHT_PX = 352;
const PARAMETER_DRAG_SCROLL_IGNORE_SELECTOR =
  'a, button, input, label, select, textarea, [contenteditable="true"], [role="button"], [role="option"]';
const MOBILE_CANVAS_DEFAULT_HEIGHT_PERCENT = 40;
const MOBILE_CANVAS_MIN_HEIGHT_PERCENT = 25;
const MOBILE_CANVAS_MAX_HEIGHT_PERCENT = 65;
const MOBILE_CANVAS_KEYBOARD_STEP_PERCENT = 2;
const WALL_BED_BASE_PRICE_BY_SIZE_KWD = {
  single: 225,
  twin: 275,
  queen: 330,
  simple: 70,
} satisfies Record<VerticalWallBedSize, number>;

type BedOrientation = WallBedOrientation;
type WallBedDimensions =
  | HorizontalWallBedDimensions
  | VerticalWallBedDimensions;
type BedMeasurementMode = "full" | "height" | "width";
type RoomDimensionId = keyof WallBedRoomDimensions;
type RoomDimensionInputValues = Record<RoomDimensionId, string>;
type RoomDimensionMinimums = Record<RoomDimensionId, number>;
type RoomDimensionWarningMessages = Record<RoomDimensionId, string>;
type CabinetPlacement = WallBedCabinetPlacement;
type SideCabinetPlacement = Exclude<CabinetPlacement, "top">;
type CabinetCategory = "side" | "overbed";
type CabinetOptionId = (typeof WALL_BED_CABINET_OPTIONS)[number]["id"];
type SideCabinetHeight = "tall" | "short";
type ConfigurationMode = "beds" | "cabinets" | null;
type StandaloneCabinetHeight = "normal" | "tall";
type StandaloneCabinetDetails = {
  doorStyle: CabinetDoorStyle;
  height: StandaloneCabinetHeight;
  type: CabinetOptionId;
  widthCm: number;
};
type TopCabinetCompartmentCount = 1 | 2 | 3 | 4 | 6 | 7 | 9;
type WallBedSideCabinetConfig = {
  doorStyle: CabinetDoorStyle;
  height: SideCabinetHeight;
  id: number;
  name: string;
  placement: SideCabinetPlacement;
  simpleAccessory?: SimpleVerticalSideAccessoryType;
  type: CabinetVariant;
  widthCm: number;
};
type WallBedTopCabinetConfig = {
  compartmentCount: TopCabinetCompartmentCount;
  doorStyle: CabinetDoorStyle;
  id: number;
  name: string;
  placement: "top";
  type: HorizontalOverbedCabinetType;
};
type WallBedCabinetConfig =
  | WallBedSideCabinetConfig
  | WallBedTopCabinetConfig;
type WallId = "wall-a" | "wall-b" | "wall-c";
type RoomDimensionValidation = {
  isValid: boolean;
  isEmpty: boolean;
  message: string;
  value: number;
};
type WallBedConfig = {
  cabinets: WallBedCabinetConfig[];
  id: number;
  name: string;
  orientation: BedOrientation;
  size: VerticalWallBedSize;
  standaloneCabinet?: StandaloneCabinetDetails;
  offsetCm: number;
  wallId: WallId;
};
type BedType = {
  orientation: BedOrientation;
  size: VerticalWallBedSize;
};
type OrderReviewChildItem = {
  id: string;
  label: string;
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
type BedFootprint = {
  maxX: number;
  maxZ: number;
  minX: number;
  minZ: number;
};
type BedFootprintPart = {
  centerOffset: number;
  clearance?: number;
  projection: number;
  width: number;
};
type CenterRange = {
  max: number;
  min: number;
};
type BedTypeUnavailabilityReason = "not-implemented" | "space";
type BedTypeAvailability = {
  available: boolean;
  unavailableReason: BedTypeUnavailabilityReason | null;
};
type BedSizeAvailability = Record<
  VerticalWallBedSize,
  BedTypeAvailability
>;
type BedSizeAvailabilityByOrientation = Record<
  BedOrientation,
  BedSizeAvailability
>;
type WallAvailability = Record<WallId, boolean>;
type CabinetPlacementAvailability = Record<CabinetPlacement, boolean>;
type SideCabinetPlacementAvailability = Record<
  SideCabinetPlacement,
  boolean
>;
type CabinetPlacementAvailabilityByType = Record<
  CabinetOptionId,
  CabinetPlacementAvailability
>;
type CabinetSwapAvailability = Record<CabinetOptionId, boolean>;
type OverbedSwapAvailability = Record<HorizontalOverbedCabinetType, boolean>;
type NewBedPlacement = {
  beds: WallBedConfig[];
};
type FixedBedPlacement = {
  bed: WallBedConfig;
  beds: WallBedConfig[];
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
type WallBedTransform = {
  position: [number, number, number];
  rotation: [number, number, number];
};

const ROOM_DIMENSION_FIELDS = [
  { id: "width", label: "Width", mobileLabel: "W" },
  { id: "depth", label: "Depth", mobileLabel: "L" },
  { id: "height", label: "Height", mobileLabel: "H" },
] as const satisfies ReadonlyArray<{
  id: RoomDimensionId;
  label: string;
  mobileLabel: string;
}>;
const WALL_OPTIONS = [
  { id: "wall-a", label: "Wall A" },
  { id: "wall-b", label: "Wall B" },
  { id: "wall-c", label: "Wall C" },
] as const satisfies ReadonlyArray<{
  id: WallId;
  label: string;
}>;
const BED_TEXTURES_ENDPOINT = "/api/bed-textures";
const WALL_BED_THUMBNAILS_ENDPOINT = "/api/wall-bed-thumbnails";
const DEFAULT_BED_TEXTURE_OPTION = {
  id: "White wood.png",
  name: "White wood.png",
  url: VERTICAL_WALL_BED_ASSETS.whiteWoodTextureUrl,
} as const satisfies BedTextureOption;
const BED_SIZE_SCORE_BY_SIZE = Object.fromEntries(
  VERTICAL_WALL_BED_SIZE_OPTIONS.map((option) => [option.id, option.widthCm]),
) as Record<VerticalWallBedSize, number>;
const BED_SIZE_OPTION_INDEX_BY_SIZE = Object.fromEntries(
  VERTICAL_WALL_BED_SIZE_OPTIONS.map((option, index) => [option.id, index]),
) as Record<VerticalWallBedSize, number>;
const BED_ORIENTATION_OPTION_INDEX_BY_ORIENTATION = Object.fromEntries(
  WALL_BED_ORIENTATION_OPTIONS.map((option, index) => [option.id, index]),
) as Record<BedOrientation, number>;
const EMPTY_ROOM_MINIMUM_BED_TYPES = [
  { orientation: "vertical", size: "single" },
  { orientation: "horizontal", size: "single" },
] as const satisfies ReadonlyArray<BedType>;

type OpenCloseToggleProps = {
  compact?: boolean;
  isOpen: boolean;
  itemLabel?: "bed" | "door";
  roomy?: boolean;
  open: () => void;
  close: () => void;
};

function OpenCloseToggle({
  compact = false,
  isOpen,
  itemLabel = "bed",
  roomy = false,
  open,
  close,
}: OpenCloseToggleProps) {
  const openLabel = `Open ${itemLabel}`;
  const closeLabel = `Close ${itemLabel}`;

  return (
    <div
      className={`relative grid w-full grid-cols-2 overflow-hidden rounded-full border border-[#d3ddd0] bg-[#fdfcf8] font-sans font-semibold text-[#30483b] ${
        compact
          ? roomy
            ? "h-10 text-[0.78rem]"
            : "h-9 text-[0.72rem]"
          : "h-[clamp(2.15rem,6.5cqw,3.25rem)] text-[clamp(0.68rem,1.8cqw,0.95rem)]"
      }`}
      role="group"
      aria-label={`${itemLabel === "bed" ? "Bed" : "Door"} position`}
    >
      <span
        className={`absolute inset-y-[8%] left-[2%] w-[48%] rounded-full bg-[#30483b] transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        aria-hidden="true"
      />
      <button
        className={`${OPEN_CLOSE_BUTTON_CLASS} flex min-w-0 items-center justify-center ${
          compact
            ? roomy
              ? "px-1.5"
              : "px-1"
            : "px-[clamp(0.5rem,1.5cqw,1rem)]"
        } ${
          isOpen
            ? "text-[#fdfcf8] hover:text-[#fdfcf8]"
            : "text-[#30483b] hover:text-[#22352b]"
        }`}
        type="button"
        aria-label={openLabel}
        aria-pressed={isOpen}
        onClick={open}
      >
        {compact ? (
          <span className="flex min-w-0 flex-1">
            <AdaptivePillLabel
              maxFontSize={
                COMPACT_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX + (roomy ? 1 : 0)
              }
              minFontSize={6.5}
              text={openLabel}
            />
          </span>
        ) : (
          <>
            <span className="flex min-w-0 flex-1 desktop-landscape:hidden">
              <AdaptivePillLabel
                maxFontSize={MOBILE_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX}
                text={openLabel}
              />
            </span>
            <span className="hidden whitespace-nowrap desktop-landscape:inline">
              {openLabel}
            </span>
          </>
        )}
      </button>
      <button
        className={`${OPEN_CLOSE_BUTTON_CLASS} flex min-w-0 items-center justify-center ${
          compact
            ? roomy
              ? "px-1.5"
              : "px-1"
            : "px-[clamp(0.5rem,1.5cqw,1rem)]"
        } ${
          isOpen
            ? "text-[#30483b] hover:text-[#22352b]"
            : "text-[#fdfcf8] hover:text-[#fdfcf8]"
        }`}
        type="button"
        aria-label={closeLabel}
        aria-pressed={!isOpen}
        onClick={close}
      >
        {compact ? (
          <span className="flex min-w-0 flex-1">
            <AdaptivePillLabel
              maxFontSize={
                COMPACT_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX + (roomy ? 1 : 0)
              }
              minFontSize={6.5}
              text={closeLabel}
            />
          </span>
        ) : (
          <>
            <span className="flex min-w-0 flex-1 desktop-landscape:hidden">
              <AdaptivePillLabel
                maxFontSize={MOBILE_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX}
                text={closeLabel}
              />
            </span>
            <span className="hidden whitespace-nowrap desktop-landscape:inline">
              {closeLabel}
            </span>
          </>
        )}
      </button>
    </div>
  );
}

type BedAndDoorControlsProps = {
  areDoorsOpen: boolean;
  closeBed: () => void;
  closeDoors: () => void;
  desktop?: boolean;
  hasCabinetDoors: boolean;
  isBedOpen: boolean;
  openBed: () => void;
  openDoors: () => void;
  showBedControl?: boolean;
};

function BedAndDoorControls({
  areDoorsOpen,
  closeBed,
  closeDoors,
  desktop = false,
  hasCabinetDoors,
  isBedOpen,
  openBed,
  openDoors,
  showBedControl = true,
}: BedAndDoorControlsProps) {
  const hasMultipleControls = hasCabinetDoors && showBedControl;
  const toggleWidthClassName = hasMultipleControls
    ? desktop
      ? "w-[48%] max-w-[10.5rem] shrink-0"
      : "w-[48%] max-w-[9.5rem] shrink-0"
    : "w-[clamp(9.75rem,27cqw,13.75rem)] shrink-0";

  return (
    <div
      className={`flex items-center gap-1.5 sm:gap-2 ${
        hasMultipleControls
          ? "w-full justify-between"
          : "w-auto justify-center"
      }`}
    >
      {hasCabinetDoors ? (
        <div className={toggleWidthClassName}>
          <OpenCloseToggle
            compact
            isOpen={areDoorsOpen}
            itemLabel="door"
            roomy={desktop}
            open={openDoors}
            close={closeDoors}
          />
        </div>
      ) : null}
      {showBedControl ? (
        <div className={toggleWidthClassName}>
          <OpenCloseToggle
            compact={hasCabinetDoors}
            isOpen={isBedOpen}
            roomy={desktop && hasCabinetDoors}
            open={openBed}
            close={closeBed}
          />
        </div>
      ) : null}
    </div>
  );
}

type SceneVisibilityToggleProps = {
  compactOnMobile?: boolean;
  isChecked: boolean;
  label: string;
  onChange: (isChecked: boolean) => void;
};

function SceneVisibilityToggle({
  compactOnMobile = false,
  isChecked,
  label,
  onChange,
}: SceneVisibilityToggleProps) {
  return (
    <label
      className={`inline-flex w-fit shrink-0 cursor-pointer items-center gap-2 font-sans font-semibold text-[#30483b] ${
        compactOnMobile
          ? "text-[0.8125rem] desktop-landscape:text-sm"
          : "text-sm"
      }`}
    >
      <input
        checked={isChecked}
        className="h-4 w-4 accent-[#8ca084]"
        type="checkbox"
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <span className="underline decoration-1 decoration-[#aebaaa] underline-offset-2">
        {label}
      </span>
    </label>
  );
}

type SceneVisibilityControlsProps = {
  isMeasurementsChecked: boolean;
  isNamesChecked: boolean;
  onMeasurementChange: (isChecked: boolean) => void;
  onNamesChange: (isChecked: boolean) => void;
};
type MobileCanvasResizeState = {
  pointerId: number;
  startHeightPercent: number;
  startY: number;
  viewportHeight: number;
};

function SceneVisibilityControls({
  isMeasurementsChecked,
  isNamesChecked,
  onMeasurementChange,
  onNamesChange,
}: SceneVisibilityControlsProps) {
  return (
    <div className="flex w-full max-w-[32rem] items-center justify-between gap-3 px-1 desktop-landscape:max-w-[36rem] desktop-landscape:gap-4">
      <SceneVisibilityToggle
        compactOnMobile
        isChecked={isMeasurementsChecked}
        label="Show measurements"
        onChange={onMeasurementChange}
      />
      <SceneVisibilityToggle
        compactOnMobile
        isChecked={isNamesChecked}
        label="Show names"
        onChange={onNamesChange}
      />
    </div>
  );
}

type MobileCanvasResizeHandleProps = {
  canvasHeightPercent: number;
  onCanvasHeightChange: (heightPercent: number) => void;
};

function clampMobileCanvasHeightPercent(heightPercent: number) {
  return Math.min(
    MOBILE_CANVAS_MAX_HEIGHT_PERCENT,
    Math.max(MOBILE_CANVAS_MIN_HEIGHT_PERCENT, heightPercent),
  );
}

function MobileCanvasResizeHandle({
  canvasHeightPercent,
  onCanvasHeightChange,
}: MobileCanvasResizeHandleProps) {
  const resizeStateRef = useRef<MobileCanvasResizeState | null>(null);
  const [isResizing, setIsResizing] = useState(false);

  const startResize = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }

      resizeStateRef.current = {
        pointerId: event.pointerId,
        startHeightPercent: canvasHeightPercent,
        startY: event.clientY,
        viewportHeight: Math.max(
          1,
          window.visualViewport?.height ?? window.innerHeight,
        ),
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsResizing(true);
      event.preventDefault();
    },
    [canvasHeightPercent],
  );
  const moveResize = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const resizeState = resizeStateRef.current;

      if (!resizeState || resizeState.pointerId !== event.pointerId) {
        return;
      }

      const deltaPercent =
        ((event.clientY - resizeState.startY) / resizeState.viewportHeight) *
        100;

      onCanvasHeightChange(
        clampMobileCanvasHeightPercent(
          resizeState.startHeightPercent + deltaPercent,
        ),
      );
      event.preventDefault();
    },
    [onCanvasHeightChange],
  );
  const endResize = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const resizeState = resizeStateRef.current;

      if (!resizeState || resizeState.pointerId !== event.pointerId) {
        return;
      }

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      resizeStateRef.current = null;
      setIsResizing(false);
    },
    [],
  );
  const resizeWithKeyboard = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      let nextHeightPercent: number | null = null;

      if (event.key === "ArrowUp") {
        nextHeightPercent =
          canvasHeightPercent - MOBILE_CANVAS_KEYBOARD_STEP_PERCENT;
      } else if (event.key === "ArrowDown") {
        nextHeightPercent =
          canvasHeightPercent + MOBILE_CANVAS_KEYBOARD_STEP_PERCENT;
      } else if (event.key === "Home") {
        nextHeightPercent = MOBILE_CANVAS_MIN_HEIGHT_PERCENT;
      } else if (event.key === "End") {
        nextHeightPercent = MOBILE_CANVAS_MAX_HEIGHT_PERCENT;
      }

      if (nextHeightPercent === null) {
        return;
      }

      event.preventDefault();
      onCanvasHeightChange(
        clampMobileCanvasHeightPercent(nextHeightPercent),
      );
    },
    [canvasHeightPercent, onCanvasHeightChange],
  );

  return (
    <div
      className="relative flex h-6 shrink-0 touch-none select-none items-center justify-center outline-none desktop-landscape:hidden sm:h-8"
      role="separator"
      aria-label="Resize 3D viewer and control panel"
      aria-orientation="horizontal"
      aria-valuemax={MOBILE_CANVAS_MAX_HEIGHT_PERCENT}
      aria-valuemin={MOBILE_CANVAS_MIN_HEIGHT_PERCENT}
      aria-valuenow={Math.round(canvasHeightPercent)}
      tabIndex={0}
      title="Drag to resize the 3D viewer"
      onKeyDown={resizeWithKeyboard}
      onLostPointerCapture={endResize}
      onPointerCancel={endResize}
      onPointerDown={startResize}
      onPointerMove={moveResize}
      onPointerUp={endResize}
    >
      <span
        className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center gap-10"
        aria-hidden="true"
      >
        <span
          className={`h-px flex-1 transition-colors ${
            isResizing ? "bg-[#8ca084]" : "bg-[#ccd9c8]"
          }`}
        />
        <span
          className={`h-px flex-1 transition-colors ${
            isResizing ? "bg-[#8ca084]" : "bg-[#ccd9c8]"
          }`}
        />
      </span>
      <span
        className={`relative z-10 flex h-6 w-6 cursor-row-resize items-center justify-center transition-colors ${
          isResizing ? "text-[#30483b]" : "text-[#405a49]"
        }`}
        aria-hidden="true"
      >
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m8 8 4-4 4 4" />
          <path d="m8 16 4 4 4-4" />
        </svg>
      </span>
    </div>
  );
}

function formatRoomDimensionInputValue(value: number) {
  const centimeters = value * 100;

  return Number.isInteger(centimeters)
    ? String(centimeters)
    : String(Number(centimeters.toFixed(1)));
}

function normalizeRoomDimensionMeters(value: number) {
  return Math.round(value * 1_000) / 1_000;
}

function formatMinimumRoomDimension(value: number) {
  return `${formatRoomDimensionInputValue(value)} cm`;
}

function createRoomDimensionMinimumMessage(value: number) {
  return `Needs at least ${formatMinimumRoomDimension(value)}.`;
}

function createRoomDimensionMaximumMessage(value: number) {
  return `Maximum ${formatMinimumRoomDimension(value)}.`;
}

function roundRoomDimensionMinimum(value: number) {
  return Math.ceil(value * 100) / 100;
}

function roundOffsetCentimeters(value: number) {
  return Number(value.toFixed(1));
}

function formatOffsetCentimeters(value: number) {
  return String(Math.round(value));
}

function formatTextureDisplayName(filename: string) {
  return filename.replace(/\.[^/.]+$/, "");
}

function createBedTextureUrl(textureId: string) {
  return `${VERTICAL_WALL_BED_ASSETS.bedTextureFolderUrl}/${encodeURIComponent(
    textureId,
  )}`;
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

function getWallLabel(wallId: WallId) {
  return WALL_OPTIONS.find((option) => option.id === wallId)?.label ?? wallId;
}

function getWallBedBasePriceKwd(bed: WallBedConfig) {
  if (bed.standaloneCabinet) {
    return 0;
  }

  return WALL_BED_BASE_PRICE_BY_SIZE_KWD[bed.size];
}

function createOrderReviewBedItem(bed: WallBedConfig): OrderReviewBedItem {
  const childItems = bed.cabinets.map((cabinet) => ({
    id: `cabinet-${cabinet.id}`,
    label: cabinet.name,
  })) satisfies OrderReviewChildItem[];
  const basePriceKwd = getWallBedBasePriceKwd(bed);
  const description = bed.standaloneCabinet
    ? `${getWallLabel(bed.wallId)} - ${getCabinetLabel(
        bed.standaloneCabinet.type,
      )}, ${bed.standaloneCabinet.height === "tall" ? "240" : "200"} cm high`
    : `${getWallLabel(bed.wallId)} - ${getOrientationLabel(
        bed.orientation,
      )} ${getSizeLabel(bed.size)}`;

  return {
    id: `${bed.standaloneCabinet ? "cabinet" : "bed"}-${bed.id}`,
    name: bed.name,
    description,
    basePriceKwd,
    childItems,
    subtotalKwd: basePriceKwd,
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

function getNearestVerticalScrollContainer(element: HTMLElement) {
  let parent = element.parentElement;

  while (parent) {
    const overflowY = window.getComputedStyle(parent).overflowY;

    if (
      overflowY === "auto" ||
      overflowY === "scroll" ||
      overflowY === "overlay"
    ) {
      return parent;
    }

    parent = parent.parentElement;
  }

  return null;
}

function smoothlyScrollContainerBy(
  scrollContainer: HTMLElement,
  scrollDistance: number,
) {
  const currentScrollTop = scrollContainer.scrollTop;

  // Cancel any completed or interrupted native smooth-scroll operation so a
  // repeated dropdown opening always starts a fresh animation.
  scrollContainer.scrollTo({
    behavior: "auto",
    top: currentScrollTop,
  });

  requestAnimationFrame(() => {
    if (!scrollContainer.isConnected) {
      return;
    }

    scrollContainer.scrollBy({
      behavior: "smooth",
      top: scrollDistance,
    });
  });
}

function scrollOpenDropdownIntoView(dropdown: HTMLElement | null) {
  if (!dropdown || typeof window === "undefined") {
    return;
  }

  requestAnimationFrame(() => {
    if (!dropdown.isConnected) {
      return;
    }

    const scrollContainer = getNearestVerticalScrollContainer(dropdown);

    if (!scrollContainer) {
      dropdown.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "nearest",
      });

      return;
    }

    const dropdownBounds = dropdown.getBoundingClientRect();
    const containerBounds = scrollContainer.getBoundingClientRect();
    const bottomOverflow =
      dropdownBounds.bottom -
      containerBounds.bottom +
      OPEN_DROPDOWN_SCROLL_PADDING_PX;
    const topOverflow =
      containerBounds.top +
      OPEN_DROPDOWN_SCROLL_PADDING_PX -
      dropdownBounds.top;

    if (bottomOverflow > 0) {
      smoothlyScrollContainerBy(
        scrollContainer,
        Math.ceil(bottomOverflow),
      );

      return;
    }

    if (topOverflow > 0) {
      smoothlyScrollContainerBy(scrollContainer, -Math.ceil(topOverflow));
    }
  });
}

function scrollOpenFloatingDropdownAboveIntoView(
  trigger: HTMLElement | null,
  dropdown: HTMLElement | null,
  maximumDropdownHeight: number,
) {
  if (!trigger || !dropdown || typeof window === "undefined") {
    return;
  }

  requestAnimationFrame(() => {
    if (!trigger.isConnected || !dropdown.isConnected) {
      return;
    }

    const scrollContainer = getNearestVerticalScrollContainer(trigger);

    if (!scrollContainer) {
      return;
    }

    const triggerBounds = trigger.getBoundingClientRect();
    const containerBounds = scrollContainer.getBoundingClientRect();
    const dropdownHeight = Math.min(
      dropdown.scrollHeight,
      maximumDropdownHeight,
    );
    const intendedDropdownTop = triggerBounds.top - dropdownHeight - 8;
    const topOverflow =
      containerBounds.top +
      OPEN_DROPDOWN_SCROLL_PADDING_PX -
      intendedDropdownTop;

    if (topOverflow > 0) {
      smoothlyScrollContainerBy(scrollContainer, -Math.ceil(topOverflow));
    }
  });
}

function createDefaultBed(
  id: number,
  offsetCm = 0,
  size: VerticalWallBedSize = DEFAULT_VERTICAL_WALL_BED_SIZE,
  wallId: WallId = "wall-a",
): WallBedConfig {
  return {
    cabinets: [],
    id,
    name: `Bed ${id}`,
    orientation: "vertical",
    size,
    offsetCm: roundOffsetCentimeters(offsetCm),
    wallId,
  };
}

function createBedWithType(
  id: number,
  offsetCm: number,
  bedType: BedType,
  wallId: WallId,
): WallBedConfig {
  return {
    ...createDefaultBed(id, offsetCm, bedType.size, wallId),
    orientation: bedType.orientation,
  };
}

function getBedType(bed: WallBedConfig): BedType {
  return {
    orientation: bed.orientation,
    size: bed.size,
  };
}

function areBedTypesEqual(first: BedType, second: BedType) {
  return first.orientation === second.orientation && first.size === second.size;
}

function getBedTypeSearchOrder(preferredType: BedType) {
  const bedTypes = WALL_BED_ORIENTATION_OPTIONS.flatMap((orientationOption) =>
    VERTICAL_WALL_BED_SIZE_OPTIONS.filter(
      (sizeOption) => sizeOption.id !== "simple",
    ).map((sizeOption) => ({
      orientation: orientationOption.id,
      size: sizeOption.id,
    })),
  ) satisfies BedType[];

  return [
    ...(preferredType.size === "simple" ? [] : [preferredType]),
    ...bedTypes
      .filter((bedType) => !areBedTypesEqual(bedType, preferredType))
      .sort((first, second) => {
        const sizeScoreDifference =
          BED_SIZE_SCORE_BY_SIZE[second.size] - BED_SIZE_SCORE_BY_SIZE[first.size];

        if (sizeScoreDifference !== 0) {
          return sizeScoreDifference;
        }

        if (first.orientation !== second.orientation) {
          if (first.orientation === preferredType.orientation) {
            return -1;
          }

          if (second.orientation === preferredType.orientation) {
            return 1;
          }

          return (
            BED_ORIENTATION_OPTION_INDEX_BY_ORIENTATION[first.orientation] -
            BED_ORIENTATION_OPTION_INDEX_BY_ORIENTATION[second.orientation]
          );
        }

        return (
          BED_SIZE_OPTION_INDEX_BY_SIZE[first.size] -
          BED_SIZE_OPTION_INDEX_BY_SIZE[second.size]
        );
      }),
  ];
}

function getCabinetOption(cabinetType: CabinetOptionId) {
  return WALL_BED_CABINET_OPTIONS.find((option) => option.id === cabinetType);
}

function getCabinetLabel(cabinetType: CabinetOptionId) {
  return getCabinetOption(cabinetType)?.label ?? "Cabinet";
}

function getSimpleVerticalSideAccessoryOption(
  accessoryType: SimpleVerticalSideAccessoryType,
) {
  return SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS.find(
    (option) => option.id === accessoryType,
  );
}

function getSimpleVerticalSideAccessoryOptionByCabinetType(
  cabinetType: CabinetOptionId,
) {
  return SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS.find(
    (option) => option.cabinetType === cabinetType,
  );
}

function isSimpleVerticalSideAccessory(
  cabinet: WallBedCabinetConfig,
): cabinet is WallBedSideCabinetConfig & {
  simpleAccessory: SimpleVerticalSideAccessoryType;
} {
  return (
    cabinet.placement !== "top" && cabinet.simpleAccessory !== undefined
  );
}

function hasSimpleVerticalSideAccessoryAtPlacement(
  bed: WallBedConfig,
  placement: SideCabinetPlacement,
  excludedCabinetId?: number,
) {
  return bed.cabinets.some(
    (cabinet) =>
      isSimpleVerticalSideAccessory(cabinet) &&
      cabinet.id !== excludedCabinetId &&
      cabinet.placement === placement,
  );
}

function getOverbedOption(overbedType: HorizontalOverbedCabinetType) {
  return HORIZONTAL_OVERBED_CABINET_OPTIONS.find(
    (option) => option.id === overbedType,
  );
}

function getOverbedLabel(
  overbedType: HorizontalOverbedCabinetType,
  bed: Pick<WallBedConfig, "orientation"> & {
    standaloneCabinet?: StandaloneCabinetDetails;
  },
) {
  if (
    bed.standaloneCabinet &&
    overbedType === TOP_WALL_BED_CABINET_OPTION.id
  ) {
    return VERTICAL_TOP_WALL_BED_CABINET_LABEL;
  }

  if (
    overbedType === TOP_WALL_BED_CABINET_OPTION.id &&
    bed.orientation === "vertical"
  ) {
    return VERTICAL_TOP_WALL_BED_CABINET_LABEL;
  }

  return getOverbedOption(overbedType)?.label ??
    TOP_WALL_BED_CABINET_OPTION.label;
}

function getOverbedOptions(bed: WallBedConfig) {
  if (bed.standaloneCabinet) {
    return [TOP_WALL_BED_CABINET_OPTION];
  }

  if (bed.orientation === "horizontal" && bed.size === "simple") {
    return SIMPLE_HORIZONTAL_OVERBED_SHELF_OPTIONS;
  }

  return bed.orientation === "horizontal"
    ? HORIZONTAL_OVERBED_CABINET_OPTIONS.filter((option) =>
        isOverbedTypeAvailableForBed(bed, option.id),
      )
    : [TOP_WALL_BED_CABINET_OPTION];
}

function isOverbedTypeAvailableForBed(
  bed: Pick<WallBedConfig, "orientation" | "size" | "standaloneCabinet">,
  overbedType: HorizontalOverbedCabinetType,
) {
  if (bed.standaloneCabinet) {
    return overbedType === TOP_WALL_BED_CABINET_OPTION.id;
  }

  if (bed.size === "simple") {
    return (
      bed.orientation === "horizontal" &&
      isSimpleHorizontalOverbedShelfType(overbedType)
    );
  }

  if (isSimpleHorizontalOverbedShelfType(overbedType)) {
    return false;
  }

  if (overbedType === TOP_WALL_BED_CABINET_OPTION.id) {
    return true;
  }

  if (bed.orientation !== "horizontal") {
    return false;
  }

  return (
    bed.size === "single" ||
    (overbedType === "bookshelf-overbed" && bed.size === "twin")
  );
}

function getDefaultTopCabinetCompartmentCount(
  bed: Pick<WallBedConfig, "orientation" | "size" | "standaloneCabinet">,
  overbedType: HorizontalOverbedCabinetType,
): TopCabinetCompartmentCount {
  if (isSimpleHorizontalOverbedShelfType(overbedType)) {
    return 3;
  }

  if (overbedType === "bookshelf-overbed") {
    return 9;
  }

  if (overbedType === "bridge-overbed") {
    return 7;
  }

  if (overbedType === "split-overbed") {
    return 4;
  }

  if (bed.standaloneCabinet) {
    return bed.standaloneCabinet.widthCm >= 60 ? 2 : 1;
  }

  if (bed.orientation === "horizontal") {
    return bed.size === "queen" ? 3 : bed.size === "single" ? 6 : 4;
  }

  return bed.size === "queen"
    ? 4
    : bed.size === "single"
      ? 2
      : 3;
}

function getCabinetDefaultWidthCm(cabinetType: CabinetOptionId) {
  return cabinetType === "cabinet-1"
    ? CABINET_ONE_DEFAULT_WIDTH_CM
    : HANGER_CABINET_DEFAULT_WIDTH_CM;
}

function getCabinetWidthOptionsCm(cabinetType: CabinetOptionId) {
  return cabinetType === "cabinet-1"
    ? CABINET_ONE_WIDTH_OPTIONS_CM
    : HANGER_CABINET_WIDTH_OPTIONS_CM;
}

function getStandaloneCabinetWidthOptionsCm() {
  return CABINET_ONE_WIDTH_OPTIONS_CM;
}

function getCabinetSwapWidthCm(
  cabinet: WallBedSideCabinetConfig,
  cabinetType: CabinetOptionId,
  standalone = false,
) {
  const widthOptions = standalone
    ? getStandaloneCabinetWidthOptionsCm()
    : getCabinetWidthOptionsCm(cabinetType);

  return widthOptions.some((widthCm) => widthCm === cabinet.widthCm)
    ? cabinet.widthCm
    : standalone
      ? CABINET_ONE_DEFAULT_WIDTH_CM
      : getCabinetDefaultWidthCm(cabinetType);
}

function renameCabinets(beds: WallBedConfig[]) {
  const cabinetOrder = beds
    .flatMap((bed) => bed.cabinets)
    .filter(isSideCabinet)
    .slice()
    .sort((first, second) => first.id - second.id);
  const cabinetCountByType = new Map<CabinetOptionId, number>();
  const overbedCountByType = new Map<HorizontalOverbedCabinetType, number>();
  const cabinetNameById = new Map<number, string>();
  const overbedNameById = new Map<number, string>();

  cabinetOrder.forEach((cabinet) => {
    if (cabinet.simpleAccessory) {
      cabinetNameById.set(
        cabinet.id,
        getSimpleVerticalSideAccessoryOption(cabinet.simpleAccessory)?.label ??
          "Side shelf",
      );
      return;
    }

    const count = (cabinetCountByType.get(cabinet.type) ?? 0) + 1;
    const label = getCabinetLabel(cabinet.type);

    cabinetCountByType.set(cabinet.type, count);
    cabinetNameById.set(cabinet.id, `${label} ${count}`);
  });

  beds
    .flatMap((bed) =>
      bed.cabinets.filter(isTopCabinet).map((cabinet) => ({ bed, cabinet })),
    )
    .slice()
    .sort((first, second) => first.cabinet.id - second.cabinet.id)
    .forEach(({ bed, cabinet }) => {
      const count = (overbedCountByType.get(cabinet.type) ?? 0) + 1;

      overbedCountByType.set(cabinet.type, count);
      overbedNameById.set(
        cabinet.id,
        `${getOverbedLabel(cabinet.type, bed)} ${count}`,
      );
    });

  return beds.map((bed) => ({
    ...bed,
    cabinets: bed.cabinets.map((cabinet) => {
      if (cabinet.placement === "top") {
        return {
          ...cabinet,
          name:
            overbedNameById.get(cabinet.id) ??
            getOverbedLabel(cabinet.type, bed),
        };
      }

      return {
        ...cabinet,
        name: cabinetNameById.get(cabinet.id) ?? getCabinetLabel(cabinet.type),
      };
    }),
  }));
}

function renameBeds(beds: WallBedConfig[]) {
  return renameCabinets(
    beds.map((bed, index) => ({
      ...bed,
      name: `Bed ${index + 1}`,
    })),
  );
}

function getStandaloneCabinetTypeWidthCm(
  cabinet: StandaloneCabinetDetails,
  cabinetType: CabinetOptionId,
) {
  const widthOptions = getStandaloneCabinetWidthOptionsCm();

  return widthOptions.some((widthCm) => widthCm === cabinet.widthCm)
    ? cabinet.widthCm
    : CABINET_ONE_DEFAULT_WIDTH_CM;
}

function getStandaloneCabinetTypePlacement(
  cabinets: WallBedConfig[],
  targetCabinet: WallBedConfig,
  cabinetType: CabinetOptionId,
  roomDimensions: WallBedRoomDimensions,
) {
  if (!targetCabinet.standaloneCabinet) {
    return null;
  }

  const widthCm = getStandaloneCabinetTypeWidthCm(
    targetCabinet.standaloneCabinet,
    cabinetType,
  );

  const candidateCabinet = {
    ...targetCabinet,
    cabinets: targetCabinet.cabinets.map((cabinet) =>
      isTopCabinet(cabinet)
        ? {
            ...cabinet,
            compartmentCount: widthCm >= 60 ? (2 as const) : (1 as const),
          }
        : cabinet,
    ),
    standaloneCabinet: {
      ...targetCabinet.standaloneCabinet,
      type: cabinetType,
      widthCm,
    },
  };

  return findCabinetChangePlacement(
    cabinets,
    targetCabinet,
    candidateCabinet,
    roomDimensions,
  );
}

function renameStandaloneCabinetGroups(cabinets: WallBedConfig[]) {
  return renameCabinets(
    cabinets.map((cabinet, index) => ({
      ...cabinet,
      name: `Cabinet ${index + 1}`,
    })),
  );
}

function removeRecordEntry<TValue>(
  record: Record<number, TValue>,
  key: number,
) {
  const nextRecord = { ...record };

  delete nextRecord[key];

  return nextRecord;
}

function getWallBedZ(dimensions: WallBedDimensions) {
  return (
    WALL_BED_SCENE_LAYOUT.wallSurfaceZ +
    getCabinetCenterWallOffset(dimensions)
  );
}

function getCabinetCenterWallOffset(dimensions: WallBedDimensions) {
  return (
    dimensions.cabinet.wallOffset ??
    dimensions.cabinet.depth / 2 + CABINET_BACK_WALL_GAP
  );
}

function getCabinetBackProjection(dimensions: WallBedDimensions) {
  return getCabinetCenterWallOffset(dimensions) - dimensions.cabinet.depth / 2;
}

function getCabinetFrontProjection(dimensions: WallBedDimensions) {
  return getCabinetCenterWallOffset(dimensions) + dimensions.cabinet.depth / 2;
}

function getOpenBedForegroundZ(
  dimensions: WallBedDimensions,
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

function getBedFootprintProjection(dimensions: WallBedDimensions) {
  const { bed, hinge } = dimensions;

  return (
    getCabinetCenterWallOffset(dimensions) +
    hinge.z +
    bed.length -
    bed.pivotOffsetY
  );
}

function getBedRequiredProjection(dimensions: WallBedDimensions) {
  return getBedFootprintProjection(dimensions) + BED_ROOM_PROJECTION_CLEARANCE;
}

function getBedTypeDimensions(bedType: BedType): WallBedDimensions {
  return bedType.orientation === "horizontal"
    ? HORIZONTAL_WALL_BED_DIMENSIONS_BY_SIZE[bedType.size]
    : VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE[bedType.size];
}

function getBedDimensions(bed: WallBedConfig): WallBedDimensions {
  if (bed.standaloneCabinet) {
    const baseDimensions = VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE.single;
    const width = bed.standaloneCabinet.widthCm / 100;
    const height =
      bed.standaloneCabinet.height === "tall"
        ? STANDALONE_CABINET_TALL_HEIGHT_METERS
        : STANDALONE_CABINET_NORMAL_HEIGHT_METERS;

    return {
      ...baseDimensions,
      cabinet: {
        ...baseDimensions.cabinet,
        depth: STANDALONE_CABINET_DEPTH_METERS,
        height,
        width,
      },
      hinge: {
        ...baseDimensions.hinge,
        y: 0,
        z: STANDALONE_CABINET_DEPTH_METERS / 2,
      },
      bed: {
        ...baseDimensions.bed,
        length: 0,
        pivotOffsetY: 0,
        width,
      },
      leg: {
        ...baseDimensions.leg,
        length: 0,
        width: 0,
      },
    };
  }

  return getBedTypeDimensions(bed);
}

function getBedAssemblyHeight(bed: WallBedConfig) {
  const bedCabinetHeight = getBedDimensions(bed).cabinet.height;
  const sideCabinetHeight = bed.cabinets
    .filter(isSideCabinet)
    .reduce(
      (maximumHeight, cabinet) =>
        Math.max(maximumHeight, getSideCabinetHeight(bed, cabinet)),
      0,
    );
  const baseAssemblyHeight = Math.max(
    bedCabinetHeight,
    sideCabinetHeight,
  );

  const topCabinet = bed.cabinets.find(isTopCabinet);

  if (!topCabinet) {
    return baseAssemblyHeight;
  }

  if (isSimpleHorizontalOverbedShelfType(topCabinet.type)) {
    return Math.max(
      baseAssemblyHeight,
      getSimpleOverbedShelfTopY(bedCabinetHeight),
    );
  }

  const topCabinetHeight =
    bed.orientation === "horizontal"
      ? CABINET_TOP_LEVEL - bedCabinetHeight
      : VERTICAL_TOP_CABINET_HEIGHT;
  const topCabinetBaseY =
    bed.orientation === "horizontal"
      ? bedCabinetHeight
      : Math.max(bedCabinetHeight, sideCabinetHeight);

  return Math.max(baseAssemblyHeight, topCabinetBaseY + topCabinetHeight);
}

function getBedRequiredHeight(bed: WallBedConfig) {
  return (
    getBedAssemblyHeight(bed) +
    (bed.cabinets.some(isTopCabinet)
      ? TOP_CABINET_CEILING_CLEARANCE
      : BED_ROOM_CLEARANCE)
  );
}

function isSideCabinet(
  cabinet: WallBedCabinetConfig,
): cabinet is WallBedSideCabinetConfig {
  return cabinet.placement !== "top";
}

function isTopCabinet(
  cabinet: WallBedCabinetConfig,
): cabinet is WallBedTopCabinetConfig {
  return cabinet.placement === "top";
}

function getCabinetWidthMeters(cabinet: WallBedSideCabinetConfig) {
  return cabinet.widthCm / 100;
}

function isSideCabinetHeightAdjustable(
  bed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
) {
  return (
    Boolean(bed.standaloneCabinet) ||
    (bed.orientation === "horizontal" &&
    (cabinet.type === "cabinet-1" || cabinet.type === "cabinet-2")
    )
  );
}

function isSideCabinetSplitDoorAvailable(
  bed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
) {
  return (
    (cabinet.type === "cabinet-1" || cabinet.type === "cabinet-3") &&
    !(
      bed.orientation === "horizontal" &&
      cabinet.type === "cabinet-1" &&
      cabinet.height === "short"
    )
  );
}

function getSideCabinetHeight(
  bed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
) {
  if (cabinet.simpleAccessory) {
    return getBedDimensions(bed).cabinet.height;
  }

  if (bed.standaloneCabinet) {
    return cabinet.height === "tall"
      ? STANDALONE_CABINET_TALL_HEIGHT_METERS
      : STANDALONE_CABINET_NORMAL_HEIGHT_METERS;
  }

  return isSideCabinetHeightAdjustable(bed, cabinet) &&
    cabinet.height === "short"
    ? getBedDimensions(bed).cabinet.height
    : CABINET_ONE_HEIGHT;
}

function getSideCabinetCompartmentCount(
  bed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
) {
  if (bed.standaloneCabinet) {
    return cabinet.height === "tall"
      ? TALL_SIDE_CABINET_COMPARTMENT_COUNT
      : 4;
  }

  return isSideCabinetHeightAdjustable(bed, cabinet) &&
    cabinet.height === "short"
    ? SHORT_SIDE_CABINET_COMPARTMENT_COUNT_BY_SIZE[bed.size]
    : TALL_SIDE_CABINET_COMPARTMENT_COUNT;
}

function getSideCabinetWidth(
  bed: WallBedConfig,
  placement: SideCabinetPlacement,
) {
  return bed.cabinets
    .filter(isSideCabinet)
    .filter((cabinet) => cabinet.placement === placement)
    .reduce((total, cabinet) => total + getCabinetWidthMeters(cabinet), 0);
}

function getBedAssemblyMetrics(bed: WallBedConfig) {
  const bedWidth = getBedDimensions(bed).cabinet.width;
  const leftCabinetWidth = getSideCabinetWidth(bed, "left");
  const rightCabinetWidth = getSideCabinetWidth(bed, "right");

  return {
    bedCenterOffset: (leftCabinetWidth - rightCabinetWidth) / 2,
    bedWidth,
    leftCabinetWidth,
    rightCabinetWidth,
    width: bedWidth + leftCabinetWidth + rightCabinetWidth,
  };
}

function getPhysicalBedCenter(bed: WallBedConfig) {
  return bed.offsetCm / 100 + getBedAssemblyMetrics(bed).bedCenterOffset;
}

function getPositionedCabinets(bed: WallBedConfig) {
  const bedHalfWidth = getBedAssemblyMetrics(bed).bedWidth / 2;
  let leftWidth = 0;
  let rightWidth = 0;

  return bed.cabinets.filter(isSideCabinet).map((cabinet) => {
    const width = getCabinetWidthMeters(cabinet);

    if (cabinet.placement === "left") {
      const positionX = -(bedHalfWidth + leftWidth + width / 2);

      leftWidth += width;

      return { cabinet, positionX, width };
    }

    const positionX = bedHalfWidth + rightWidth + width / 2;

    rightWidth += width;

    return { cabinet, positionX, width };
  });
}

function createCabinetAddOns(
  bed: WallBedConfig,
  areDoorsOpen: boolean,
  showMeasurements: boolean,
  showNames: boolean,
  woodTextureUrl: string,
): VerticalWallBedAddOn[] {
  if (bed.size === "simple" && bed.orientation === "vertical") {
    return bed.cabinets
      .filter(isSimpleVerticalSideAccessory)
      .map((sideAccessory) => ({
        id: `cabinet-${sideAccessory.id}`,
        render: ({ dimensions }) => (
          <SideShelf
            dimensions={dimensions}
            placement={sideAccessory.placement}
            showMeasurements={showMeasurements}
            variant={sideAccessory.simpleAccessory}
            woodTextureUrl={woodTextureUrl}
          />
        ),
      }));
  }

  const sideCabinetAddOns: VerticalWallBedAddOn[] =
    bed.size === "simple"
      ? []
      : getPositionedCabinets(bed).map(
          ({ cabinet, positionX, width }) => ({
            id: `cabinet-${cabinet.id}`,
            render: ({ dimensions }) => (
              <Cabinet
                compartmentCount={getSideCabinetCompartmentCount(bed, cabinet)}
                dimensions={dimensions}
                doorStyle={cabinet.doorStyle}
                doorHinge={cabinet.placement}
                height={getSideCabinetHeight(bed, cabinet)}
                isOpen={areDoorsOpen}
                label={showNames ? cabinet.name : undefined}
                positionX={positionX}
                showMeasurements={showMeasurements}
                standalone={Boolean(bed.standaloneCabinet)}
                variant={cabinet.type}
                width={width}
                woodTextureUrl={woodTextureUrl}
              />
            ),
          }),
        );

  const topCabinet = bed.cabinets.find(isTopCabinet);

  if (!topCabinet) {
    return sideCabinetAddOns;
  }

  if (isSimpleHorizontalOverbedShelfType(topCabinet.type)) {
    const shelfType: SimpleHorizontalOverbedShelfType = topCabinet.type;

    return [
      ...sideCabinetAddOns,
      {
        id: `top-cabinet-${bed.id}`,
        render: ({ dimensions }) => (
          <OverbedShelf
            dimensions={dimensions}
            showMeasurements={showMeasurements}
            variant={shelfType}
            woodTextureUrl={woodTextureUrl}
          />
        ),
      },
    ];
  }

  const topCabinetAddOn: VerticalWallBedAddOn = {
    id: `top-cabinet-${bed.id}`,
    render: ({ dimensions }) => {
      const isStandardOverbed =
        topCabinet.type === TOP_WALL_BED_CABINET_OPTION.id;
      const isHorizontalSingleStandard =
        isStandardOverbed &&
        bed.orientation === "horizontal" &&
        bed.size === "single";
      const isHorizontalBookshelf =
        topCabinet.type === "bookshelf-overbed" &&
        bed.orientation === "horizontal";
      const isHorizontalQueenStandard =
        isStandardOverbed &&
        bed.orientation === "horizontal" &&
        bed.size === "queen";
      const topCabinetHeight =
        bed.orientation === "horizontal"
          ? CABINET_TOP_LEVEL - dimensions.cabinet.height
          : VERTICAL_TOP_CABINET_HEIGHT;
      const outerSeparatorMode =
        !isStandardOverbed ||
        isHorizontalSingleStandard ||
        isHorizontalQueenStandard ||
        bed.orientation !== "horizontal"
          ? undefined
          : bed.size === "single" || bed.size === "twin"
              ? "horizontal"
              : undefined;
      const topCabinetSpans = [
        {
          baseY: dimensions.cabinet.height,
          preferredDoorHinge: undefined,
          positionX: 0,
          width: dimensions.cabinet.width,
        },
        ...(bed.orientation === "vertical"
          ? getPositionedCabinets(bed).map(
              ({ cabinet, positionX, width }) => ({
                baseY: getSideCabinetHeight(bed, cabinet),
                preferredDoorHinge: cabinet.placement,
                positionX,
                width,
              }),
            )
          : []),
      ];

      return (
        <>
          {topCabinetSpans.map((span, index) => (
            <TopCabinet
              key={`top-cabinet-span-${index}`}
              baseY={span.baseY}
              dimensions={dimensions}
              doorCount={
                topCabinet.type === "split-overbed" ||
                isHorizontalSingleStandard
                  ? 4
                  : isHorizontalQueenStandard
                    ? 3
                    : undefined
              }
              hasDoor={topCabinet.doorStyle === "full"}
              height={topCabinetHeight}
              horizontalSeparatorCount={
                isHorizontalSingleStandard || isHorizontalBookshelf
                  ? 2
                  : undefined
              }
              isOpen={areDoorsOpen}
              label={showNames && index === 0 ? topCabinet.name : undefined}
              layout={
                topCabinet.type === "split-overbed"
                  ? "split"
                  : topCabinet.type === "bridge-overbed"
                    ? "bridge"
                    : "standard"
              }
              outerSeparatorMode={outerSeparatorMode}
              positionX={span.positionX}
              preferredDoorHinge={span.preferredDoorHinge}
              separatorCount={
                bed.standaloneCabinet
                  ? span.width >= 0.6
                    ? 1
                    : 0
                  : isHorizontalBookshelf
                  ? 2
                  : isHorizontalSingleStandard
                    ? 1
                  : isHorizontalQueenStandard
                    ? 2
                  : bed.orientation === "horizontal"
                    ? 3
                    : index === 0
                      ? bed.size === "queen"
                        ? 3
                        : bed.size === "twin" || bed.size === "simple"
                          ? 2
                          : 1
                      : undefined
              }
              showHeightMeasurement
              showMeasurements={showMeasurements && index === 0}
              splitCompartmentCount={bed.size === "single" ? 3 : 2}
              width={span.width}
              woodTextureUrl={woodTextureUrl}
            />
          ))}
        </>
      );
    },
  };

  return [...sideCabinetAddOns, topCabinetAddOn];
}

function getBedMeasurementMode(
  bed: WallBedConfig,
  beds: WallBedConfig[],
): BedMeasurementMode {
  if (bed.size === "simple") {
    return "full";
  }

  const firstStandardBedOfOrientation = beds.find(
    (candidateBed) =>
      candidateBed.orientation === bed.orientation &&
      candidateBed.size !== "simple",
  );

  if (firstStandardBedOfOrientation?.id === bed.id) {
    return "full";
  }

  return "width";
}

function getWallLength(
  wallId: WallId,
  roomDimensions: WallBedRoomDimensions,
) {
  return wallId === "wall-a" ? roomDimensions.width : roomDimensions.depth;
}

function getBedsForWall(beds: WallBedConfig[], wallId: WallId) {
  return beds.filter((bed) => bed.wallId === wallId);
}

function getWallBedTransform(
  bed: WallBedConfig,
  dimensions: WallBedDimensions,
  roomDimensions: WallBedRoomDimensions,
): WallBedTransform {
  const cabinetWallOffset = getCabinetCenterWallOffset(dimensions);
  const wallOffset = getPhysicalBedCenter(bed);
  const roomCenterZ =
    WALL_BED_SCENE_LAYOUT.wallSurfaceZ + roomDimensions.depth / 2;

  if (bed.wallId === "wall-b") {
    return {
      position: [
        roomDimensions.width / 2 - cabinetWallOffset,
        0,
        roomCenterZ + wallOffset,
      ],
      rotation: [0, -Math.PI / 2, 0],
    };
  }

  if (bed.wallId === "wall-c") {
    return {
      position: [
        -roomDimensions.width / 2 + cabinetWallOffset,
        0,
        roomCenterZ - wallOffset,
      ],
      rotation: [0, Math.PI / 2, 0],
    };
  }

  return {
    position: [
      wallOffset,
      0,
      WALL_BED_SCENE_LAYOUT.wallSurfaceZ + cabinetWallOffset,
    ],
    rotation: [0, 0, 0],
  };
}

function getOccupiedBedWidth(bed: WallBedConfig) {
  return getBedAssemblyMetrics(bed).width;
}

function getVisualBedWidth(dimensions: WallBedDimensions) {
  return Math.max(
    dimensions.cabinet.width,
    dimensions.bed.width + dimensions.leg.width * 2,
  );
}

function getBedIntervalForWidth(
  bed: WallBedConfig,
  width: number,
): BedInterval {
  const center = bed.offsetCm / 100;

  return {
    center,
    left: center - width / 2,
    right: center + width / 2,
    width,
  };
}

function getBedInterval(bed: WallBedConfig): BedInterval {
  return getBedIntervalForWidth(bed, getOccupiedBedWidth(bed));
}

function expandFootprint(
  footprint: BedFootprint,
  clearance = BED_FOOTPRINT_CLEARANCE,
): BedFootprint {
  return {
    maxX: footprint.maxX + clearance,
    maxZ: footprint.maxZ + clearance,
    minX: footprint.minX - clearance,
    minZ: footprint.minZ - clearance,
  };
}

function getBedFootprintParts(bed: WallBedConfig): BedFootprintPart[] {
  const dimensions = getBedDimensions(bed);
  const metrics = getBedAssemblyMetrics(bed);
  const cabinetProjection =
    dimensions.cabinet.depth + CABINET_BACK_WALL_GAP;
  const positionedCabinets = getPositionedCabinets(bed);
  const standaloneCabinetDoorParts: BedFootprintPart[] = (() => {
    if (
      !bed.standaloneCabinet ||
      bed.standaloneCabinet.doorStyle === "none"
    ) {
      return [];
    }

    const width = dimensions.cabinet.width;
    const doorCount = getCabinetDoorCount(width);
    const doorWidth = width / doorCount;
    const hingeOffsets =
      doorCount === 2 ? [-width / 2, width / 2] : [width / 2];

    return hingeOffsets.map((hingeOffset) => ({
      centerOffset: metrics.bedCenterOffset + hingeOffset,
      clearance: SIDE_CABINET_DOOR_CLEARANCE,
      projection: cabinetProjection + doorWidth,
      width: 0,
    }));
  })();

  return [
    {
      centerOffset: metrics.bedCenterOffset,
      projection: getBedFootprintProjection(dimensions),
      width: getVisualBedWidth(dimensions),
    },
    ...standaloneCabinetDoorParts,
    ...positionedCabinets.map(({ positionX, width }) => ({
      centerOffset: metrics.bedCenterOffset + positionX,
      projection: cabinetProjection,
      width,
    })),
    ...positionedCabinets.flatMap(({ cabinet, positionX, width }) => {
      if (cabinet.doorStyle === "none") {
        return [];
      }

      const doorCount = getCabinetDoorCount(width);
      const doorWidth = width / doorCount;
      const hingeOffsets =
        doorCount === 2
          ? [-width / 2, width / 2]
          : [cabinet.placement === "left" ? -width / 2 : width / 2];

      return hingeOffsets.map((hingeOffset) => ({
        centerOffset: metrics.bedCenterOffset + positionX + hingeOffset,
        clearance: SIDE_CABINET_DOOR_CLEARANCE,
        projection: cabinetProjection + doorWidth,
        width: 0,
      }));
    }),
  ];
}

function getBedFootprints(
  bed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
): BedFootprint[] {
  const assemblyCenter = bed.offsetCm / 100;
  const roomLeft = -roomDimensions.width / 2;
  const roomRight = roomDimensions.width / 2;
  const roomCenterZ =
    WALL_BED_SCENE_LAYOUT.wallSurfaceZ + roomDimensions.depth / 2;

  return getBedFootprintParts(bed).map((part) => {
    const halfWidth = part.width / 2;
    const wallOffset = assemblyCenter + part.centerOffset;

    if (bed.wallId === "wall-b") {
      const centerZ = roomCenterZ + wallOffset;

      return expandFootprint(
        {
          maxX: roomRight,
          maxZ: centerZ + halfWidth,
          minX: roomRight - part.projection,
          minZ: centerZ - halfWidth,
        },
        part.clearance,
      );
    }

    if (bed.wallId === "wall-c") {
      const centerZ = roomCenterZ - wallOffset;

      return expandFootprint(
        {
          maxX: roomLeft + part.projection,
          maxZ: centerZ + halfWidth,
          minX: roomLeft,
          minZ: centerZ - halfWidth,
        },
        part.clearance,
      );
    }

    return expandFootprint(
      {
        maxX: wallOffset + halfWidth,
        maxZ: WALL_BED_SCENE_LAYOUT.wallSurfaceZ + part.projection,
        minX: wallOffset - halfWidth,
        minZ: WALL_BED_SCENE_LAYOUT.wallSurfaceZ,
      },
      part.clearance,
    );
  });
}

function isCenterInRanges(center: number, ranges: CenterRange[]) {
  return ranges.some(
    (range) =>
      center >= range.min - BED_INTERVAL_EPSILON &&
      center <= range.max + BED_INTERVAL_EPSILON,
  );
}

function doFootprintsOverlap(
  firstFootprints: BedFootprint[],
  secondFootprints: BedFootprint[],
) {
  return firstFootprints.some((firstFootprint) =>
    secondFootprints.some(
      (secondFootprint) =>
        firstFootprint.minX <
          secondFootprint.maxX - BED_INTERVAL_EPSILON &&
        firstFootprint.maxX >
          secondFootprint.minX + BED_INTERVAL_EPSILON &&
        firstFootprint.minZ <
          secondFootprint.maxZ - BED_INTERVAL_EPSILON &&
        firstFootprint.maxZ >
          secondFootprint.minZ + BED_INTERVAL_EPSILON,
    ),
  );
}

function getBedWithCenter(bed: WallBedConfig, center: number) {
  return {
    ...bed,
    offsetCm: roundOffsetCentimeters(center * 100),
  };
}

function isBedCenterCollisionFree(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  center: number,
  roomDimensions: WallBedRoomDimensions,
) {
  const candidateBed = getBedWithCenter(targetBed, center);
  const candidateFootprints = getBedFootprints(candidateBed, roomDimensions);

  return beds
    .filter((bed) => bed.id !== targetBed.id && bed.wallId !== targetBed.wallId)
    .every(
      (bed) =>
        !doFootprintsOverlap(
          candidateFootprints,
          getBedFootprints(bed, roomDimensions),
        ),
    );
}

function isBedCenterAllowed(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  center: number,
  ranges: CenterRange[],
  roomDimensions: WallBedRoomDimensions,
) {
  const roundedCenter = getRoundedBedCenter(center);

  return (
    isCenterInRanges(roundedCenter, ranges) &&
    isBedCenterCollisionFree(beds, targetBed, roundedCenter, roomDimensions)
  );
}

function getRoundedBedCenter(center: number) {
  return roundOffsetCentimeters(center * 100) / 100;
}

function getUniqueCenterCandidates(candidates: number[]) {
  return [...new Set(candidates.map(getRoundedBedCenter))];
}

function getCenterCandidatesForRange(
  range: CenterRange,
  preferredCenter: number,
) {
  const width = range.max - range.min;
  const clampedPreferredCenter = Math.min(
    range.max,
    Math.max(range.min, preferredCenter),
  );

  return getUniqueCenterCandidates([
    clampedPreferredCenter,
    range.min,
    range.max,
    range.min + OFFSET_CENTER_PRECISION,
    range.max - OFFSET_CENTER_PRECISION,
    range.min + width * 0.25,
    range.min + width * 0.5,
    range.min + width * 0.75,
  ]).filter((center) => isCenterInRanges(center, [range]));
}

function getAllowedCenterCandidates(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  ranges: CenterRange[],
  preferredCenter: number,
  roomDimensions: WallBedRoomDimensions,
) {
  return ranges
    .flatMap((range) =>
      getCenterCandidatesForRange(range, preferredCenter).map((center) => ({
        center,
        distance: Math.abs(center - preferredCenter),
        width: range.max - range.min,
      })),
    )
    .filter(({ center }) =>
      isBedCenterAllowed(beds, targetBed, center, ranges, roomDimensions),
    );
}

function getCenteredCandidatesForRange(range: CenterRange) {
  const center = range.min + (range.max - range.min) / 2;

  return getUniqueCenterCandidates([
    center,
    center + OFFSET_CENTER_PRECISION,
    center - OFFSET_CENTER_PRECISION,
    range.min,
    range.max,
  ])
    .filter((candidateCenter) => isCenterInRanges(candidateCenter, [range]))
    .sort((firstCenter, secondCenter) => {
      const distanceDifference =
        Math.abs(firstCenter - center) - Math.abs(secondCenter - center);

      return Math.abs(distanceDifference) <= BED_INTERVAL_EPSILON
        ? secondCenter - firstCenter
        : distanceDifference;
    });
}

function getLargestAllowedSpaceCenter(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  ranges: CenterRange[],
  roomDimensions: WallBedRoomDimensions,
) {
  const sortedRanges = [...ranges].sort((first, second) => {
    const firstWidth = first.max - first.min;
    const secondWidth = second.max - second.min;
    const widthDifference = secondWidth - firstWidth;

    if (Math.abs(widthDifference) > BED_INTERVAL_EPSILON) {
      return widthDifference;
    }

    const firstCenter = first.min + firstWidth / 2;
    const secondCenter = second.min + secondWidth / 2;

    return secondCenter - firstCenter;
  });

  for (const range of sortedRanges) {
    const center = getCenteredCandidatesForRange(range).find(
      (candidateCenter) =>
        isBedCenterAllowed(
          beds,
          targetBed,
          candidateCenter,
          ranges,
          roomDimensions,
        ),
    );

    if (center !== undefined) {
      return center;
    }
  }

  return undefined;
}

function getClosestAllowedCenter(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  ranges: CenterRange[],
  preferredCenter: number,
  roomDimensions: WallBedRoomDimensions,
) {
  return getAllowedCenterCandidates(
    beds,
    targetBed,
    ranges,
    preferredCenter,
    roomDimensions,
  ).sort((first, second) => {
    const distanceDifference = first.distance - second.distance;

    return Math.abs(distanceDifference) <= BED_INTERVAL_EPSILON
      ? second.width - first.width
      : distanceDifference;
  })[0]?.center;
}

function getBedPositionCentimeters(bed: WallBedConfig, roomWidth: number) {
  const roomLeft = -roomWidth / 2;
  const bedLeft = getPhysicalBedCenter(bed) - getBedAssemblyMetrics(bed).bedWidth / 2;

  return roundOffsetCentimeters((bedLeft - roomLeft) * 100);
}

function getBedPositionBoundsCentimeters(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const allowedRanges = getAllowedBedCenterRanges(
    beds,
    targetBed,
    roomDimensions,
  );

  if (allowedRanges.length === 0) {
    return null;
  }

  const minimumCenter = getClosestAllowedCenter(
    beds,
    targetBed,
    allowedRanges,
    Math.min(...allowedRanges.map((range) => range.min)),
    roomDimensions,
  );
  const maximumCenter = getClosestAllowedCenter(
    beds,
    targetBed,
    allowedRanges,
    Math.max(...allowedRanges.map((range) => range.max)),
    roomDimensions,
  );

  if (minimumCenter === undefined || maximumCenter === undefined) {
    return null;
  }

  const wallLength = getWallLength(targetBed.wallId, roomDimensions);
  const minimumPosition = getBedPositionCentimeters(
    getBedWithCenter(targetBed, minimumCenter),
    wallLength,
  );
  const maximumPosition = getBedPositionCentimeters(
    getBedWithCenter(targetBed, maximumCenter),
    wallLength,
  );

  const bounds = {
    max: Math.floor(maximumPosition + BED_INTERVAL_EPSILON * 100),
    min: Math.ceil(minimumPosition - BED_INTERVAL_EPSILON * 100),
  };

  return bounds.min <= bounds.max ? bounds : null;
}

function createOffsetMinimumMessage(value: number) {
  return `At least ${formatOffsetCentimeters(value)}cm`;
}

function createOffsetMaximumMessage(value: number) {
  return `Max ${formatOffsetCentimeters(value)}cm`;
}

function getWallUsableBounds(wallLength: number) {
  return {
    left: -wallLength / 2 + BED_WALL_END_CLEARANCE,
    right: wallLength / 2 - BED_WALL_END_CLEARANCE,
  };
}

function replaceBedById(beds: WallBedConfig[], targetBed: WallBedConfig) {
  let didReplaceBed = false;
  const nextBeds = beds.map((bed) => {
    if (bed.id !== targetBed.id) {
      return bed;
    }

    didReplaceBed = true;

    return targetBed;
  });

  return didReplaceBed ? nextBeds : [...beds, targetBed];
}

function createFixedBedPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
  center: number,
): FixedBedPlacement | null {
  const placedBed = getBedWithCenter(targetBed, center);
  const nextBeds = replaceBedById(beds, placedBed);

  return areBedPlacementsValid(nextBeds, roomDimensions)
    ? {
        bed: placedBed,
        beds: nextBeds,
      }
    : null;
}

function findFixedBedPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
  preferredCenter: number,
): FixedBedPlacement | null {
  const candidateBeds = replaceBedById(beds, targetBed);
  const ranges = getAllowedBedCenterRanges(
    candidateBeds,
    targetBed,
    roomDimensions,
  );
  const center = getClosestAllowedCenter(
    candidateBeds,
    targetBed,
    ranges,
    preferredCenter,
    roomDimensions,
  );

  return center === undefined
    ? null
    : createFixedBedPlacement(beds, targetBed, roomDimensions, center);
}

function findLargestSpaceBedPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
): FixedBedPlacement | null {
  const candidateBeds = replaceBedById(beds, targetBed);
  const ranges = getAllowedBedCenterRanges(
    candidateBeds,
    targetBed,
    roomDimensions,
  );
  const center = getLargestAllowedSpaceCenter(
    candidateBeds,
    targetBed,
    ranges,
    roomDimensions,
  );

  return center === undefined
    ? null
    : createFixedBedPlacement(beds, targetBed, roomDimensions, center);
}

function findFixedNewBedPlacement(
  beds: WallBedConfig[],
  candidateBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  return findLargestSpaceBedPlacement(beds, candidateBed, roomDimensions);
}

function getCabinetChangePreferredCenter(
  currentBed: WallBedConfig,
  candidateBed: WallBedConfig,
) {
  return (
    getPhysicalBedCenter(currentBed) -
    getBedAssemblyMetrics(candidateBed).bedCenterOffset
  );
}

function findCabinetChangePlacement(
  beds: WallBedConfig[],
  currentBed: WallBedConfig,
  candidateBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const preferredCenter = getCabinetChangePreferredCenter(
    currentBed,
    candidateBed,
  );
  const preferredPlacement = createFixedBedPlacement(
    beds,
    candidateBed,
    roomDimensions,
    preferredCenter,
  );

  if (preferredPlacement) {
    return preferredPlacement;
  }

  const currentSpaceRange = getBedTypeChangeSpaceRange(
    beds,
    currentBed,
    candidateBed,
    roomDimensions,
  );

  if (!currentSpaceRange) {
    return null;
  }

  const candidateBeds = replaceBedById(beds, candidateBed);
  const allowedRanges = intersectCenterRanges(
    getAllowedBedCenterRanges(candidateBeds, candidateBed, roomDimensions),
    currentSpaceRange,
  );
  const center = getClosestAllowedCenter(
    candidateBeds,
    candidateBed,
    allowedRanges,
    preferredCenter,
    roomDimensions,
  );

  return center === undefined
    ? null
    : createFixedBedPlacement(beds, candidateBed, roomDimensions, center);
}

function createCabinetConfig(
  id: number,
  cabinetType: CabinetOptionId,
  placement: SideCabinetPlacement,
  widthCm = getCabinetDefaultWidthCm(cabinetType),
): WallBedSideCabinetConfig {
  return {
    doorStyle: "none",
    height: "tall",
    id,
    name: getCabinetLabel(cabinetType),
    placement,
    type: cabinetType,
    widthCm,
  };
}

function createSimpleVerticalSideAccessoryConfig(
  id: number,
  cabinetType: CabinetOptionId,
  placement: SideCabinetPlacement,
): WallBedSideCabinetConfig | null {
  const option =
    getSimpleVerticalSideAccessoryOptionByCabinetType(cabinetType);

  if (!option) {
    return null;
  }

  const accessoryWidth =
    option.id === "three-side-shelves"
      ? VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE.simple.cabinet.width *
        SIMPLE_VERTICAL_SIDE_SHELF_WIDTH_RATIO
      : SIMPLE_VERTICAL_WALL_HANGER_WIDTH;
  const accessoryGap =
    option.id === "three-side-shelves"
      ? SIMPLE_VERTICAL_SIDE_SHELF_BED_GAP
      : SIMPLE_VERTICAL_WALL_HANGER_BED_GAP;

  return {
    ...createCabinetConfig(
      id,
      cabinetType,
      placement,
      (accessoryWidth + accessoryGap) * 100,
    ),
    name: option.label,
    simpleAccessory: option.id,
  };
}

function createStandaloneCabinetGroup(
  id: number,
  cabinetType: CabinetOptionId,
  offsetCm = 0,
  wallId: WallId = "wall-a",
): WallBedConfig {
  return {
    ...createDefaultBed(id, offsetCm, DEFAULT_VERTICAL_WALL_BED_SIZE, wallId),
    name: `Cabinet ${id}`,
    standaloneCabinet: {
      doorStyle: "none",
      height: "normal",
      type: cabinetType,
      widthCm: CABINET_ONE_DEFAULT_WIDTH_CM,
    },
  };
}

function createTopCabinetConfig(
  id: number,
  bed: Pick<
    WallBedConfig,
    "orientation" | "size" | "standaloneCabinet"
  >,
  overbedType: HorizontalOverbedCabinetType,
): WallBedTopCabinetConfig {
  return {
    compartmentCount: getDefaultTopCabinetCompartmentCount(
      bed,
      overbedType,
    ),
    doorStyle: "none",
    id,
    name: getOverbedLabel(overbedType, bed),
    placement: "top",
    type: overbedType,
  };
}

function getCabinetAdditionPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinetType: CabinetOptionId,
  placement: CabinetPlacement,
  roomDimensions: WallBedRoomDimensions,
  cabinetId = -1,
  overbedType: HorizontalOverbedCabinetType =
    TOP_WALL_BED_CABINET_OPTION.id,
) {
  const simpleVerticalSideAccessory =
    targetBed.size === "simple" &&
    targetBed.orientation === "vertical" &&
    placement !== "top" &&
    !hasSimpleVerticalSideAccessoryAtPlacement(targetBed, placement)
      ? createSimpleVerticalSideAccessoryConfig(
          cabinetId,
          cabinetType,
          placement,
        )
      : null;

  if (
    targetBed.size === "simple" &&
    !(
      targetBed.orientation === "horizontal" &&
      placement === "top" &&
      isSimpleHorizontalOverbedShelfType(overbedType)
    ) &&
    !simpleVerticalSideAccessory
  ) {
    return null;
  }

  if (
    placement === "top" &&
    (targetBed.cabinets.some(isTopCabinet) ||
      !isOverbedTypeAvailableForBed(targetBed, overbedType))
  ) {
    return null;
  }

  const candidateBed = {
    ...targetBed,
    cabinets: [
      ...targetBed.cabinets,
      placement === "top"
        ? createTopCabinetConfig(cabinetId, targetBed, overbedType)
        : simpleVerticalSideAccessory ??
          {
            ...createCabinetConfig(
              cabinetId,
              cabinetType,
              placement,
              targetBed.standaloneCabinet
                ? CABINET_ONE_DEFAULT_WIDTH_CM
                : getCabinetDefaultWidthCm(cabinetType),
            ),
            height: targetBed.standaloneCabinet
              ? ("short" as const)
              : ("tall" as const),
          },
    ],
  };

  return findCabinetChangePlacement(
    beds,
    targetBed,
    candidateBed,
    roomDimensions,
  );
}

function getOverbedAdditionAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
): OverbedSwapAvailability {
  return Object.fromEntries(
    HORIZONTAL_OVERBED_CABINET_OPTIONS.map((option) => [
      option.id,
      isOverbedTypeAvailableForBed(targetBed, option.id) &&
        Boolean(
          getCabinetAdditionPlacement(
            beds,
            targetBed,
            WALL_BED_CABINET_OPTIONS[0].id,
            "top",
            roomDimensions,
            -1,
            option.id,
          ),
        ),
    ]),
  ) as OverbedSwapAvailability;
}

function getCabinetPlacementAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
  cabinetType: CabinetOptionId,
): CabinetPlacementAvailability {
  return {
    left: Boolean(
      getCabinetAdditionPlacement(
        beds,
        targetBed,
        cabinetType,
        "left",
        roomDimensions,
      ),
    ),
    right: Boolean(
      getCabinetAdditionPlacement(
        beds,
        targetBed,
        cabinetType,
        "right",
        roomDimensions,
      ),
    ),
    top: Boolean(
      getCabinetAdditionPlacement(
        beds,
        targetBed,
        cabinetType,
        "top",
        roomDimensions,
      ),
    ),
  };
}

function getCabinetWidthPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinetId: number,
  widthCm: number,
  roomDimensions: WallBedRoomDimensions,
) {
  const candidateBed = {
    ...targetBed,
    cabinets: targetBed.cabinets.map((cabinet) =>
      cabinet.id === cabinetId ? { ...cabinet, widthCm } : cabinet,
    ),
  };

  return findCabinetChangePlacement(
    beds,
    targetBed,
    candidateBed,
    roomDimensions,
  );
}

function getCabinetsForBedTypeChange(
  bed: WallBedConfig,
  bedType: BedType,
): WallBedCabinetConfig[] {
  if (
    bed.size === "simple" &&
    bedType.size === "simple" &&
    bed.orientation !== bedType.orientation
  ) {
    if (bed.cabinets.length === 0) {
      return [];
    }

    if (bedType.orientation === "vertical") {
      const cabinet = bed.cabinets.find(
        (candidateCabinet) =>
          isTopCabinet(candidateCabinet) &&
          candidateCabinet.type === "wall-shelf",
      );

      if (!cabinet || !isTopCabinet(cabinet)) {
        return [];
      }

      const wallShelf = createSimpleVerticalSideAccessoryConfig(
        cabinet.id,
        "cabinet-1",
        "left",
      );

      return wallShelf ? [wallShelf] : [];
    }

    const cabinet = bed.cabinets.find(
      (candidateCabinet) =>
        isSimpleVerticalSideAccessory(candidateCabinet) &&
        candidateCabinet.simpleAccessory === "three-side-shelves",
    );

    if (!cabinet) {
      return [];
    }

    return [createTopCabinetConfig(cabinet.id, bedType, "wall-shelf")];
  }

  if (bedType.size === "simple") {
    if (bedType.orientation === "vertical") {
      return bed.cabinets.filter(isSimpleVerticalSideAccessory);
    }

    return bed.cabinets.filter(
      (cabinet): cabinet is WallBedTopCabinetConfig =>
        isTopCabinet(cabinet) &&
        isSimpleHorizontalOverbedShelfType(cabinet.type),
    );
  }

  if (bed.size === "simple") {
    return [];
  }

  return bed.cabinets.filter(
    (cabinet) =>
      !isTopCabinet(cabinet) ||
      isOverbedTypeAvailableForBed(bedType, cabinet.type),
  );
}

function getCabinetSidePlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
  placement: SideCabinetPlacement,
  roomDimensions: WallBedRoomDimensions,
) {
  if (
    cabinet.simpleAccessory &&
    hasSimpleVerticalSideAccessoryAtPlacement(
      targetBed,
      placement,
      cabinet.id,
    )
  ) {
    return null;
  }

  const candidateBed = {
    ...targetBed,
    cabinets: targetBed.cabinets.map((candidateCabinet) =>
      isSideCabinet(candidateCabinet) && candidateCabinet.id === cabinet.id
        ? { ...candidateCabinet, placement }
        : candidateCabinet,
    ),
  };

  return findCabinetChangePlacement(
    beds,
    targetBed,
    candidateBed,
    roomDimensions,
  );
}

function getCabinetSidePlacementAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
  roomDimensions: WallBedRoomDimensions,
): SideCabinetPlacementAvailability {
  return {
    left:
      cabinet.placement === "left" ||
      Boolean(
        getCabinetSidePlacement(
          beds,
          targetBed,
          cabinet,
          "left",
          roomDimensions,
        ),
      ),
    right:
      cabinet.placement === "right" ||
      Boolean(
        getCabinetSidePlacement(
          beds,
          targetBed,
          cabinet,
          "right",
          roomDimensions,
        ),
      ),
  };
}

function getCabinetSwapPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
  cabinetType: CabinetOptionId,
  roomDimensions: WallBedRoomDimensions,
) {
  const simpleVerticalSideAccessory = cabinet.simpleAccessory
    ? createSimpleVerticalSideAccessoryConfig(
        cabinet.id,
        cabinetType,
        cabinet.placement,
      )
    : null;

  if (cabinet.simpleAccessory && !simpleVerticalSideAccessory) {
    return null;
  }

  const candidateBed = {
    ...targetBed,
    cabinets: targetBed.cabinets.map((candidateCabinet) =>
      isSideCabinet(candidateCabinet) && candidateCabinet.id === cabinet.id
        ? simpleVerticalSideAccessory ?? {
            ...candidateCabinet,
            doorStyle:
              candidateCabinet.doorStyle === "half" &&
              (cabinetType === "cabinet-2" ||
                (targetBed.orientation === "horizontal" &&
                  cabinetType === "cabinet-1" &&
                  candidateCabinet.height === "short"))
                ? cabinetType === "cabinet-2"
                  ? "full"
                  : "none"
                : candidateCabinet.doorStyle,
            type: cabinetType,
            widthCm: getCabinetSwapWidthCm(
              cabinet,
              cabinetType,
              Boolean(targetBed.standaloneCabinet),
            ),
          }
        : candidateCabinet,
    ),
  };

  return findCabinetChangePlacement(
    beds,
    targetBed,
    candidateBed,
    roomDimensions,
  );
}

function getCabinetSwapAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
  roomDimensions: WallBedRoomDimensions,
): CabinetSwapAvailability {
  return Object.fromEntries(
    WALL_BED_CABINET_OPTIONS.map((option) => [
      option.id,
      option.id === cabinet.type ||
        Boolean(
          getCabinetSwapPlacement(
            beds,
            targetBed,
            cabinet,
            option.id,
            roomDimensions,
          ),
        ),
    ]),
  ) as CabinetSwapAvailability;
}

function getOverbedSwapPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedTopCabinetConfig,
  overbedType: HorizontalOverbedCabinetType,
  roomDimensions: WallBedRoomDimensions,
) {
  if (!isOverbedTypeAvailableForBed(targetBed, overbedType)) {
    return null;
  }

  const candidateBed = {
    ...targetBed,
    cabinets: targetBed.cabinets.map((candidateCabinet) =>
      isTopCabinet(candidateCabinet) && candidateCabinet.id === cabinet.id
        ? {
            ...candidateCabinet,
            compartmentCount: getDefaultTopCabinetCompartmentCount(
              targetBed,
              overbedType,
            ),
            doorStyle:
              overbedType === "bookshelf-overbed" ||
              isSimpleHorizontalOverbedShelfType(overbedType)
                ? "none"
                : candidateCabinet.doorStyle,
            name: getOverbedLabel(overbedType, targetBed),
            type: overbedType,
          }
        : candidateCabinet,
    ),
  };

  return findCabinetChangePlacement(
    beds,
    targetBed,
    candidateBed,
    roomDimensions,
  );
}

function getOverbedSwapAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedTopCabinetConfig,
  roomDimensions: WallBedRoomDimensions,
): OverbedSwapAvailability {
  return Object.fromEntries(
    HORIZONTAL_OVERBED_CABINET_OPTIONS.map((option) => [
      option.id,
      option.id === cabinet.type ||
        Boolean(
          getOverbedSwapPlacement(
            beds,
            targetBed,
            cabinet,
            option.id,
            roomDimensions,
          ),
        ),
    ]),
  ) as OverbedSwapAvailability;
}

function canBedFitTypeChange(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  bedType: BedType,
  roomDimensions: WallBedRoomDimensions,
) {
  return (
    findBedTypeChangePlacement(beds, targetBed, bedType, roomDimensions) !== null
  );
}

function findBedWallPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  wallId: WallId,
  roomDimensions: WallBedRoomDimensions,
) {
  return findLargestSpaceBedPlacement(
    beds,
    {
      ...targetBed,
      wallId,
    },
    roomDimensions,
  );
}

function getBedTypeChangeClosestWallCenter(
  previousBed: WallBedConfig,
  nextBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const wallLength = getWallLength(previousBed.wallId, roomDimensions);
  const { left: roomLeft, right: roomRight } =
    getWallUsableBounds(wallLength);
  const previousInterval = getBedInterval(previousBed);
  const nextWidth = getOccupiedBedWidth(nextBed);
  const leftDistance = Math.max(0, previousInterval.left - roomLeft);
  const rightDistance = Math.max(0, roomRight - previousInterval.right);

  if (Math.abs(leftDistance - rightDistance) <= BED_INTERVAL_EPSILON) {
    return previousInterval.center;
  }

  const leftDistanceCenter = roomLeft + leftDistance + nextWidth / 2;
  const rightDistanceCenter = roomRight - rightDistance - nextWidth / 2;

  return leftDistance < rightDistance
    ? leftDistanceCenter
    : rightDistanceCenter;
}

function getBedTypeChangeSpaceRange(
  beds: WallBedConfig[],
  previousBed: WallBedConfig,
  nextBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const wallLength = getWallLength(previousBed.wallId, roomDimensions);
  const { left: roomLeft, right: roomRight } =
    getWallUsableBounds(wallLength);
  const previousInterval = getBedInterval(previousBed);
  const nextWidth = getOccupiedBedWidth(nextBed);
  let spaceLeft = roomLeft;
  let spaceRight = roomRight;

  getSortedBedIntervals(
    getBedsForWall(beds, previousBed.wallId).filter(
      (bed) => bed.id !== previousBed.id,
    ),
  ).forEach(({ interval }) => {
    if (interval.right <= previousInterval.left + BED_INTERVAL_EPSILON) {
      spaceLeft = Math.max(spaceLeft, interval.right);

      return;
    }

    if (interval.left >= previousInterval.right - BED_INTERVAL_EPSILON) {
      spaceRight = Math.min(spaceRight, interval.left);
    }
  });

  const min = spaceLeft + nextWidth / 2;
  const max = spaceRight - nextWidth / 2;

  return max >= min - BED_INTERVAL_EPSILON ? { min, max } : null;
}

function intersectCenterRanges(
  ranges: CenterRange[],
  clipRange: CenterRange,
) {
  return ranges
    .map((range) => ({
      min: Math.max(range.min, clipRange.min),
      max: Math.min(range.max, clipRange.max),
    }))
    .filter((range) => range.max >= range.min - BED_INTERVAL_EPSILON);
}

function findBedTypeChangePlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  bedType: BedType,
  roomDimensions: WallBedRoomDimensions,
) {
  const compatibleCabinets = getCabinetsForBedTypeChange(
    targetBed,
    bedType,
  );

  const nextBedType = {
    ...targetBed,
    orientation: bedType.orientation,
    size: bedType.size,
  };
  const nextBed = {
    ...nextBedType,
    cabinets: compatibleCabinets.map((cabinet) => {
      if (isSideCabinet(cabinet)) {
        return cabinet.doorStyle === "half" &&
          !isSideCabinetSplitDoorAvailable(nextBedType, cabinet)
          ? { ...cabinet, doorStyle: "none" as const }
          : cabinet;
      }

      if (cabinet.type !== TOP_WALL_BED_CABINET_OPTION.id) {
        return cabinet;
      }

      const compartmentCount = getDefaultTopCabinetCompartmentCount(
        nextBedType,
        cabinet.type,
      );

      return cabinet.compartmentCount === compartmentCount
        ? cabinet
        : {
            ...cabinet,
            compartmentCount,
          };
    }),
  };
  const closestWallPlacement = createFixedBedPlacement(
    beds,
    nextBed,
    roomDimensions,
    getBedTypeChangeClosestWallCenter(
      targetBed,
      nextBed,
      roomDimensions,
    ),
  );

  if (closestWallPlacement) {
    return closestWallPlacement;
  }

  const currentSpaceRange = getBedTypeChangeSpaceRange(
    beds,
    targetBed,
    nextBed,
    roomDimensions,
  );

  if (!currentSpaceRange) {
    return null;
  }

  const candidateBeds = replaceBedById(beds, nextBed);
  const allowedRanges = intersectCenterRanges(
    getAllowedBedCenterRanges(candidateBeds, nextBed, roomDimensions),
    currentSpaceRange,
  );
  const center = getClosestAllowedCenter(
    candidateBeds,
    nextBed,
    allowedRanges,
    targetBed.offsetCm / 100,
    roomDimensions,
  );

  return center === undefined
    ? null
    : createFixedBedPlacement(beds, nextBed, roomDimensions, center);
}

function doIntervalsOverlap(first: BedInterval, second: BedInterval) {
  return (
    first.left < second.right - BED_INTERVAL_EPSILON &&
    first.right > second.left + BED_INTERVAL_EPSILON
  );
}

function isBedInsideRoom(
  bed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const dimensions = getBedDimensions(bed);
  const requiredProjection = getBedRequiredProjection(dimensions);
  const height = getBedRequiredHeight(bed);
  const wallLength = getWallLength(bed.wallId, roomDimensions);
  const interval = getBedInterval(bed);
  const bounds = getWallUsableBounds(wallLength);

  return (
    height <= roomDimensions.height + BED_INTERVAL_EPSILON &&
    requiredProjection <=
      (bed.wallId === "wall-a"
        ? roomDimensions.depth
        : roomDimensions.width) +
        BED_INTERVAL_EPSILON &&
    interval.left >= bounds.left - BED_INTERVAL_EPSILON &&
    interval.right <= bounds.right + BED_INTERVAL_EPSILON
  );
}

function areBedPlacementsValid(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
) {
  if (!beds.every((bed) => isBedInsideRoom(bed, roomDimensions))) {
    return false;
  }

  for (let firstIndex = 0; firstIndex < beds.length; firstIndex += 1) {
    const firstBed = beds[firstIndex];

    for (
      let secondIndex = firstIndex + 1;
      secondIndex < beds.length;
      secondIndex += 1
    ) {
      const secondBed = beds[secondIndex];

      if (firstBed.wallId === secondBed.wallId) {
        if (
          doIntervalsOverlap(
            getBedInterval(firstBed),
            getBedInterval(secondBed),
          )
        ) {
          return false;
        }

        continue;
      }

      if (
        doFootprintsOverlap(
          getBedFootprints(firstBed, roomDimensions),
          getBedFootprints(secondBed, roomDimensions),
        )
      ) {
        return false;
      }
    }
  }

  return true;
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

function getMinimumWallLengthForBeds(beds: WallBedConfig[]) {
  return beds.length > 0
    ? roundRoomDimensionMinimum(
        beds.reduce(
          (totalWidth, bed) => totalWidth + getOccupiedBedWidth(bed),
          0,
        ) +
          BED_WALL_END_CLEARANCE * 2,
      )
    : 0;
}

function getMinimumWallLengthForBedDimensions(dimensions: WallBedDimensions) {
  return roundRoomDimensionMinimum(
    dimensions.cabinet.width + BED_WALL_END_CLEARANCE * 2,
  );
}

function getMaximumBedProjectionRequirement(beds: WallBedConfig[]) {
  return beds.length > 0
    ? Math.max(
        ...beds.map((bed) => getBedRequiredProjection(getBedDimensions(bed))),
      )
    : 0;
}

function getProjectionMinimumForSingleWall(beds: WallBedConfig[]) {
  return getMaximumBedProjectionRequirement(beds);
}

function getProjectionMinimumForOpposingWalls(
  firstWallBeds: WallBedConfig[],
  secondWallBeds: WallBedConfig[],
) {
  return Math.max(
    getMaximumBedProjectionRequirement(firstWallBeds),
    getMaximumBedProjectionRequirement(secondWallBeds),
  );
}

function subtractCenterRange(
  ranges: CenterRange[],
  forbiddenRange: CenterRange,
) {
  return ranges.flatMap((range) => {
    if (
      forbiddenRange.max <= range.min + BED_INTERVAL_EPSILON ||
      forbiddenRange.min >= range.max - BED_INTERVAL_EPSILON
    ) {
      return [range];
    }

    const nextRanges: CenterRange[] = [];

    if (forbiddenRange.min > range.min + BED_INTERVAL_EPSILON) {
      nextRanges.push({
        min: range.min,
        max: Math.min(forbiddenRange.min, range.max),
      });
    }

    if (forbiddenRange.max < range.max - BED_INTERVAL_EPSILON) {
      nextRanges.push({
        min: Math.max(forbiddenRange.max, range.min),
        max: range.max,
      });
    }

    return nextRanges;
  });
}

function getSameWallCenterRanges(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  wallLength: number,
) {
  const targetWidth = getOccupiedBedWidth(targetBed);
  const { left: roomLeft, right: roomRight } =
    getWallUsableBounds(wallLength);
  const ranges: CenterRange[] = [];
  let previousRight = roomLeft;

  getSortedBedIntervals(
    beds.filter((bed) => bed.id !== targetBed.id),
  ).forEach(({ interval }) => {
    const min = previousRight + targetWidth / 2;
    const max = interval.left - targetWidth / 2;

    if (max >= min - BED_INTERVAL_EPSILON) {
      ranges.push({ min, max });
    }

    previousRight = Math.max(previousRight, interval.right);
  });

  const min = previousRight + targetWidth / 2;
  const max = roomRight - targetWidth / 2;

  if (max >= min - BED_INTERVAL_EPSILON) {
    ranges.push({ min, max });
  }

  return ranges;
}

function getForbiddenCenterRangesFromFootprints(
  targetBed: WallBedConfig,
  fixedFootprints: BedFootprint[],
  roomDimensions: WallBedRoomDimensions,
): CenterRange[] {
  const roomLeft = -roomDimensions.width / 2;
  const roomRight = roomDimensions.width / 2;
  const roomCenterZ =
    WALL_BED_SCENE_LAYOUT.wallSurfaceZ + roomDimensions.depth / 2;

  return getBedFootprintParts(targetBed).flatMap((part) => {
    const clearance = part.clearance ?? BED_FOOTPRINT_CLEARANCE;
    const halfWidth = part.width / 2 + clearance;

    return fixedFootprints.flatMap((fixedFootprint) => {
      if (targetBed.wallId === "wall-a") {
        const footprintMinZ =
          WALL_BED_SCENE_LAYOUT.wallSurfaceZ - clearance;
        const footprintMaxZ =
          WALL_BED_SCENE_LAYOUT.wallSurfaceZ +
          part.projection +
          clearance;
        const canOverlapZ =
          footprintMinZ < fixedFootprint.maxZ - BED_INTERVAL_EPSILON &&
          footprintMaxZ > fixedFootprint.minZ + BED_INTERVAL_EPSILON;

        return canOverlapZ
          ? [
              {
                min:
                  fixedFootprint.minX - part.centerOffset - halfWidth,
                max:
                  fixedFootprint.maxX - part.centerOffset + halfWidth,
              },
            ]
          : [];
      }

      if (targetBed.wallId === "wall-b") {
        const footprintMinX =
          roomRight - part.projection - clearance;
        const footprintMaxX = roomRight + clearance;
        const canOverlapX =
          footprintMinX < fixedFootprint.maxX - BED_INTERVAL_EPSILON &&
          footprintMaxX > fixedFootprint.minX + BED_INTERVAL_EPSILON;

        return canOverlapX
          ? [
              {
                min:
                  fixedFootprint.minZ -
                  roomCenterZ -
                  part.centerOffset -
                  halfWidth,
                max:
                  fixedFootprint.maxZ -
                  roomCenterZ -
                  part.centerOffset +
                  halfWidth,
              },
            ]
          : [];
      }

      const footprintMinX = roomLeft - clearance;
      const footprintMaxX =
        roomLeft + part.projection + clearance;
      const canOverlapX =
        footprintMinX < fixedFootprint.maxX - BED_INTERVAL_EPSILON &&
        footprintMaxX > fixedFootprint.minX + BED_INTERVAL_EPSILON;

      return canOverlapX
        ? [
            {
              min:
                roomCenterZ -
                part.centerOffset -
                fixedFootprint.maxZ -
                halfWidth,
              max:
                roomCenterZ -
                part.centerOffset -
                fixedFootprint.minZ +
                halfWidth,
            },
          ]
        : [];
    });
  });
}

function getAllowedBedCenterRanges(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const dimensions = getBedDimensions(targetBed);
  const requiredProjection = getBedRequiredProjection(dimensions);
  const height = getBedRequiredHeight(targetBed);

  if (
    height > roomDimensions.height + BED_INTERVAL_EPSILON ||
    (targetBed.wallId === "wall-a" &&
      requiredProjection > roomDimensions.depth + BED_INTERVAL_EPSILON) ||
    (targetBed.wallId !== "wall-a" &&
      requiredProjection > roomDimensions.width + BED_INTERVAL_EPSILON)
  ) {
    return [];
  }

  const wallLength = getWallLength(targetBed.wallId, roomDimensions);
  let ranges = getSameWallCenterRanges(
    getBedsForWall(beds, targetBed.wallId),
    targetBed,
    wallLength,
  );

  beds
    .filter((bed) => bed.id !== targetBed.id && bed.wallId !== targetBed.wallId)
    .forEach((bed) => {
      const forbiddenRanges = getForbiddenCenterRangesFromFootprints(
        targetBed,
        getBedFootprints(bed, roomDimensions),
        roomDimensions,
      );

      forbiddenRanges.forEach((forbiddenRange) => {
        ranges = subtractCenterRange(ranges, forbiddenRange);
      });
    });

  return ranges;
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
  const { left: roomLeft, right: roomRight } =
    getWallUsableBounds(roomWidth);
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

function normalizeBedOffsetsForWalls(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
) {
  const normalizedBedsById = new Map<number, WallBedConfig>();

  WALL_OPTIONS.forEach((wall) => {
    normalizeBedOffsetsForRoom(
      getBedsForWall(beds, wall.id),
      getWallLength(wall.id, roomDimensions),
    ).forEach((bed) => {
      normalizedBedsById.set(bed.id, bed);
    });
  });

  return beds.map((bed) => normalizedBedsById.get(bed.id) ?? bed);
}

function normalizeBedPlacementsForRoom(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  wallOrder: WallId[] = WALL_OPTIONS.map((wall) => wall.id),
) {
  let nextBeds = normalizeBedOffsetsForWalls(beds, roomDimensions);

  for (let passIndex = 0; passIndex < nextBeds.length; passIndex += 1) {
    let didMoveBed = false;
    const orderedBeds = wallOrder.flatMap((wallId) =>
      getBedsForWall(nextBeds, wallId),
    );

    orderedBeds.forEach((bed) => {
      const targetBed =
        nextBeds.find((nextBed) => nextBed.id === bed.id) ?? bed;
      const allowedRanges = getAllowedBedCenterRanges(
        nextBeds,
        targetBed,
        roomDimensions,
      );
      const center = getClosestAllowedCenter(
        nextBeds,
        targetBed,
        allowedRanges,
        targetBed.offsetCm / 100,
        roomDimensions,
      );

      if (
        center === undefined ||
        Math.abs(center - targetBed.offsetCm / 100) <= BED_INTERVAL_EPSILON
      ) {
        return;
      }

      nextBeds = nextBeds.map((nextBed) =>
        nextBed.id === targetBed.id
          ? {
              ...nextBed,
              offsetCm: roundOffsetCentimeters(center * 100),
            }
          : nextBed,
      );
      didMoveBed = true;
    });

    if (!didMoveBed) {
      break;
    }
  }

  return nextBeds;
}

function getWallLayoutOrder(beds: WallBedConfig[], wallId: WallId) {
  return getBedsForWall(beds, wallId).sort((first, second) => {
    const offsetDifference = first.offsetCm - second.offsetCm;

    return offsetDifference === 0 ? first.id - second.id : offsetDifference;
  });
}

function getRoomLayoutSearchOrder(beds: WallBedConfig[], wallOrder: WallId[]) {
  return wallOrder.flatMap((wallId) => getWallLayoutOrder(beds, wallId));
}

function getRoomLayoutWallOrders(preferredWallOrder?: WallId[]) {
  const wallOrderPermutations: WallId[][] = [
    ["wall-a", "wall-b", "wall-c"],
    ["wall-a", "wall-c", "wall-b"],
    ["wall-b", "wall-a", "wall-c"],
    ["wall-b", "wall-c", "wall-a"],
    ["wall-c", "wall-a", "wall-b"],
    ["wall-c", "wall-b", "wall-a"],
  ];
  const preferredKey = preferredWallOrder?.join("|");

  return [
    ...(preferredWallOrder ? [preferredWallOrder] : []),
    ...wallOrderPermutations.filter(
      (wallOrder) => wallOrder.join("|") !== preferredKey,
    ),
  ];
}

function getOrderedSameWallCenterRanges(
  placedBeds: WallBedConfig[],
  targetBed: WallBedConfig,
  remainingSameWallBeds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
) {
  const targetWidth = getOccupiedBedWidth(targetBed);
  const wallLength = getWallLength(targetBed.wallId, roomDimensions);
  const { left: roomLeft, right: roomRight } =
    getWallUsableBounds(wallLength);
  const placedSameWallBeds = getBedsForWall(placedBeds, targetBed.wallId);
  const previousRight =
    placedSameWallBeds.length > 0
      ? Math.max(
          ...placedSameWallBeds.map((bed) => getBedInterval(bed).right),
        )
      : roomLeft;
  const remainingWidth = remainingSameWallBeds.reduce(
    (totalWidth, bed) => totalWidth + getOccupiedBedWidth(bed),
    0,
  );
  const min = previousRight + targetWidth / 2;
  const max = roomRight - remainingWidth - targetWidth / 2;

  return max >= min - BED_INTERVAL_EPSILON ? [{ min, max }] : [];
}

function getLayoutCenterRanges(
  placedBeds: WallBedConfig[],
  targetBed: WallBedConfig,
  remainingSameWallBeds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
) {
  let ranges = getOrderedSameWallCenterRanges(
    placedBeds,
    targetBed,
    remainingSameWallBeds,
    roomDimensions,
  );

  placedBeds
    .filter((bed) => bed.wallId !== targetBed.wallId)
    .forEach((bed) => {
      const forbiddenRanges = getForbiddenCenterRangesFromFootprints(
        targetBed,
        getBedFootprints(bed, roomDimensions),
        roomDimensions,
      );

      forbiddenRanges.forEach((forbiddenRange) => {
        ranges = subtractCenterRange(ranges, forbiddenRange);
      });
    });

  return ranges;
}

function getRoomLayoutCenterCandidates(
  ranges: CenterRange[],
  preferredCenter: number,
) {
  return getUniqueCenterCandidates(
    ranges.flatMap((range) => {
      const width = range.max - range.min;
      const clampedPreferredCenter = Math.min(
        range.max,
        Math.max(range.min, preferredCenter),
      );

      return [
        clampedPreferredCenter,
        range.min,
        range.max,
        range.min + OFFSET_CENTER_PRECISION,
        range.max - OFFSET_CENTER_PRECISION,
        ...ROOM_LAYOUT_CENTER_FRACTIONS.map(
          (fraction) => range.min + width * fraction,
        ),
      ];
    }),
  )
    .filter((center) => isCenterInRanges(center, ranges))
    .sort(
      (firstCenter, secondCenter) =>
        Math.abs(firstCenter - preferredCenter) -
        Math.abs(secondCenter - preferredCenter),
    )
    .slice(0, ROOM_LAYOUT_MAX_CENTER_CANDIDATES);
}

function solveOrderedBedLayout(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  wallOrder: WallId[],
) {
  const orderedBeds = getRoomLayoutSearchOrder(beds, wallOrder);

  function placeBed(
    bedIndex: number,
    placedBeds: WallBedConfig[],
  ): WallBedConfig[] | null {
    if (bedIndex >= orderedBeds.length) {
      const placedBedsById = new Map(
        placedBeds.map((bed) => [bed.id, bed] as const),
      );
      const nextBeds = beds.map((bed) => placedBedsById.get(bed.id) ?? bed);

      return areBedPlacementsValid(nextBeds, roomDimensions) ? nextBeds : null;
    }

    const targetBed = orderedBeds[bedIndex];
    const remainingSameWallBeds = orderedBeds
      .slice(bedIndex + 1)
      .filter((bed) => bed.wallId === targetBed.wallId);
    const ranges = getLayoutCenterRanges(
      placedBeds,
      targetBed,
      remainingSameWallBeds,
      roomDimensions,
    );
    const candidates = getRoomLayoutCenterCandidates(
      ranges,
      targetBed.offsetCm / 100,
    );

    for (const center of candidates) {
      const candidateBed = getBedWithCenter(targetBed, center);
      const nextPlacedBeds = [...placedBeds, candidateBed];

      if (!areBedPlacementsValid(nextPlacedBeds, roomDimensions)) {
        continue;
      }

      const result = placeBed(bedIndex + 1, nextPlacedBeds);

      if (result) {
        return result;
      }
    }

    return null;
  }

  return placeBed(0, []);
}

function findValidBedLayout(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  preferredWallOrder?: WallId[],
) {
  if (areBedPlacementsValid(beds, roomDimensions)) {
    return beds;
  }

  const wallOrders = getRoomLayoutWallOrders(preferredWallOrder);

  for (const wallOrder of wallOrders) {
    const solvedBeds = solveOrderedBedLayout(
      beds,
      roomDimensions,
      wallOrder,
    );

    if (solvedBeds) {
      return solvedBeds;
    }

    const normalizedBeds = normalizeBedPlacementsForRoom(
      beds,
      roomDimensions,
      wallOrder,
    );

    if (areBedPlacementsValid(normalizedBeds, roomDimensions)) {
      return normalizedBeds;
    }

    const solvedNormalizedBeds = solveOrderedBedLayout(
      normalizedBeds,
      roomDimensions,
      wallOrder,
    );

    if (solvedNormalizedBeds) {
      return solvedNormalizedBeds;
    }
  }

  return null;
}

function canBedFitType(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  bedType: BedType,
  roomDimensions: WallBedRoomDimensions,
) {
  return canBedFitTypeChange(
    beds,
    targetBed,
    bedType,
    roomDimensions,
  );
}

function getBedTypeAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  bedType: BedType,
  roomDimensions: WallBedRoomDimensions,
): BedTypeAvailability {
  const available = canBedFitType(
    beds,
    targetBed,
    bedType,
    roomDimensions,
  );

  return {
    available,
    unavailableReason: available ? null : "space",
  };
}

function canBedFitWall(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  wallId: WallId,
  roomDimensions: WallBedRoomDimensions,
) {
  if (targetBed.wallId === wallId) {
    return true;
  }

  return findBedWallPlacement(beds, targetBed, wallId, roomDimensions) !== null;
}

function getBedOffsetFromPositionCentimeters(
  bed: WallBedConfig,
  positionCm: number,
  roomWidth: number,
) {
  const roomLeft = -roomWidth / 2;
  const bedLeft = roomLeft + positionCm / 100;
  const metrics = getBedAssemblyMetrics(bed);
  const bedCenter = bedLeft + metrics.bedWidth / 2;
  const assemblyCenter = bedCenter - metrics.bedCenterOffset;

  return roundOffsetCentimeters(assemblyCenter * 100);
}

function getBedWallAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  return Object.fromEntries(
    WALL_OPTIONS.map((option) => [
      option.id,
      canBedFitWall(beds, targetBed, option.id, roomDimensions),
    ]),
  ) as WallAvailability;
}

function getBedSizeAvailabilityByOrientation(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  return Object.fromEntries(
    WALL_BED_ORIENTATION_OPTIONS.map((orientationOption) => [
      orientationOption.id,
      Object.fromEntries(
        VERTICAL_WALL_BED_SIZE_OPTIONS.map((sizeOption) => [
          sizeOption.id,
          getBedTypeAvailability(
            beds,
            targetBed,
            {
              orientation: orientationOption.id,
              size: sizeOption.id,
            },
            roomDimensions,
          ),
        ]),
      ) as BedSizeAvailability,
    ]),
  ) as BedSizeAvailabilityByOrientation;
}

function getRoomDimensionLowerBounds(beds: WallBedConfig[]) {
  const verticalSingleDimensions = VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE.single;
  const emptyRoomDimensions = EMPTY_ROOM_MINIMUM_BED_TYPES.map(
    getBedTypeDimensions,
  );
  const wallABeds = getBedsForWall(beds, "wall-a");
  const wallBBeds = getBedsForWall(beds, "wall-b");
  const wallCBeds = getBedsForWall(beds, "wall-c");
  const wallAWidthMinimum =
    wallABeds.length > 0
      ? getMinimumWallLengthForBeds(wallABeds)
      : 0;
  const wallBDepthMinimum =
    wallBBeds.length > 0
      ? getMinimumWallLengthForBeds(wallBBeds)
      : 0;
  const wallCDepthMinimum =
    wallCBeds.length > 0
      ? getMinimumWallLengthForBeds(wallCBeds)
      : 0;
  const wallAProjectionMinimum = getProjectionMinimumForSingleWall(wallABeds);
  const sideWallProjectionMinimum = getProjectionMinimumForOpposingWalls(
    wallBBeds,
    wallCBeds,
  );
  const widthMinimum =
    beds.length > 0
      ? Math.max(wallAWidthMinimum, sideWallProjectionMinimum)
      : Math.min(
          ...emptyRoomDimensions.map(getMinimumWallLengthForBedDimensions),
        );
  const heightMinimum =
    beds.length > 0
      ? Math.max(
          ...beds.map(getBedRequiredHeight),
        )
      : verticalSingleDimensions.cabinet.height + BED_ROOM_CLEARANCE;
  const depthMinimum =
    beds.length > 0
      ? Math.max(
          wallAProjectionMinimum,
          wallBDepthMinimum,
          wallCDepthMinimum,
        )
      : Math.min(...emptyRoomDimensions.map(getBedRequiredProjection));

  return {
    width: roundRoomDimensionMinimum(widthMinimum),
    height: roundRoomDimensionMinimum(heightMinimum),
    depth: roundRoomDimensionMinimum(depthMinimum),
  };
}

function findMinimumSolvableRoomDimension(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  dimension: "width" | "depth",
  lowerBounds: RoomDimensionMinimums,
) {
  const otherDimension = dimension === "width" ? "depth" : "width";
  const searchDimensions = {
    ...roomDimensions,
    [otherDimension]: Math.max(
      roomDimensions[otherDimension],
      lowerBounds[otherDimension],
    ),
    height: Math.max(roomDimensions.height, lowerBounds.height),
  };
  const lowerBoundCentimeters = Math.ceil(lowerBounds[dimension] * 100);
  const maxCentimeters = ROOM_DIMENSION_MAX_METERS * 100;
  const canSolveAtCentimeters = (centimeters: number) => {
    const candidateRoomDimensions = {
      ...searchDimensions,
      [dimension]: centimeters / 100,
    };

    if (beds.length > 0) {
      return findValidBedLayout(beds, candidateRoomDimensions) !== null;
    }

    return WALL_OPTIONS.some((wallOption) =>
      EMPTY_ROOM_MINIMUM_BED_TYPES.some(
        (bedType) =>
          findNextBedPlacementForWallAndType(
            [],
            candidateRoomDimensions,
            wallOption.id,
            bedType,
          ) !== null,
      ),
    );
  };

  if (canSolveAtCentimeters(lowerBoundCentimeters)) {
    return lowerBoundCentimeters / 100;
  }

  let lowCentimeters = lowerBoundCentimeters;
  let highCentimeters = Math.max(
    lowerBoundCentimeters,
    Math.ceil(searchDimensions[dimension] * 100),
  );

  if (!canSolveAtCentimeters(highCentimeters)) {
    highCentimeters = lowerBoundCentimeters;

    while (
      highCentimeters < maxCentimeters &&
      !canSolveAtCentimeters(highCentimeters)
    ) {
      highCentimeters = Math.min(
        maxCentimeters,
        Math.max(highCentimeters + 1, Math.ceil(highCentimeters * 1.2)),
      );
    }
  }

  if (!canSolveAtCentimeters(highCentimeters)) {
    return ROOM_DIMENSION_MAX_METERS;
  }

  while (lowCentimeters < highCentimeters) {
    const middleCentimeters = Math.floor(
      (lowCentimeters + highCentimeters) / 2,
    );

    if (canSolveAtCentimeters(middleCentimeters)) {
      highCentimeters = middleCentimeters;
    } else {
      lowCentimeters = middleCentimeters + 1;
    }
  }

  return lowCentimeters / 100;
}

function getRoomDimensionMinimums(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
): RoomDimensionMinimums {
  const lowerBounds = getRoomDimensionLowerBounds(beds);

  return {
    width: findMinimumSolvableRoomDimension(
      beds,
      roomDimensions,
      "width",
      lowerBounds,
    ),
    height: lowerBounds.height,
    depth: findMinimumSolvableRoomDimension(
      beds,
      roomDimensions,
      "depth",
      lowerBounds,
    ),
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
      isEmpty: false,
      message: createRoomDimensionMinimumMessage(minimumValue),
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
      message: createRoomDimensionMinimumMessage(minimumValue),
      value: 0,
    };
  }

  if (value > ROOM_DIMENSION_MAX_METERS) {
    return {
      isValid: false,
      isEmpty: false,
      message: createRoomDimensionMaximumMessage(ROOM_DIMENSION_MAX_METERS),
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

function getWallSearchOrder(preferredWallId: WallId) {
  const preferredIndex = WALL_OPTIONS.findIndex(
    (wall) => wall.id === preferredWallId,
  );
  const startIndex = Math.max(0, preferredIndex);

  return [
    ...WALL_OPTIONS.slice(startIndex),
    ...WALL_OPTIONS.slice(0, startIndex),
  ].map((wall) => wall.id);
}

function findNextBedPlacementForWallAndType(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  wallId: WallId,
  bedType: BedType,
): NewBedPlacement | null {
  const candidateBed = createBedWithType(-1, 0, bedType, wallId);
  const placement = findFixedNewBedPlacement(
    beds,
    candidateBed,
    roomDimensions,
  );

  if (!placement) {
    return null;
  }

  return {
    beds: placement.beds,
  };
}

function findNextBedPlacement(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
): NewBedPlacement | null {
  const preferredWallId =
    beds.length > 0 ? beds[beds.length - 1].wallId : WALL_OPTIONS[0].id;
  const preferredType: BedType =
    beds.length > 0
      ? getBedType(beds[beds.length - 1])
      : {
          orientation: "vertical",
          size: DEFAULT_VERTICAL_WALL_BED_SIZE,
        };
  const wallSearchOrder = getWallSearchOrder(preferredWallId);
  const bedTypeSearchOrder = getBedTypeSearchOrder(preferredType);

  for (const wallId of wallSearchOrder) {
    for (const bedType of bedTypeSearchOrder) {
      const placement = findNextBedPlacementForWallAndType(
        beds,
        roomDimensions,
        wallId,
        bedType,
      );

      if (placement) {
        return placement;
      }
    }
  }

  return null;
}

function findNextStandaloneCabinetPlacement(
  cabinets: WallBedConfig[],
  cabinetType: CabinetOptionId,
  roomDimensions: WallBedRoomDimensions,
): NewBedPlacement | null {
  const preferredWallId =
    cabinets.length > 0
      ? cabinets[cabinets.length - 1].wallId
      : WALL_OPTIONS[0].id;

  for (const wallId of getWallSearchOrder(preferredWallId)) {
    const candidateCabinet = createStandaloneCabinetGroup(
      -1,
      cabinetType,
      0,
      wallId,
    );
    const placement = findFixedNewBedPlacement(
      cabinets,
      candidateCabinet,
      roomDimensions,
    );

    if (placement) {
      return { beds: placement.beds };
    }
  }

  return null;
}

type TopCornerCameraButtonProps = {
  compact?: boolean;
  isActive: boolean;
  onToggle: () => void;
  small?: boolean;
};

function TopCornerCameraButton({
  compact = false,
  isActive,
  onToggle,
  small = false,
}: TopCornerCameraButtonProps) {
  return (
    <button
      className={`flex shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
        small
          ? "h-10 w-10 desktop-landscape:h-12 desktop-landscape:w-12"
          : compact
            ? "h-10 w-10"
            : "h-12 w-12 sm:h-14 sm:w-14"
      } ${
        isActive
          ? "border-[#8ca084] bg-[#dfe8dc] text-[#22352b]"
          : "border-[#d3ddd0] bg-[#fdfcf8] text-[#405a49] hover:bg-[#eef3eb]"
      }`}
      type="button"
      aria-label={
        isActive
          ? "Reset room camera view"
          : "Zoom out from the wall currently in view"
      }
      aria-pressed={isActive}
      onClick={onToggle}
    >
      <svg
        className={
          small
            ? "h-5 w-5 desktop-landscape:h-6 desktop-landscape:w-6"
            : compact
              ? "h-5 w-5"
              : "h-6 w-6 sm:h-7 sm:w-7"
        }
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.25 15.25 4.5 4.5" />
        <path d="M7.5 10.5h6" />
      </svg>
    </button>
  );
}

type RoomDimensionControlsProps = {
  inputValues: RoomDimensionInputValues;
  onInputCommit: (dimension: RoomDimensionId) => void;
  onInputChange: (dimension: RoomDimensionId, value: string) => void;
  validation: Record<RoomDimensionId, RoomDimensionValidation>;
};

type AdaptiveRoomDimensionInputProps = {
  ariaDescribedBy: string;
  ariaLabel: string;
  isInvalid: boolean;
  onBlur: () => void;
  onChange: (value: string) => void;
  value: string;
};

type RoomDimensionInputSizing = {
  gap: number;
  inputWidth: number;
  unitFontSize: number;
  valueFontSize: number;
};

function AdaptiveRoomDimensionInput({
  ariaDescribedBy,
  ariaLabel,
  isInvalid,
  onBlur,
  onChange,
  value,
}: AdaptiveRoomDimensionInputProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const unitRef = useRef<HTMLSpanElement>(null);
  const [sizing, setSizing] = useState<RoomDimensionInputSizing>({
    gap: ROOM_DIMENSION_VALUE_UNIT_GAP_PX,
    inputWidth: 32,
    unitFontSize:
      ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX *
      ROOM_DIMENSION_UNIT_FONT_RATIO,
    valueFontSize: ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX,
  });

  const updateSizing = useCallback(() => {
    const container = containerRef.current;
    const input = inputRef.current;
    const unit = unitRef.current;

    if (!container || !input || !unit) {
      return;
    }

    const availableWidth = Math.max(0, container.clientWidth - 2);

    if (availableWidth <= 0) {
      return;
    }

    const measuredValue = value.trim() || "0";
    const valueStyle = window.getComputedStyle(input);
    const unitStyle = window.getComputedStyle(unit);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    const maximumUnitFontSize =
      ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX *
      ROOM_DIMENSION_UNIT_FONT_RATIO;
    let valueWidthAtMaximum =
      measuredValue.length * ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX * 0.62;
    let unitWidthAtMaximum = maximumUnitFontSize * 1.25;

    if (context) {
      context.font = `${valueStyle.fontStyle} ${valueStyle.fontWeight} ${ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX}px ${valueStyle.fontFamily}`;
      valueWidthAtMaximum = context.measureText(measuredValue).width + 2;
      context.font = `${unitStyle.fontStyle} ${unitStyle.fontWeight} ${maximumUnitFontSize}px ${unitStyle.fontFamily}`;
      unitWidthAtMaximum = context.measureText("cm").width + 1;
    }

    const requiredWidthAtMaximum =
      valueWidthAtMaximum +
      ROOM_DIMENSION_VALUE_UNIT_GAP_PX +
      unitWidthAtMaximum;
    const minimumScale =
      ROOM_DIMENSION_VALUE_MIN_FONT_SIZE_PX /
      ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX;
    const scale = Math.max(
      minimumScale,
      Math.min(1, availableWidth / requiredWidthAtMaximum),
    );
    const valueFontSize =
      ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX * scale;
    const unitFontSize = maximumUnitFontSize * scale;
    const gap = ROOM_DIMENSION_VALUE_UNIT_GAP_PX * scale;
    const scaledUnitWidth = unitWidthAtMaximum * scale;
    const maximumInputWidth = Math.max(
      8,
      availableWidth - scaledUnitWidth - gap,
    );
    const inputWidth = Math.max(
      8,
      Math.min(valueWidthAtMaximum * scale, maximumInputWidth),
    );
    const nextSizing = {
      gap,
      inputWidth,
      unitFontSize,
      valueFontSize,
    };

    setSizing((currentSizing) =>
      Object.keys(nextSizing).every(
        (key) =>
          Math.abs(
            currentSizing[key as keyof RoomDimensionInputSizing] -
              nextSizing[key as keyof RoomDimensionInputSizing],
          ) < 0.2,
      )
        ? currentSizing
        : nextSizing,
    );
  }, [value]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    let animationFrameId: number | null = null;

    const scheduleSizingUpdate = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      animationFrameId = requestAnimationFrame(() => {
        animationFrameId = null;
        updateSizing();
      });
    };
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(scheduleSizingUpdate);

    scheduleSizingUpdate();

    if (container) {
      resizeObserver?.observe(container);
    }

    window.addEventListener("resize", scheduleSizingUpdate);
    window.visualViewport?.addEventListener("resize", scheduleSizingUpdate);

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      resizeObserver?.disconnect();
      window.removeEventListener("resize", scheduleSizingUpdate);
      window.visualViewport?.removeEventListener(
        "resize",
        scheduleSizingUpdate,
      );
    };
  }, [updateSizing]);

  return (
    <span
      ref={containerRef}
      className="flex w-full min-w-0 items-center justify-center overflow-hidden"
      style={{ columnGap: `${sizing.gap}px` }}
    >
      <input
        ref={inputRef}
        className="h-6 min-w-0 border-0 bg-transparent p-0 text-center font-sans font-semibold leading-none text-[#30483b] outline-none placeholder:text-[#98a491] sm:h-[1.65rem] desktop-landscape:h-7"
        inputMode="text"
        size={1}
        type="text"
        value={value}
        aria-describedby={ariaDescribedBy}
        aria-invalid={isInvalid}
        aria-label={ariaLabel}
        style={{
          fontSize: `${sizing.valueFontSize}px`,
          width: `${sizing.inputWidth}px`,
        }}
        onBlur={onBlur}
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onBlur();
          }
        }}
      />
      <span
        ref={unitRef}
        className="shrink-0 whitespace-nowrap font-sans font-semibold leading-none text-[#596d60]"
        style={{ fontSize: `${sizing.unitFontSize}px` }}
        aria-hidden="true"
      >
        cm
      </span>
    </span>
  );
}

function RoomDimensionControls({
  inputValues,
  onInputCommit,
  onInputChange,
  validation,
}: RoomDimensionControlsProps) {
  const validationMessage = ROOM_DIMENSION_FIELDS.map(
    (field) => validation[field.id],
  ).find((fieldValidation) => !fieldValidation.isValid)?.message;

  return (
    <div
      className="min-w-0 flex-1"
      role="group"
      aria-label="Room measurements in centimeters"
    >
      <div className="ml-auto grid w-[90%] min-w-0 grid-cols-3 items-start gap-x-1 sm:gap-x-1.5">
        {ROOM_DIMENSION_FIELDS.map((field) => {
          const fieldValidation = validation[field.id];
          const isInvalid =
            !fieldValidation.isValid && !fieldValidation.isEmpty;
          const messageId = `room-${field.id}-message`;

          return (
            <label
              key={field.id}
              className={`grid min-w-0 grid-rows-[auto_auto] items-center justify-items-center ${
                isInvalid ? "[&_input]:!text-[#b86a5d]" : ""
              }`}
            >
              <span className={ROOM_DIMENSION_LABEL_CLASS}>
                <span className="desktop-landscape:hidden">
                  {field.mobileLabel}
                </span>
                <span className="hidden desktop-landscape:inline">
                  {field.label}
                </span>
              </span>
              <span className="row-start-2 inline-flex h-10 w-full max-w-[5.25rem] min-w-0 items-center justify-center rounded-full border border-[#ccd9c8] bg-[#fdfcf8] px-1.5 sm:h-11 sm:px-2">
                <AdaptiveRoomDimensionInput
                  value={inputValues[field.id]}
                  ariaLabel={`${field.label} in centimeters`}
                  isInvalid={isInvalid}
                  ariaDescribedBy={messageId}
                  onBlur={() => onInputCommit(field.id)}
                  onChange={(value) =>
                    onInputChange(field.id, value)
                  }
                />
              </span>
              <span id={messageId} className="sr-only">
                {isInvalid ? fieldValidation.message : ""}
              </span>
            </label>
          );
        })}
      </div>

      {validationMessage ? (
        <p
          className="mt-1 font-sans text-[0.62rem] font-medium leading-tight text-[#9a463a]"
          aria-live="polite"
        >
          {validationMessage}
        </p>
      ) : null}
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

type WallSelectorDropdownProps = {
  availability: WallAvailability;
  bedName: string;
  onChange: (wallId: WallId) => void;
  onOpenChange?: (isOpen: boolean) => void;
  value: WallId;
};

function WallSelectorDropdown({
  availability,
  bedName,
  onChange,
  onOpenChange,
  value,
}: WallSelectorDropdownProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const selectedLabel = getWallLabel(value);
  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    scrollOpenDropdownIntoView(dropdownRef.current);

    const closeIfOutside = (event: PointerEvent | FocusEvent) => {
      const target = event.target;

      if (target instanceof Node && rootRef.current?.contains(target)) {
        return;
      }

      closeDropdown();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDropdown();
        buttonRef.current?.focus();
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
  }, [closeDropdown, isOpen]);

  return (
    <div
      ref={rootRef}
      className="relative w-[5.25rem] min-w-0 max-w-full sm:w-[7.25rem]"
    >
      <button
        ref={buttonRef}
        className="group flex h-9 w-full min-w-0 cursor-pointer items-center gap-1 px-0 font-sans text-xs font-bold leading-none text-[#30483b] transition-colors hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:gap-1.5"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`${bedName} wall: ${selectedLabel}`}
        onClick={() => {
          if (isOpen) {
            closeDropdown();

            return;
          }

          setIsOpen(true);
          onOpenChange?.(true);
        }}
      >
        <span className="flex h-8 min-w-0 items-center rounded-full bg-[#eaf0e6] px-2.5 transition-colors group-hover:bg-[#dfe8dc]">
          <span className="min-w-0 truncate text-left">{selectedLabel}</span>
        </span>
        <span className="shrink-0 text-[#6d7d6f]">
          <ChevronIcon
            className="h-3.5 w-3.5"
            direction={isOpen ? "down" : "up"}
          />
        </span>
      </button>

      {isOpen ? (
        <div
          ref={dropdownRef}
          className="absolute bottom-[calc(100%+0.45rem)] left-0 z-[1200] w-32 rounded-[1rem] border border-[#ccd9c8] bg-[#fdfcf8] p-1.5 shadow-[0_18px_42px_rgba(48,72,59,0.18)]"
          role="listbox"
          aria-label={`${bedName} wall options`}
        >
          {WALL_OPTIONS.map((option) => {
            const isSelected = option.id === value;
            const isAvailable = availability[option.id];

            return (
              <button
                key={option.id}
                className={`flex h-9 w-full items-center justify-between rounded-[0.7rem] px-2.5 font-sans text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                  !isAvailable
                    ? "cursor-not-allowed text-[#9aa394] opacity-60"
                    : isSelected
                      ? "bg-[#dfe8dc] text-[#22352b]"
                      : "text-[#30483b] hover:bg-[#eef3eb]"
                }`}
                type="button"
                role="option"
                aria-disabled={!isAvailable}
                aria-selected={isSelected}
                disabled={!isAvailable}
                onClick={() => {
                  if (!isAvailable) {
                    return;
                  }

                  onChange(option.id);
                  closeDropdown();
                }}
              >
                <span>{option.label}</span>
                {!isAvailable ? (
                  <span className="ml-2 text-[0.65rem] font-semibold">
                    No space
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
  maxFontSize?: number;
  minFontSize?: number;
  text: string;
};

function AdaptivePillLabel({
  align = "center",
  maxFontSize = PILL_LABEL_MAX_FONT_SIZE_PX,
  minFontSize = PILL_LABEL_MIN_FONT_SIZE_PX,
  text,
}: AdaptivePillLabelProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [fontSize, setFontSize] = useState(maxFontSize);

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
      context.font = `${computedStyle.fontStyle} ${computedStyle.fontWeight} ${maxFontSize}px ${computedStyle.fontFamily}`;
      textWidthAtMaxFontSize = context.measureText(text).width + 1;
    }

    const nextFontSize =
      textWidthAtMaxFontSize <= availableWidth
        ? maxFontSize
        : Math.max(
            minFontSize,
            Math.min(
              maxFontSize,
              (availableWidth / textWidthAtMaxFontSize) *
                maxFontSize,
            ),
          );

    setFontSize((currentFontSize) =>
      Math.abs(currentFontSize - nextFontSize) < 0.2
        ? currentFontSize
        : nextFontSize,
    );
  }, [maxFontSize, minFontSize, text]);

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
  ariaDescribedBy?: string;
  ariaLabel: string;
  id: string;
  isInvalid: boolean;
  onBlur: () => void;
  onChange: (value: string) => void;
  value: string;
};

function AdaptiveOffsetInput({
  ariaDescribedBy,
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
      aria-describedby={ariaDescribedBy}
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
  className?: string;
  label: string;
  onChange: (textureUrl: string) => void;
  onOpenChange?: (isOpen: boolean) => void;
  textures: BedTextureOption[];
  value: string;
};
type TexturePalettePosition = {
  left: number;
  maxHeight: number;
  top: number;
};

function TexturePicker({
  className = "w-[5.25rem] max-w-full sm:w-[7.25rem]",
  label,
  onChange,
  onOpenChange,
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
  const updateOpenState = useCallback(
    (nextIsOpen: boolean) => {
      setIsOpen(nextIsOpen);
      onOpenChange?.(nextIsOpen);
    },
    [onOpenChange],
  );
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

    const viewportPadding = FLOATING_DROPDOWN_VIEWPORT_PADDING_PX;
    const paletteWidth = 224;
    const preferredMaxHeight = TEXTURE_PALETTE_PREFERRED_MAX_HEIGHT_PX;
    const buttonBounds = button.getBoundingClientRect();
    const spaceAbove = buttonBounds.top - viewportPadding;
    const paletteContentHeight =
      paletteRef.current?.scrollHeight ?? preferredMaxHeight;
    const availableHeight = Math.max(
      96,
      Math.min(preferredMaxHeight, spaceAbove - 8),
    );
    const paletteHeight = Math.min(paletteContentHeight, availableHeight);
    const top = Math.max(
      viewportPadding,
      buttonBounds.top - paletteHeight - 8,
    );
    const maxLeft = Math.max(
      viewportPadding,
      window.innerWidth - paletteWidth - viewportPadding,
    );
    const left = Math.min(
      Math.max(viewportPadding, buttonBounds.right - paletteWidth),
      maxLeft,
    );

    setPalettePosition({
      left,
      maxHeight: availableHeight,
      top,
    });
  }, []);

  useLayoutEffect(() => {
    if (isOpen) {
      updatePalettePosition();
      scrollOpenFloatingDropdownAboveIntoView(
        buttonRef.current,
        paletteRef.current,
        TEXTURE_PALETTE_PREFERRED_MAX_HEIGHT_PX,
      );
    }
  }, [isOpen, updatePalettePosition]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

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

      updateOpenState(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        updateOpenState(false);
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
  }, [isOpen, updateOpenState, updatePalettePosition]);
  const paletteStyle = {
    left: `${palettePosition.left}px`,
    maxHeight: `${palettePosition.maxHeight}px`,
    top: `${palettePosition.top}px`,
  } satisfies CSSProperties;

  return (
    <div className={`relative min-w-0 ${className}`}>
      <button
        ref={buttonRef}
        className="flex h-9 w-full min-w-0 cursor-pointer items-center justify-end gap-1 px-1 font-sans text-xs font-bold leading-none text-[#30483b] transition-colors hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:gap-1.5 sm:px-2"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`${label}: ${selectedTextureName}`}
        onClick={() => updateOpenState(!isOpen)}
      >
        <span className="min-w-0 truncate text-left">Color</span>
        <span className="shrink-0 text-[#6d7d6f]">
          <ChevronIcon
            className="h-3.5 w-3.5"
            direction={isOpen ? "down" : "up"}
          />
        </span>
      </button>

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={paletteRef}
              className="fixed z-[3000] w-[14rem] overflow-y-auto rounded-[1.15rem] border border-[#ccd9c8] bg-[#fdfcf8] p-2 shadow-[0_18px_42px_rgba(48,72,59,0.18)] [scrollbar-color:#b0b0b0_transparent] [scrollbar-width:thin]"
              style={paletteStyle}
              role="listbox"
              aria-label={`${label} options`}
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
                        updateOpenState(false);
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

type PaletteSegmentedToggleProps<TValue extends string | number> = {
  ariaLabel: string;
  compact?: boolean;
  hasError?: boolean;
  onChange: (value: TValue) => void;
  options: ReadonlyArray<{
    disabled?: boolean;
    disabledDescription?: string;
    icon?: ReactNode;
    id: TValue;
    label: string;
  }>;
  value: TValue | null;
};

function PaletteSegmentedToggle<TValue extends string | number>({
  ariaLabel,
  compact = false,
  hasError = false,
  onChange,
  options,
  value,
}: PaletteSegmentedToggleProps<TValue>) {
  const selectedIndex = options.findIndex((option) => option.id === value);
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
      className={`relative grid w-full overflow-hidden rounded-full border bg-[#fdfcf8] font-sans text-[0.72rem] font-semibold text-[#30483b] sm:text-[0.84rem] ${
        hasError ? "border-[#b86a5d]" : "border-[#d3ddd0]"
      } ${
        compact ? "h-11" : "h-12"
      }`}
      style={gridStyle}
      role="group"
      aria-label={ariaLabel}
      aria-invalid={hasError || undefined}
    >
      {selectedIndex >= 0 ? (
        <span
          className="absolute inset-y-1 rounded-full bg-[#dfe8dc] transition-[left] duration-300 ease-out"
          style={sliderStyle}
          aria-hidden="true"
        />
      ) : null}
      {options.map((option) => {
        const isSelected = option.id === value;

        return (
          <button
            key={option.id}
            className={`relative z-10 flex h-full min-w-0 items-center justify-center rounded-full px-1 text-center leading-[1.05] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-2 ${
              option.disabled
                ? "cursor-not-allowed text-[#9aa394] opacity-65"
                : "hover:text-[#22352b]"
            }`}
            type="button"
            aria-disabled={option.disabled || undefined}
            aria-label={
              option.disabled && option.disabledDescription
                ? `${option.label}, ${option.disabledDescription}`
                : undefined
            }
            aria-pressed={isSelected}
            disabled={option.disabled}
            title={option.disabled ? option.disabledDescription : undefined}
            onClick={() => onChange(option.id)}
          >
            <span className="flex min-w-0 items-center justify-center gap-1.5">
              <span>{option.label}</span>
              {option.icon ? (
                <span className="shrink-0" aria-hidden="true">
                  {option.icon}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

type WallBedTypeDropdownProps = {
  bedName: string;
  onOpenChange?: (isOpen: boolean) => void;
  onTypeChange: (
    orientation: BedOrientation,
    size: VerticalWallBedSize,
  ) => boolean;
  orientation: BedOrientation;
  size: VerticalWallBedSize;
  sizeAvailabilityByOrientation: BedSizeAvailabilityByOrientation;
  useStackedLayout: boolean;
};

function getBedTypeUnavailableMessage(
  reason: BedTypeUnavailabilityReason | null,
) {
  if (reason === "not-implemented") {
    return "Not available yet";
  }

  return "Insufficient space";
}

function WallBedTypeDropdown({
  bedName,
  onOpenChange,
  onTypeChange,
  orientation,
  size,
  sizeAvailabilityByOrientation,
  useStackedLayout,
}: WallBedTypeDropdownProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [previewOrientation, setPreviewOrientation] =
    useState<BedOrientation>(orientation);
  const selectedOrientationLabel =
    WALL_BED_ORIENTATION_OPTIONS.find((option) => option.id === orientation)
      ?.label ?? orientation;
  const selectedSizeLabel =
    VERTICAL_WALL_BED_SIZE_OPTIONS.find((option) => option.id === size)?.label ??
    size;
  const selectedLabel = `${selectedOrientationLabel} ${selectedSizeLabel}`;
  const previewSizeAvailability =
    sizeAvailabilityByOrientation[previewOrientation];
  const unavailableSizeIndexes = VERTICAL_WALL_BED_SIZE_OPTIONS.flatMap(
    (option, index) =>
      previewSizeAvailability[option.id].available ? [] : [index],
  );
  const firstUnavailableSizeIndex = unavailableSizeIndexes[0] ?? 0;
  const lastUnavailableSizeIndex =
    unavailableSizeIndexes[unavailableSizeIndexes.length - 1] ??
    VERTICAL_WALL_BED_SIZE_OPTIONS.length - 1;
  const hasSeparatedUnavailableSizes = unavailableSizeIndexes.some(
    (index, position) =>
      position > 0 && index !== unavailableSizeIndexes[position - 1] + 1,
  );
  const unavailableMessageStartIndex = hasSeparatedUnavailableSizes
    ? 0
    : firstUnavailableSizeIndex;
  const unavailableMessageEndIndex = hasSeparatedUnavailableSizes
    ? VERTICAL_WALL_BED_SIZE_OPTIONS.length - 1
    : lastUnavailableSizeIndex;
  const unavailabilityMessages = ([
    "not-implemented",
    "space",
  ] as const).flatMap(
    (reason) => {
      const hasUnavailableSize = VERTICAL_WALL_BED_SIZE_OPTIONS.some(
        (option) =>
          previewSizeAvailability[option.id].unavailableReason === reason,
      );

      return !hasUnavailableSize
        ? []
        : [
            {
              message: getBedTypeUnavailableMessage(reason),
              reason,
            },
          ];
    },
  );
  const paletteClassName = `${BED_OPTION_PALETTE_CLASS} ${
    useStackedLayout
      ? "inset-x-[-0.75rem] sm:inset-x-[-1rem] desktop-landscape:inset-x-[-2.125rem]"
      : "left-[-0.75rem] w-[calc(200%+2.125rem)] sm:left-[-1rem] sm:w-[calc(200%+2.625rem)] desktop-landscape:left-[-2.125rem] desktop-landscape:w-[calc(200%+4.875rem)]"
  }`;
  const openDropdown = useCallback(() => {
    setPreviewOrientation(orientation);
    setIsOpen(true);
    onOpenChange?.(true);
  }, [onOpenChange, orientation]);
  const closeDropdown = useCallback(() => {
    setPreviewOrientation(orientation);
    setIsOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange, orientation]);

  useEffect(() => {
    setPreviewOrientation(orientation);
  }, [orientation]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    scrollOpenDropdownIntoView(paletteRef.current);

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

      closeDropdown();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDropdown();
        buttonRef.current?.focus();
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
  }, [closeDropdown, isOpen]);

  return (
    <div className={`relative min-w-0 ${isOpen ? "z-[1100]" : "z-0"}`}>
      <button
        ref={buttonRef}
        className={BED_CONTROL_FIELD_CLASS}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`${bedName} type`}
        onClick={() => {
          if (isOpen) {
            closeDropdown();

            return;
          }

          openDropdown();
        }}
      >
        <AdaptivePillLabel
          maxFontSize={BED_TYPE_PILL_LABEL_MAX_FONT_SIZE_PX}
          text={selectedLabel}
        />
        <span className="shrink-0 text-[#6d7d6f]">
          <ChevronIcon isOpen={isOpen} />
        </span>
      </button>

      {isOpen ? (
        <div
          ref={paletteRef}
          className={paletteClassName}
          role="dialog"
          aria-label={`${bedName} type options`}
        >
          <div>
            <PaletteSegmentedToggle
              ariaLabel={`${bedName} orientation`}
              value={previewOrientation}
              options={WALL_BED_ORIENTATION_OPTIONS}
              onChange={(nextOrientation) => {
                setPreviewOrientation(nextOrientation);

                const nextAvailability =
                  sizeAvailabilityByOrientation[nextOrientation][size];

                if (!nextAvailability.available) {
                  return;
                }

                onTypeChange(nextOrientation, size);
              }}
            />
          </div>

          <div className="mt-3">
            <PaletteSegmentedToggle
              ariaLabel={`${bedName} size`}
              value={previewOrientation === orientation ? size : null}
              options={VERTICAL_WALL_BED_SIZE_OPTIONS.map((option) => {
                const availability = previewSizeAvailability[option.id];

                return {
                  ...option,
                  disabled: !availability.available,
                  disabledDescription: getBedTypeUnavailableMessage(
                    availability.unavailableReason,
                  ),
                };
              })}
              onChange={(nextSize) => {
                onTypeChange(previewOrientation, nextSize);
              }}
            />
            {unavailabilityMessages.length > 0 ? (
              <div
                className="mt-1.5 grid"
                style={{
                  gridTemplateColumns: `repeat(${VERTICAL_WALL_BED_SIZE_OPTIONS.length}, minmax(0, 1fr))`,
                }}
              >
                {unavailabilityMessages.map(
                  ({ message, reason }) => (
                    <p
                      key={reason}
                      className="px-1 text-center font-sans text-[0.68rem] font-bold leading-tight text-[#9a463a]"
                      style={{
                        gridColumn: `${unavailableMessageStartIndex + 1} / ${unavailableMessageEndIndex + 2}`,
                      }}
                      role="status"
                    >
                      {message}
                    </p>
                  ),
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

type CabinetDoorDropdownProps = {
  allowSplitDoor: boolean;
  cabinet: WallBedCabinetConfig;
  disabled?: boolean;
  fullDoorLabel: string;
  onChange: (doorStyle: CabinetDoorStyle) => void;
  onOpenChange?: (isOpen: boolean) => void;
  useStackedLayout: boolean;
};

function CabinetDoorDropdown({
  allowSplitDoor,
  cabinet,
  disabled = false,
  fullDoorLabel,
  onChange,
  onOpenChange,
  useStackedLayout,
}: CabinetDoorDropdownProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const selectedLabel =
    cabinet.doorStyle === "half"
      ? "Split-door"
      : cabinet.doorStyle === "full"
        ? fullDoorLabel
        : "No door";
  const paletteClassName = `${BED_OPTION_PALETTE_CLASS} ${
    useStackedLayout
      ? "inset-x-0"
      : "left-0 w-[calc(200%+0.375rem)] sm:w-[calc(200%+0.625rem)]"
  }`;
  const openDropdown = useCallback(() => {
    setIsOpen(true);
    onOpenChange?.(true);
  }, [onOpenChange]);
  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    scrollOpenDropdownIntoView(paletteRef.current);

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

      closeDropdown();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDropdown();
        buttonRef.current?.focus();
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
  }, [closeDropdown, isOpen]);

  return (
    <div className={`relative min-w-0 ${isOpen ? "z-[1100]" : "z-0"}`}>
      <button
        ref={buttonRef}
        className={`${BED_CONTROL_FIELD_CLASS} ${
          disabled
            ? "cursor-not-allowed opacity-60 hover:bg-[#fdfcf8]"
            : ""
        }`}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`${cabinet.name} door`}
        disabled={disabled}
        onClick={() => {
          if (isOpen) {
            closeDropdown();

            return;
          }

          openDropdown();
        }}
      >
        <AdaptivePillLabel text={selectedLabel} />
        {disabled ? null : (
          <span className="shrink-0 text-[#6d7d6f]">
            <ChevronIcon isOpen={isOpen} />
          </span>
        )}
      </button>

      {isOpen ? (
        <div
          ref={paletteRef}
          className={paletteClassName}
          role="dialog"
          aria-label={`${cabinet.name} door options`}
        >
          <PaletteSegmentedToggle
            ariaLabel={`${cabinet.name} door`}
            value={cabinet.doorStyle}
            options={[
              { id: "none", label: "No door" },
              ...(allowSplitDoor
                ? [{ id: "half" as const, label: "Split-door" }]
                : []),
              { id: "full", label: fullDoorLabel },
            ]}
            onChange={onChange}
          />
        </div>
      ) : null}
    </div>
  );
}

type SideCabinetHeightToggleProps = {
  cabinet: WallBedSideCabinetConfig;
  standalone?: boolean;
  onChange: (height: SideCabinetHeight) => boolean;
};

function SideCabinetHeightToggle({
  cabinet,
  standalone = false,
  onChange,
}: SideCabinetHeightToggleProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <div className="min-w-0">
      <PaletteSegmentedToggle
        compact
        ariaLabel={`${cabinet.name} height`}
        hasError={hasError}
        value={cabinet.height}
        options={
          standalone
            ? [
                { id: "short", label: "Normal (200 cm)" },
                { id: "tall", label: "Tall (240 cm)" },
              ]
            : [
                { id: "tall", label: "Tall" },
                { id: "short", label: "Short" },
              ]
        }
        onChange={(height) => {
          const didChangeHeight = onChange(height);

          setHasError(!didChangeHeight);
        }}
      />
      {hasError ? (
        <span
          className="mt-2 block text-center font-sans text-[0.68rem] font-bold leading-tight text-[#9a463a]"
          role="status"
        >
          Insufficient room height.
        </span>
      ) : null}
    </div>
  );
}

type SideCabinetPlacementToggleProps = {
  availability: SideCabinetPlacementAvailability;
  onChange: (placement: SideCabinetPlacement) => void;
  value: SideCabinetPlacement | null;
};

function SideCabinetPlacementToggle({
  availability,
  onChange,
  value,
}: SideCabinetPlacementToggleProps) {
  const options = [
    {
      id: "left" as const,
      label: "Left side",
      disabled: !availability.left,
      disabledDescription: "Insufficient space",
    },
    {
      id: "right" as const,
      label: "Right side",
      disabled: !availability.right,
      disabledDescription: "Insufficient space",
    },
  ];

  return (
    <PaletteSegmentedToggle
      ariaLabel="Side cabinet position"
      value={value}
      options={options}
      onChange={onChange}
    />
  );
}

function SwapIcon() {
  return (
    <svg
      className="h-3.5 w-3.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m17 3 4 4-4 4" />
      <path d="M3 7h18" />
      <path d="m7 21-4-4 4-4" />
      <path d="M21 17H3" />
    </svg>
  );
}

type ThumbnailClothesHangerProps = {
  drop: number;
  left: number;
  right: number;
  scale?: number;
  top: number;
};

function ThumbnailClothesHanger({
  drop,
  left,
  right,
  scale = 1,
  top,
}: ThumbnailClothesHangerProps) {
  const centerX = (left + right) / 2;
  const hangerHalfWidth = Math.min((right - left) * 0.36, 5.6) * scale;
  const railY = top + drop;
  const hangerRailY = railY + 0.9 * scale;
  const hangerNeckY = railY + 2.65 * scale;
  const hangerBottomY = hangerNeckY + 4 * scale;

  return (
    <>
      <path
        d={`M${centerX} ${hangerNeckY}C${centerX + 0.12 * scale} ${hangerNeckY - 0.58 * scale} ${centerX + 1.4 * scale} ${hangerRailY + 0.32 * scale} ${centerX + 1.4 * scale} ${hangerRailY - 0.55 * scale}C${centerX + 1.4 * scale} ${hangerRailY - 1.5 * scale} ${centerX + 0.66 * scale} ${hangerRailY - 2 * scale} ${centerX - 0.14 * scale} ${hangerRailY - 2 * scale}C${centerX - 0.94 * scale} ${hangerRailY - 2 * scale} ${centerX - 1.42 * scale} ${hangerRailY - 1.45 * scale} ${centerX - 1.42 * scale} ${hangerRailY - 0.78 * scale}V${hangerRailY + 0.55 * scale}`}
        strokeWidth="0.65"
      />
      <path
        d={`M${centerX} ${hangerNeckY}L${centerX - hangerHalfWidth} ${hangerBottomY}H${centerX + hangerHalfWidth}L${centerX} ${hangerNeckY}`}
        strokeWidth="0.65"
      />
    </>
  );
}

function SideCabinetOptionIcon({ type }: { type: CabinetOptionId }) {
  return (
    <svg
      className="h-full w-full p-2 text-[#6f806f]"
      viewBox="0 0 40 50"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <rect x="8" y="3" width="24" height="44" rx="2" />
      {type === "cabinet-1" ? (
        <path d="M8 11.8h24M8 20.6h24M8 29.4h24M8 38.2h24" />
      ) : (
        <>
          <ThumbnailClothesHanger
            drop={3.4}
            left={12.5}
            right={27.5}
            top={3}
          />
          {type === "cabinet-3" ? (
            <path d="M8 29.4h24M8 38.2h24" />
          ) : null}
        </>
      )}
    </svg>
  );
}

function SimpleVerticalSideAccessoryIcon({
  type,
}: {
  type: SimpleVerticalSideAccessoryType;
}) {
  return (
    <svg
      className="h-full w-full p-2 text-[#6f806f]"
      viewBox="0 0 40 50"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      {type === "three-side-shelves" ? (
        [3, 16, 29, 42].map((y) => (
          <rect
            key={`simple-vertical-side-shelf-thumbnail-${y}`}
            x="5"
            y={y}
            width="30"
            height="3"
            rx="0.6"
          />
        ))
      ) : (
        <>
          <ThumbnailClothesHanger
            drop={4.2}
            left={6}
            right={34}
            scale={2}
            top={3}
          />
          {[33, 41].map((y) => (
            <rect
              key={`simple-vertical-hanger-shelf-thumbnail-${y}`}
              x="6"
              y={y}
              width="28"
              height="2"
              rx="0.5"
            />
          ))}
        </>
      )}
    </svg>
  );
}

function OverbedOptionIcon({
  bed,
  type,
}: {
  bed: WallBedConfig;
  type: HorizontalOverbedCabinetType;
}) {
  if (isSimpleHorizontalOverbedShelfType(type)) {
    const isSplit = type === "split-wall-shelf";
    const shelfX = 7;
    const shelfWidth = isSplit ? 31 : 66;

    return (
      <svg
        className="h-full w-full p-2 text-[#6f806f]"
        viewBox="0 0 80 48"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        {[7, 21, 35].map((y) => (
          <rect
            key={`simple-overbed-thumbnail-shelf-${y}`}
            x={shelfX}
            y={y}
            width={shelfWidth}
            height="3"
            rx="0.6"
          />
        ))}
        {isSplit ? (
          <ThumbnailClothesHanger
            drop={1.98}
            left={43}
            right={76}
            scale={1.8}
            top={7}
          />
        ) : null}
      </svg>
    );
  }

  const cabinetDimensions = getBedDimensions(bed).cabinet;
  const cabinetHeight =
    bed.orientation === "horizontal"
      ? CABINET_TOP_LEVEL - cabinetDimensions.height
      : VERTICAL_TOP_CABINET_HEIGHT;
  const cabinetRatio = cabinetDimensions.width / cabinetHeight;
  const frameWidth = 68;
  const frameHeight = Math.min(36, frameWidth / cabinetRatio);
  const frameX = (80 - frameWidth) / 2;
  const frameY = (48 - frameHeight) / 2;
  const frameBottom = frameY + frameHeight;
  const frameRight = frameX + frameWidth;
  const isStandard = type === TOP_WALL_BED_CABINET_OPTION.id;
  const isHorizontalSingleStandard =
    isStandard && bed.orientation === "horizontal" && bed.size === "single";
  const isHorizontalTwinStandard =
    isStandard && bed.orientation === "horizontal" && bed.size === "twin";
  const standardColumnCount =
    bed.orientation === "vertical"
      ? bed.size === "queen"
        ? 4
        : bed.size === "single"
          ? 2
          : 3
      : bed.size === "queen"
        ? 3
        : bed.size === "simple"
          ? 4
          : 2;
  const verticalDividers = (
    count: number,
    startY = frameY,
    endY = frameBottom,
  ) =>
    Array.from({ length: count - 1 }, (_, index) => {
      const x = frameX + (frameWidth * (index + 1)) / count;

      return <line key={`vertical-${count}-${index}`} x1={x} x2={x} y1={startY} y2={endY} />;
    });
  const horizontalDividers = (
    count: number,
    startX = frameX,
    endX = frameRight,
  ) =>
    Array.from({ length: count - 1 }, (_, index) => {
      const y = frameY + (frameHeight * (index + 1)) / count;

      return <line key={`horizontal-${count}-${index}`} x1={startX} x2={endX} y1={y} y2={y} />;
    });

  return (
    <svg
      className="h-full w-full p-2 text-[#6f806f]"
      viewBox="0 0 80 48"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <rect
        x={frameX}
        y={frameY}
        width={frameWidth}
        height={frameHeight}
        rx={Math.min(2, frameHeight * 0.12)}
      />
      {type === "bookshelf-overbed" ? (
        <>
          {verticalDividers(3)}
          {horizontalDividers(3)}
        </>
      ) : isStandard ? (
        <>
          {verticalDividers(standardColumnCount)}
          {isHorizontalSingleStandard ? horizontalDividers(3) : null}
          {isHorizontalTwinStandard ? horizontalDividers(2) : null}
        </>
      ) : type === "split-overbed" ? (
        <>
          {verticalDividers(2)}
          {horizontalDividers(3, frameX, frameX + frameWidth / 2)}
          <ThumbnailClothesHanger
            drop={Math.min(3.4, frameHeight * 0.2)}
            left={frameX + frameWidth * 0.57}
            right={frameX + frameWidth * 0.93}
            top={frameY}
          />
        </>
      ) : (
        <>
          <line
            x1={frameX}
            x2={frameRight}
            y1={frameY + frameHeight * 0.8}
            y2={frameY + frameHeight * 0.8}
          />
          <line
            x1={frameX + frameWidth / 2}
            x2={frameX + frameWidth / 2}
            y1={frameY}
            y2={frameY + frameHeight * 0.8}
          />
          <line
            x1={frameX}
            x2={frameRight}
            y1={frameY + frameHeight * 0.4}
            y2={frameY + frameHeight * 0.4}
          />
          <line
            x1={frameX + frameWidth / 3}
            x2={frameX + frameWidth / 3}
            y1={frameY + frameHeight * 0.8}
            y2={frameBottom}
          />
          <line
            x1={frameX + (frameWidth * 2) / 3}
            x2={frameX + (frameWidth * 2) / 3}
            y1={frameY + frameHeight * 0.8}
            y2={frameBottom}
          />
        </>
      )}
    </svg>
  );
}

type AddCabinetDropdownProps = {
  bed: WallBedConfig;
  bedName: string;
  onAddCabinet: (
    cabinetType: CabinetOptionId,
    placement: CabinetPlacement,
    overbedType?: HorizontalOverbedCabinetType,
  ) => boolean;
  onOpenChange?: (isOpen: boolean) => void;
  overbedAvailability: OverbedSwapAvailability;
  placementAvailabilityByType: CabinetPlacementAvailabilityByType;
  thumbnails: WallBedThumbnailGroups["cabinets"];
};

function AddCabinetDropdown({
  bed,
  bedName,
  onAddCabinet,
  onOpenChange,
  overbedAvailability,
  placementAvailabilityByType,
  thumbnails,
}: AddCabinetDropdownProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const isSimpleHorizontalBed =
    bed.orientation === "horizontal" && bed.size === "simple";
  const isSimpleVerticalBed =
    bed.orientation === "vertical" && bed.size === "simple";
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] =
    useState<CabinetCategory | null>(null);
  const [cabinetPlacement, setCabinetPlacement] =
    useState<SideCabinetPlacement | null>(null);
  const [selectedCabinetId, setSelectedCabinetId] =
    useState<CabinetOptionId | null>(null);
  const [selectedOverbedType, setSelectedOverbedType] =
    useState<HorizontalOverbedCabinetType | null>(null);
  const sideCabinetOptions = isSimpleVerticalBed
    ? SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS.map((option) => ({
        id: option.cabinetType,
        label: option.label,
        simpleAccessory: option.id as SimpleVerticalSideAccessoryType,
      }))
    : WALL_BED_CABINET_OPTIONS.map((option) => ({
        id: option.id,
        label: option.label,
        simpleAccessory: null,
      }));
  const selectedCabinetLabel = selectedCabinetId
    ? sideCabinetOptions.find((option) => option.id === selectedCabinetId)
        ?.label ?? getCabinetLabel(selectedCabinetId)
    : null;
  const placementAvailability = selectedCabinetId
    ? placementAvailabilityByType[selectedCabinetId]
    : null;
  const currentThumbnails =
    thumbnails[
      selectedCategory === "overbed" ? "top" : (cabinetPlacement ?? "left")
    ] ?? {};
  const sideCabinetAvailable = Object.values(
    placementAvailabilityByType,
  ).some((availability) => availability.left || availability.right);
  const sideCategoryLabel = isSimpleVerticalBed
    ? "Side shelf"
    : "Side cabinet";
  const overbedOptions = getOverbedOptions(bed);
  const overbedCategoryLabel = isSimpleHorizontalBed
    ? "Overbed Shelf"
    : getOverbedLabel(TOP_WALL_BED_CABINET_OPTION.id, bed);
  const overbedCabinetAvailable = overbedOptions.some(
    (option) => overbedAvailability[option.id],
  );
  const shouldShowAddButton =
    (selectedCategory === "side" &&
      selectedCabinetId !== null &&
      cabinetPlacement !== null) ||
    (selectedCategory === "overbed" && selectedOverbedType !== null);
  const canAddSelectedCabinet =
    selectedCategory === "side"
      ? Boolean(
          cabinetPlacement && placementAvailability?.[cabinetPlacement],
        )
      : selectedCategory === "overbed" && selectedOverbedType
        ? overbedAvailability[selectedOverbedType]
        : false;
  const addButtonLabel =
    selectedCategory === "side"
      ? canAddSelectedCabinet
        ? `Add ${selectedCabinetLabel}`
        : "Insufficient space"
      : selectedOverbedType && canAddSelectedCabinet
        ? `Add ${getOverbedLabel(selectedOverbedType, bed)}`
        : selectedOverbedType
          ? "Insufficient ceiling height"
          : "Add cabinet";

  useLayoutEffect(() => {
    if (!isOpen) {
      return;
    }

    scrollOpenDropdownIntoView(paletteRef.current);
  }, [
    cabinetPlacement,
    isOpen,
    selectedCabinetId,
    selectedCategory,
    selectedOverbedType,
  ]);

  const triggerId = `bed-${bedName.replace(/\s+/g, "-").toLowerCase()}-cabinet-button`;
  const paletteClassName = `${BED_OPTION_PALETTE_CLASS} inset-x-[-0.75rem] sm:inset-x-[-1rem] desktop-landscape:inset-x-[-2.125rem]`;
  const openDropdown = useCallback(() => {
    setSelectedCategory(isSimpleHorizontalBed ? "overbed" : "side");
    setSelectedCabinetId(null);
    setSelectedOverbedType(null);
    setCabinetPlacement(null);
    setIsOpen(true);
    onOpenChange?.(true);
  }, [isSimpleHorizontalBed, onOpenChange]);
  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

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

      closeDropdown();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDropdown();
        buttonRef.current?.focus();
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
  }, [closeDropdown, isOpen]);

  return (
    <div className="min-w-0">
      <div className={`relative min-w-0 ${isOpen ? "z-[1100]" : "z-0"}`}>
        <button
          id={triggerId}
          ref={buttonRef}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#ccd9c8] bg-[#fdfcf8] px-4 font-sans text-sm font-bold text-[#30483b] transition-colors hover:bg-[#eef3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          type="button"
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          onClick={() => {
            if (isOpen) {
              closeDropdown();

              return;
            }

            openDropdown();
          }}
        >
          <span>Add cabinet</span>
          <span className="text-[#6d7d6f]">
            <ChevronIcon isOpen={isOpen} />
          </span>
        </button>

        {isOpen ? (
          <div
            ref={paletteRef}
            className={paletteClassName}
            role="dialog"
            aria-labelledby={triggerId}
          >
            <PaletteSegmentedToggle
              ariaLabel="Cabinet category"
              value={selectedCategory}
              options={
                isSimpleHorizontalBed
                  ? [
                      {
                        id: "overbed",
                        label: overbedCategoryLabel,
                        disabled: !overbedCabinetAvailable,
                        disabledDescription:
                          `${overbedCategoryLabel} already added or insufficient ceiling height`,
                      },
                    ]
                  : isSimpleVerticalBed
                    ? [
                        {
                          id: "side",
                          label: sideCategoryLabel,
                          disabled: !sideCabinetAvailable,
                          disabledDescription:
                            `${sideCategoryLabel} already added or insufficient space`,
                        },
                      ]
                  : [
                      {
                        id: "side",
                        label: sideCategoryLabel,
                        disabled: !sideCabinetAvailable,
                        disabledDescription: "Insufficient space",
                      },
                      {
                        id: "overbed",
                        label: overbedCategoryLabel,
                        disabled: !overbedCabinetAvailable,
                        disabledDescription:
                          `${overbedCategoryLabel} already added or insufficient ceiling height`,
                      },
                    ]
              }
              onChange={(category) => {
                setSelectedCategory(category);
                setSelectedCabinetId(null);
                setSelectedOverbedType(null);
                setCabinetPlacement(null);
              }}
            />

            {selectedCategory ? (
              <div
                className={`mt-3 grid gap-2 ${
                  isSimpleHorizontalBed ? "grid-cols-2" : "grid-cols-3"
                }`}
              >
                {selectedCategory === "side"
                  ? sideCabinetOptions.map((option) => {
                      const isSelected = option.id === selectedCabinetId;
                      const thumbnailUrl = option.simpleAccessory
                        ? undefined
                        : currentThumbnails[option.label];
                      const optionAvailability =
                        placementAvailabilityByType[option.id];
                      const isAvailable =
                        optionAvailability.left || optionAvailability.right;

                      return (
                        <button
                          key={option.id}
                          className={`min-w-0 rounded-xl p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                            isSelected
                              ? "bg-[#dfe8dc]"
                              : "hover:bg-[#eef3eb]"
                          } ${isAvailable ? "text-[#30483b]" : "cursor-not-allowed text-[#899487] opacity-65"}`}
                          type="button"
                          aria-disabled={!isAvailable || undefined}
                          aria-label={`${option.label}${
                            isAvailable ? "" : ". Insufficient space"
                          }`}
                          aria-pressed={isSelected}
                          disabled={!isAvailable}
                          onClick={() => {
                            setSelectedCabinetId(option.id);
                            setCabinetPlacement((currentPlacement) => {
                              if (
                                currentPlacement &&
                                optionAvailability[currentPlacement]
                              ) {
                                return currentPlacement;
                              }

                              return optionAvailability.left
                                ? "left"
                                : optionAvailability.right
                                  ? "right"
                                  : null;
                            });
                          }}
                        >
                          <span
                            className="flex w-full items-center justify-center rounded-lg border border-[#c4d0bc] bg-white"
                            style={{
                              ...createThumbnailPreviewStyle(thumbnailUrl),
                              aspectRatio: "4 / 5",
                            }}
                            aria-hidden="true"
                          >
                            {option.simpleAccessory ? (
                              <SimpleVerticalSideAccessoryIcon
                                type={option.simpleAccessory}
                              />
                            ) : thumbnailUrl ? null : (
                              <SideCabinetOptionIcon type={option.id} />
                            )}
                          </span>
                          <span className="mt-1.5 block break-words text-center font-sans text-[0.64rem] font-bold leading-tight">
                            {option.label}
                          </span>
                        </button>
                      );
                    })
                  : overbedOptions.map((option) => {
                      const isSelected = option.id === selectedOverbedType;
                      const isAvailable = overbedAvailability[option.id];
                      const optionLabel = getOverbedLabel(option.id, bed);
                      const unavailableDescription =
                        "Insufficient ceiling height";
                      return (
                        <button
                          key={option.id}
                          className={`min-w-0 rounded-xl p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                            isSelected
                              ? "bg-[#dfe8dc]"
                              : "hover:bg-[#eef3eb]"
                          } ${isAvailable ? "text-[#30483b]" : "text-[#899487]"}`}
                          style={
                            overbedOptions.length === 1
                              ? { gridColumnStart: 2 }
                              : undefined
                          }
                          type="button"
                          aria-label={`${optionLabel}${
                            isAvailable ? "" : `. ${unavailableDescription}`
                          }`}
                          aria-pressed={isSelected}
                          onClick={() => setSelectedOverbedType(option.id)}
                        >
                          <span
                            className="flex w-full items-center justify-center rounded-lg border border-[#c4d0bc] bg-white"
                            style={{ aspectRatio: "5 / 3" }}
                          >
                            <OverbedOptionIcon bed={bed} type={option.id} />
                          </span>
                          <span className="mt-1.5 block break-words text-center font-sans text-[0.64rem] font-bold leading-tight">
                            {optionLabel}
                          </span>
                          {!isAvailable ? (
                            <span className="mt-1 block text-center font-sans text-[0.56rem] font-semibold leading-tight text-[#8a655d]">
                              {unavailableDescription}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
              </div>
            ) : null}

            {selectedCategory === "side" &&
            selectedCabinetId &&
            placementAvailability ? (
              <div className="mt-3">
                <SideCabinetPlacementToggle
                  availability={placementAvailability}
                  value={cabinetPlacement}
                  onChange={setCabinetPlacement}
                />
              </div>
            ) : null}

            {shouldShowAddButton ? (
              <button
                className={`mt-3 h-11 w-full rounded-full border px-4 font-sans text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8] ${
                  canAddSelectedCabinet
                    ? "border-[#30483b] bg-[#30483b] text-[#fdfcf8] hover:bg-[#22352b]"
                    : "cursor-not-allowed border-[#e1e4dc] bg-[#efede7] text-[#9aa394]"
                }`}
                type="button"
                aria-disabled={!canAddSelectedCabinet}
                disabled={!canAddSelectedCabinet}
                onClick={() => {
                  if (!canAddSelectedCabinet) {
                    return;
                  }

                  const didAddCabinet =
                    selectedCategory === "side" &&
                    selectedCabinetId &&
                    cabinetPlacement
                      ? onAddCabinet(selectedCabinetId, cabinetPlacement)
                      : selectedCategory === "overbed" && selectedOverbedType
                        ? onAddCabinet(
                            WALL_BED_CABINET_OPTIONS[0].id,
                            "top",
                            selectedOverbedType,
                          )
                        : false;

                  if (!didAddCabinet) {
                    return;
                  }

                  closeDropdown();
                  buttonRef.current?.focus();
                }}
              >
                {addButtonLabel}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

type StandaloneCabinetAddDropdownProps = {
  availability: Record<CabinetOptionId, boolean>;
  compactParent?: boolean;
  onAdd: (cabinetType: CabinetOptionId) => boolean;
};

function StandaloneCabinetAddDropdown({
  availability,
  compactParent = false,
  onAdd,
}: StandaloneCabinetAddDropdownProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<CabinetOptionId | null>(null);
  const closeDropdown = useCallback(() => setIsOpen(false), []);

  useLayoutEffect(() => {
    if (isOpen) {
      scrollOpenDropdownIntoView(paletteRef.current);
    }
  }, [isOpen, selectedType]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const closeIfOutside = (event: PointerEvent | FocusEvent) => {
      const target = event.target;

      if (
        target instanceof Node &&
        (buttonRef.current?.contains(target) || paletteRef.current?.contains(target))
      ) {
        return;
      }

      closeDropdown();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDropdown();
        buttonRef.current?.focus();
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
  }, [closeDropdown, isOpen]);

  return (
    <div className={`relative min-w-0 ${isOpen ? "z-[2100]" : "z-0"}`}>
      <button
        ref={buttonRef}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#ccd9c8] bg-[#fdfcf8] px-3 font-sans text-sm font-bold text-[#30483b] shadow-[0_8px_18px_rgba(48,72,59,0.05)] transition-colors hover:bg-[#eef3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => {
          if (isOpen) {
            closeDropdown();
          } else {
            setSelectedType(null);
            setIsOpen(true);
          }
        }}
      >
        <span>Add wardrobe</span>
        <span className="text-[#6d7d6f]">
          <ChevronIcon isOpen={isOpen} />
        </span>
      </button>

      {isOpen ? (
        <div
          ref={paletteRef}
          className={`${BED_OPTION_PALETTE_CLASS} ${
            compactParent
              ? "right-0 w-[calc(200%+0.75rem)]"
              : "inset-x-0"
          }`}
          role="dialog"
          aria-label="Choose a cabinet model"
        >
          <div className="grid grid-cols-3 gap-2">
            {WALL_BED_CABINET_OPTIONS.map((option) => {
              const isAvailable = availability[option.id];
              const isSelected = selectedType === option.id;

              return (
                <button
                  key={option.id}
                  className={`min-w-0 rounded-xl p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                    isSelected ? "bg-[#dfe8dc]" : "hover:bg-[#eef3eb]"
                  } ${
                    isAvailable
                      ? "text-[#30483b]"
                      : "cursor-not-allowed text-[#899487] opacity-65"
                  }`}
                  type="button"
                  aria-disabled={!isAvailable || undefined}
                  aria-pressed={isSelected}
                  disabled={!isAvailable}
                  onClick={() => setSelectedType(option.id)}
                >
                  <span
                    className="flex w-full items-center justify-center rounded-lg border border-[#c4d0bc] bg-white"
                    style={{ aspectRatio: "4 / 5" }}
                    aria-hidden="true"
                  >
                    <SideCabinetOptionIcon type={option.id} />
                  </span>
                  <span className="mt-1.5 block break-words text-center font-sans text-[0.64rem] font-bold leading-tight">
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedType ? (
            <button
              className="mt-3 h-11 w-full rounded-full border border-[#30483b] bg-[#30483b] px-4 font-sans text-sm font-bold text-[#fdfcf8] transition-colors hover:bg-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8]"
              type="button"
              onClick={() => {
                if (!onAdd(selectedType)) {
                  return;
                }

                closeDropdown();
                buttonRef.current?.focus();
              }}
            >
              Add {getCabinetLabel(selectedType)}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

type CabinetSwapControlProps = {
  availability: CabinetSwapAvailability;
  cabinet: WallBedSideCabinetConfig;
  onOpenChange?: (isOpen: boolean) => void;
  onPlacementChange: (placement: SideCabinetPlacement) => boolean;
  onSwap: (cabinetId: number, cabinetType: CabinetOptionId) => boolean;
  placementAvailability: SideCabinetPlacementAvailability;
  thumbnails: ThumbnailUrlMap;
};

function CabinetSwapControl({
  availability,
  cabinet,
  onOpenChange,
  onPlacementChange,
  onSwap,
  placementAvailability,
  thumbnails,
}: CabinetSwapControlProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const swapOptions = WALL_BED_CABINET_OPTIONS.filter(
    (option) => option.id !== cabinet.type,
  );
  const closeSwapOptions = useCallback(() => {
    setIsOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    scrollOpenDropdownIntoView(paletteRef.current);

    const closeIfOutside = (event: PointerEvent | FocusEvent) => {
      const target = event.target;

      if (target instanceof Node && rootRef.current?.contains(target)) {
        return;
      }

      closeSwapOptions();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeSwapOptions();
        buttonRef.current?.focus();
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
  }, [closeSwapOptions, isOpen]);

  return (
    <div
      ref={rootRef}
      className={`absolute left-0 top-2 ${
        isOpen ? "z-[1200]" : "z-10"
      }`}
    >
      <button
        ref={buttonRef}
        className="flex h-7 items-center gap-1 rounded-full border border-[#ccd9c8] bg-[#fdfcf8] px-2 font-sans text-[0.65rem] font-bold leading-none text-[#405a49] transition-colors hover:bg-[#eef3eb] hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`Change ${cabinet.name} style`}
        onClick={() => {
          const nextIsOpen = !isOpen;

          setIsOpen(nextIsOpen);
          onOpenChange?.(nextIsOpen);
        }}
      >
        <SwapIcon />
        <span>Change</span>
      </button>

      {isOpen ? (
        <div
          ref={paletteRef}
          className="absolute left-0 top-[calc(100%+0.45rem)] flex w-28 flex-col gap-1.5 rounded-[1rem] border border-[#ccd9c8] bg-[#fdfcf8] p-1.5 shadow-[0_18px_42px_rgba(48,72,59,0.18)]"
          role="dialog"
          aria-label={`Swap ${cabinet.name} style options`}
        >
          {swapOptions.map((option) => {
            const isAvailable = availability[option.id];
            const thumbnailUrl = thumbnails[option.label];

            return (
              <button
                key={option.id}
                className={`w-full rounded-xl p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                  isAvailable
                    ? "text-[#30483b] hover:bg-[#eef3eb]"
                    : "cursor-not-allowed text-[#9aa394] opacity-55"
                }`}
                type="button"
                aria-disabled={!isAvailable}
                aria-label={
                  isAvailable
                    ? `Swap ${cabinet.name} to ${option.label}`
                    : `Cannot swap ${cabinet.name} to ${option.label}: insufficient space`
                }
                disabled={!isAvailable}
                title={isAvailable ? undefined : "Insufficient space"}
                onClick={() => {
                  if (!isAvailable || !onSwap(cabinet.id, option.id)) {
                    return;
                  }

                  closeSwapOptions();
                  buttonRef.current?.focus();
                }}
              >
                <span
                  className="flex w-full items-center justify-center rounded-lg border border-[#c4d0bc] bg-white"
                  style={{
                    ...createThumbnailPreviewStyle(thumbnailUrl),
                    aspectRatio: "4 / 5",
                  }}
                  aria-hidden="true"
                >
                  {thumbnailUrl ? null : (
                    <SideCabinetOptionIcon type={option.id} />
                  )}
                </span>
                <span className="mt-1.5 block break-words text-center font-sans text-[0.64rem] font-bold leading-tight">
                  {option.label}
                </span>
              </button>
            );
          })}
          <div
            className="grid h-8 grid-cols-2 overflow-hidden rounded-full border border-[#d3ddd0] bg-white p-0.5 font-sans text-[0.68rem] font-bold text-[#30483b]"
            role="group"
            aria-label={`${cabinet.name} position`}
          >
            {(
              [
                { id: "left", label: "L", name: "Left" },
                { id: "right", label: "R", name: "Right" },
              ] as const
            ).map((option) => {
              const isSelected = cabinet.placement === option.id;
              const isAvailable = placementAvailability[option.id];

              return (
                <button
                  key={option.id}
                  className={`flex min-w-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                    isSelected
                      ? "bg-[#dfe8dc] text-[#22352b]"
                      : isAvailable
                        ? "hover:bg-[#eef3eb]"
                        : "cursor-not-allowed text-[#9aa394] opacity-55"
                  }`}
                  type="button"
                  aria-label={`${option.name} position${
                    isAvailable ? "" : ", insufficient space"
                  }`}
                  aria-pressed={isSelected}
                  disabled={!isAvailable}
                  title={isAvailable ? option.name : "Insufficient space"}
                  onClick={() => onPlacementChange(option.id)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

type SimpleVerticalSideAccessorySwapControlProps = {
  availability: CabinetSwapAvailability;
  cabinet: WallBedSideCabinetConfig & {
    simpleAccessory: SimpleVerticalSideAccessoryType;
  };
  onOpenChange?: (isOpen: boolean) => void;
  onSwap: (cabinetId: number, cabinetType: CabinetOptionId) => boolean;
};

function SimpleVerticalSideAccessorySwapControl({
  availability,
  cabinet,
  onOpenChange,
  onSwap,
}: SimpleVerticalSideAccessorySwapControlProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const swapOptions = SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS.filter(
    (option) => option.id !== cabinet.simpleAccessory,
  );
  const closeSwapOptions = useCallback(() => {
    setIsOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    scrollOpenDropdownIntoView(paletteRef.current);

    const closeIfOutside = (event: PointerEvent | FocusEvent) => {
      const target = event.target;

      if (target instanceof Node && rootRef.current?.contains(target)) {
        return;
      }

      closeSwapOptions();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeSwapOptions();
        buttonRef.current?.focus();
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
  }, [closeSwapOptions, isOpen]);

  return (
    <div
      ref={rootRef}
      className={`absolute left-0 top-2 ${isOpen ? "z-[1200]" : "z-10"}`}
    >
      <button
        ref={buttonRef}
        className="flex h-7 items-center gap-1 rounded-full border border-[#ccd9c8] bg-[#fdfcf8] px-2 font-sans text-[0.65rem] font-bold leading-none text-[#405a49] transition-colors hover:bg-[#eef3eb] hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`Change ${cabinet.name} style`}
        onClick={() => {
          const nextIsOpen = !isOpen;

          setIsOpen(nextIsOpen);
          onOpenChange?.(nextIsOpen);
        }}
      >
        <SwapIcon />
        <span>Change</span>
      </button>

      {isOpen ? (
        <div
          ref={paletteRef}
          className="absolute left-0 top-[calc(100%+0.45rem)] flex w-32 flex-col gap-1.5 rounded-[1rem] border border-[#ccd9c8] bg-[#fdfcf8] p-1.5 shadow-[0_18px_42px_rgba(48,72,59,0.18)]"
          role="listbox"
          aria-label={`Swap ${cabinet.name} style options`}
        >
          {swapOptions.map((option) => {
            const isAvailable = availability[option.cabinetType];

            return (
              <button
                key={option.id}
                className={`w-full rounded-xl p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                  isAvailable
                    ? "text-[#30483b] hover:bg-[#eef3eb]"
                    : "cursor-not-allowed text-[#9aa394] opacity-55"
                }`}
                type="button"
                role="option"
                aria-disabled={!isAvailable}
                aria-selected={false}
                disabled={!isAvailable}
                title={isAvailable ? undefined : "Insufficient space"}
                onClick={() => {
                  if (
                    !isAvailable ||
                    !onSwap(cabinet.id, option.cabinetType)
                  ) {
                    return;
                  }

                  closeSwapOptions();
                  buttonRef.current?.focus();
                }}
              >
                <span
                  className="mx-auto block w-full rounded-lg border border-[#c4d0bc] bg-white"
                  style={{ aspectRatio: "4 / 5" }}
                  aria-hidden="true"
                >
                  <SimpleVerticalSideAccessoryIcon type={option.id} />
                </span>
                <span className="mt-1.5 block break-words text-center font-sans text-[0.64rem] font-bold leading-tight">
                  {option.label}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

type SimpleVerticalSideAccessoryControlSectionProps = {
  availability: CabinetSwapAvailability;
  cabinet: WallBedSideCabinetConfig & {
    simpleAccessory: SimpleVerticalSideAccessoryType;
  };
  onOpenChange?: (isOpen: boolean) => void;
  onPlacementChange: (placement: SideCabinetPlacement) => boolean;
  onRemove: () => void;
  onSwap: (cabinetId: number, cabinetType: CabinetOptionId) => boolean;
  placementAvailability: SideCabinetPlacementAvailability;
};

function SimpleVerticalSideAccessoryControlSection({
  availability,
  cabinet,
  onOpenChange,
  onPlacementChange,
  onRemove,
  onSwap,
  placementAvailability,
}: SimpleVerticalSideAccessoryControlSectionProps) {
  return (
    <section className="relative mt-2 border-t-2 border-[#d4decf] pt-5">
      <SimpleVerticalSideAccessorySwapControl
        availability={availability}
        cabinet={cabinet}
        onOpenChange={onOpenChange}
        onSwap={onSwap}
      />
      <div
        className={`relative flex min-h-7 min-w-0 items-center justify-center px-12 sm:px-24 ${CABINET_CARD_TITLE_CLASS}`}
      >
        <AdaptivePillLabel
          maxFontSize={CABINET_CARD_TITLE_MAX_FONT_SIZE_PX}
          text={cabinet.name}
        />
      </div>

      <button
        className="absolute right-0 top-2 flex h-7 w-7 items-center justify-center rounded-full text-[#7a6a61] transition-colors hover:bg-[#f3e9e3] hover:text-[#8c4b3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]"
        type="button"
        aria-label={`Remove ${cabinet.name}`}
        onClick={onRemove}
      >
        <CloseIcon />
      </button>

      <div className="mt-4">
        <SideCabinetPlacementToggle
          availability={placementAvailability}
          value={cabinet.placement}
          onChange={onPlacementChange}
        />
      </div>
    </section>
  );
}

type CabinetControlSectionProps = {
  bed: WallBedConfig;
  cabinetPlacementAvailability: SideCabinetPlacementAvailability;
  cabinetSwapAvailability: CabinetSwapAvailability;
  cabinet: WallBedSideCabinetConfig;
  onDoorStyleChange: (
    cabinetId: number,
    doorStyle: CabinetDoorStyle,
  ) => void;
  onDoorOpenChange?: (isOpen: boolean) => void;
  onHeightChange: (
    cabinetId: number,
    height: SideCabinetHeight,
  ) => boolean;
  onPlacementChange: (
    cabinetId: number,
    placement: SideCabinetPlacement,
  ) => boolean;
  onRemove: (cabinetId: number) => void;
  onSwap: (cabinetId: number, cabinetType: CabinetOptionId) => boolean;
  onSwapOpenChange?: (isOpen: boolean) => void;
  onWidthChange: (cabinetId: number, widthCm: number) => boolean;
  thumbnails: ThumbnailUrlMap;
  useStackedLayout: boolean;
};

function CabinetControlSection({
  bed,
  cabinetPlacementAvailability,
  cabinetSwapAvailability,
  cabinet,
  onDoorOpenChange,
  onDoorStyleChange,
  onHeightChange,
  onPlacementChange,
  onRemove,
  onSwap,
  onSwapOpenChange,
  onWidthChange,
  thumbnails,
  useStackedLayout,
}: CabinetControlSectionProps) {
  const [hasWidthError, setHasWidthError] = useState(false);
  const widthErrorId = `cabinet-${cabinet.id}-width-error`;
  const usesStandaloneWidthSlider = Boolean(bed.standaloneCabinet);
  const widthOptions: readonly number[] = usesStandaloneWidthSlider
    ? getStandaloneCabinetWidthOptionsCm()
    : getCabinetWidthOptionsCm(cabinet.type);
  const minimumWidthCm = widthOptions[0];
  const maximumWidthCm = widthOptions.at(-1);
  const stepWidth = (direction: -1 | 1) => {
    const currentWidthIndex = widthOptions.indexOf(cabinet.widthCm);
    const requestedWidthCm = widthOptions[currentWidthIndex + direction];

    if (requestedWidthCm === undefined) {
      return;
    }

    setHasWidthError(!onWidthChange(cabinet.id, requestedWidthCm));
  };

  return (
    <section className="relative mt-2 border-t-2 border-[#d4decf] pt-5">
      <CabinetSwapControl
        availability={cabinetSwapAvailability}
        cabinet={cabinet}
        onOpenChange={onSwapOpenChange}
        onPlacementChange={(placement) =>
          onPlacementChange(cabinet.id, placement)
        }
        onSwap={onSwap}
        placementAvailability={cabinetPlacementAvailability}
        thumbnails={thumbnails}
      />
      <div
        className={`relative flex min-h-7 min-w-0 items-center justify-center px-20 sm:px-24 ${CABINET_CARD_TITLE_CLASS}`}
      >
        <AdaptivePillLabel
          maxFontSize={CABINET_CARD_TITLE_MAX_FONT_SIZE_PX}
          text={cabinet.name}
        />
      </div>

      <button
        className="absolute right-0 top-2 flex h-7 w-7 items-center justify-center rounded-full text-[#7a6a61] transition-colors hover:bg-[#f3e9e3] hover:text-[#8c4b3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]"
        type="button"
        aria-label={`Remove ${cabinet.name}`}
        onClick={() => onRemove(cabinet.id)}
      >
        <CloseIcon />
      </button>

      <div
        className={`relative mt-4 grid w-full self-center gap-1.5 sm:gap-2.5 ${
          useStackedLayout
            ? "grid-cols-1"
            : "grid-cols-2"
        }`}
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={BED_PARAMETER_LABEL_CLASS}>Door</span>
          <CabinetDoorDropdown
            allowSplitDoor={isSideCabinetSplitDoorAvailable(bed, cabinet)}
            cabinet={cabinet}
            fullDoorLabel="Full-door"
            onChange={(doorStyle) =>
              onDoorStyleChange(cabinet.id, doorStyle)
            }
            onOpenChange={onDoorOpenChange}
            useStackedLayout={useStackedLayout}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex min-h-4 items-center justify-center gap-1.5 px-1">
            <span className={BED_PARAMETER_LABEL_CLASS}>Width</span>
          </div>
          {usesStandaloneWidthSlider || cabinet.type === "cabinet-1" ? (
            <div
              className={`flex h-11 min-w-0 items-center gap-0.5 rounded-full border bg-[#fdfcf8] px-1 transition-colors sm:gap-1.5 sm:px-1.5 ${
                hasWidthError
                  ? "border-[#b86a5d] ring-2 ring-[#e9c7c0]"
                  : "border-[#ccd9c8] focus-within:border-[#8ca084]"
              }`}
              role="group"
              aria-label={`${cabinet.name} width`}
              aria-describedby={hasWidthError ? widthErrorId : undefined}
              aria-invalid={hasWidthError}
            >
              <button
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#405a49] transition-colors hover:bg-[#eef3eb] hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#405a49] sm:h-8 sm:w-8"
                type="button"
                aria-label={`Decrease ${cabinet.name} width`}
                disabled={cabinet.widthCm === minimumWidthCm}
                onClick={() => stepWidth(-1)}
              >
                <ArrowIcon direction="left" />
              </button>
              <output
                className="min-w-0 flex-1 bg-transparent text-center font-sans font-semibold leading-none text-[#30483b] outline-none"
                style={{ fontSize: `${OFFSET_INPUT_MAX_FONT_SIZE_PX}px` }}
                aria-live="polite"
              >
                {cabinet.widthCm}
              </output>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-[#eaf0e6] px-1.5 py-0.5 font-sans text-[0.64rem] font-semibold text-[#405a49] sm:px-2.5 sm:py-1 sm:text-[0.7rem]">
                cm
              </span>
              <button
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#405a49] transition-colors hover:bg-[#eef3eb] hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#405a49] sm:h-8 sm:w-8"
                type="button"
                aria-label={`Increase ${cabinet.name} width`}
                disabled={cabinet.widthCm === maximumWidthCm}
                onClick={() => stepWidth(1)}
              >
                <ArrowIcon direction="right" />
              </button>
            </div>
          ) : (
            <div
              className={`relative grid h-11 w-full grid-cols-2 overflow-hidden rounded-full border bg-[#fdfcf8] font-sans text-[0.82rem] font-semibold text-[#30483b] transition-colors ${
                hasWidthError
                  ? "border-[#b86a5d] ring-2 ring-[#e9c7c0]"
                  : "border-[#ccd9c8]"
              }`}
              role="group"
              aria-label={`${cabinet.name} width`}
              aria-describedby={hasWidthError ? widthErrorId : undefined}
              aria-invalid={hasWidthError}
            >
              <span
                className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[#dfe8dc] transition-transform duration-300 ease-out ${
                  cabinet.widthCm === 100 ? "translate-x-full" : "translate-x-0"
                }`}
                aria-hidden="true"
              />
              {[50, 100].map((widthCm) => (
                <button
                  key={widthCm}
                  className="relative z-10 flex min-w-0 items-center justify-center rounded-full px-2 text-center leading-none transition-colors hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  type="button"
                  aria-pressed={cabinet.widthCm === widthCm}
                  onClick={() =>
                    setHasWidthError(!onWidthChange(cabinet.id, widthCm))
                  }
                >
                  {widthCm} cm
                </button>
              ))}
            </div>
          )}
          {hasWidthError ? (
            <span
              id={widthErrorId}
              className="block px-2 text-center font-sans text-[0.68rem] font-bold leading-tight text-[#9a463a]"
              role="status"
            >
              Insufficient space
            </span>
          ) : null}
        </div>

        {isSideCabinetHeightAdjustable(bed, cabinet) ? (
          <div className="col-span-full flex min-w-0 flex-col gap-1.5">
            <SideCabinetHeightToggle
              cabinet={cabinet}
              standalone={Boolean(bed.standaloneCabinet)}
              onChange={(height) => onHeightChange(cabinet.id, height)}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}

type OverbedSwapControlProps = {
  availability: OverbedSwapAvailability;
  bed: WallBedConfig;
  cabinet: WallBedTopCabinetConfig;
  onOpenChange?: (isOpen: boolean) => void;
  onSwap: (
    cabinetId: number,
    overbedType: HorizontalOverbedCabinetType,
  ) => boolean;
};

function OverbedSwapControl({
  availability,
  bed,
  cabinet,
  onOpenChange,
  onSwap,
}: OverbedSwapControlProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const swapOptions = getOverbedOptions(bed).filter(
    (option) => option.id !== cabinet.type,
  );
  const closeSwapOptions = useCallback(() => {
    setIsOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    scrollOpenDropdownIntoView(paletteRef.current);

    const closeIfOutside = (event: PointerEvent | FocusEvent) => {
      const target = event.target;

      if (target instanceof Node && rootRef.current?.contains(target)) {
        return;
      }

      closeSwapOptions();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeSwapOptions();
        buttonRef.current?.focus();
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
  }, [closeSwapOptions, isOpen]);

  if (bed.orientation !== "horizontal" || swapOptions.length === 0) {
    return null;
  }

  return (
    <div
      ref={rootRef}
      className={`absolute left-0 top-2 ${
        isOpen ? "z-[1200]" : "z-10"
      }`}
    >
      <button
        ref={buttonRef}
        className="flex h-7 items-center gap-1 rounded-full border border-[#ccd9c8] bg-[#fdfcf8] px-2 font-sans text-[0.65rem] font-bold leading-none text-[#405a49] transition-colors hover:bg-[#eef3eb] hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]"
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`Change ${cabinet.name} style`}
        onClick={() => {
          const nextIsOpen = !isOpen;

          setIsOpen(nextIsOpen);
          onOpenChange?.(nextIsOpen);
        }}
      >
        <SwapIcon />
        <span>Change</span>
      </button>

      {isOpen ? (
        <div
          ref={paletteRef}
          className="absolute left-0 top-[calc(100%+0.45rem)] flex w-36 flex-col gap-1.5 rounded-[1rem] border border-[#ccd9c8] bg-[#fdfcf8] p-1.5 shadow-[0_18px_42px_rgba(48,72,59,0.18)]"
          role="listbox"
          aria-label={`Swap ${cabinet.name} style options`}
        >
          {swapOptions.map((option) => {
            const isAvailable = availability[option.id];
            const unavailableDescription = "Insufficient space";

            return (
              <button
                key={option.id}
                className={`w-full rounded-xl p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                  isAvailable
                    ? "text-[#30483b] hover:bg-[#eef3eb]"
                    : "cursor-not-allowed text-[#9aa394] opacity-60"
                }`}
                type="button"
                role="option"
                aria-disabled={!isAvailable}
                aria-label={
                  isAvailable
                    ? `Swap ${cabinet.name} to ${option.label}`
                    : `Cannot swap ${cabinet.name} to ${option.label}: ${unavailableDescription}`
                }
                aria-selected={false}
                disabled={!isAvailable}
                title={isAvailable ? undefined : unavailableDescription}
                onClick={() => {
                  if (!isAvailable || !onSwap(cabinet.id, option.id)) {
                    return;
                  }

                  closeSwapOptions();
                  buttonRef.current?.focus();
                }}
              >
                <span
                  className="mx-auto block w-full rounded-lg border border-[#c4d0bc] bg-white"
                  style={{ aspectRatio: "5 / 3" }}
                >
                  <OverbedOptionIcon bed={bed} type={option.id} />
                </span>
                <span className="mt-1.5 block break-words text-center font-sans text-[0.64rem] font-bold leading-tight">
                  {option.label}
                </span>
                {!isAvailable ? (
                  <span className="mt-1 block text-center font-sans text-[0.55rem] font-semibold leading-tight text-[#8a655d]">
                    {unavailableDescription}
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

type TopCabinetControlSectionProps = {
  bed: WallBedConfig;
  cabinet: WallBedTopCabinetConfig;
  overbedSwapAvailability: OverbedSwapAvailability;
  onDoorStyleChange: (
    cabinetId: number,
    doorStyle: CabinetDoorStyle,
  ) => void;
  onRemove: (cabinetId: number) => void;
  onSwap: (
    cabinetId: number,
    overbedType: HorizontalOverbedCabinetType,
  ) => boolean;
  onSwapOpenChange?: (isOpen: boolean) => void;
};

function TopCabinetControlSection({
  bed,
  cabinet,
  overbedSwapAvailability,
  onDoorStyleChange,
  onRemove,
  onSwap,
  onSwapOpenChange,
}: TopCabinetControlSectionProps) {
  const isStandardOverbed =
    cabinet.type === TOP_WALL_BED_CABINET_OPTION.id;
  const isHorizontalQueenStandard =
    isStandardOverbed &&
    bed.orientation === "horizontal" &&
    bed.size === "queen";
  const hasParameters =
    cabinet.type !== "bookshelf-overbed" &&
    !isSimpleHorizontalOverbedShelfType(cabinet.type);

  return (
    <section className="relative mt-2 border-t-2 border-[#d4decf] pt-5">
      {!isHorizontalQueenStandard ? (
        <OverbedSwapControl
          availability={overbedSwapAvailability}
          bed={bed}
          cabinet={cabinet}
          onOpenChange={onSwapOpenChange}
          onSwap={onSwap}
        />
      ) : null}
      <div
        className={`relative flex min-h-7 min-w-0 items-center justify-center px-12 sm:px-24 ${CABINET_CARD_TITLE_CLASS}`}
      >
        <AdaptivePillLabel
          maxFontSize={CABINET_CARD_TITLE_MAX_FONT_SIZE_PX}
          text={cabinet.name}
        />
      </div>

      <button
        className="absolute right-0 top-2 flex h-7 w-7 items-center justify-center rounded-full text-[#7a6a61] transition-colors hover:bg-[#f3e9e3] hover:text-[#8c4b3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]"
        type="button"
        aria-label={`Remove ${cabinet.name}`}
        onClick={() => onRemove(cabinet.id)}
      >
        <CloseIcon />
      </button>

      {hasParameters ? (
        <div className="mt-4">
          <PaletteSegmentedToggle
            ariaLabel={`${cabinet.name} door`}
            value={cabinet.doorStyle}
            options={[
              { id: "none", label: "No door" },
              { id: "full", label: "Door" },
            ]}
            onChange={(doorStyle) =>
              onDoorStyleChange(cabinet.id, doorStyle)
            }
          />
        </div>
      ) : null}
    </section>
  );
}

type StandaloneCabinetTypeDropdownProps = {
  availability: CabinetSwapAvailability;
  cabinetName: string;
  onChange: (cabinetType: CabinetOptionId) => boolean;
  onOpenChange?: (isOpen: boolean) => void;
  value: CabinetOptionId;
};

function StandaloneCabinetTypeDropdown({
  availability,
  cabinetName,
  onChange,
  onOpenChange,
  value,
}: StandaloneCabinetTypeDropdownProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    scrollOpenDropdownIntoView(paletteRef.current);

    const closeIfOutside = (event: PointerEvent | FocusEvent) => {
      const target = event.target;

      if (target instanceof Node && rootRef.current?.contains(target)) {
        return;
      }

      closeDropdown();
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeDropdown();
        buttonRef.current?.focus();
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
  }, [closeDropdown, isOpen]);

  return (
    <div ref={rootRef} className={`relative min-w-0 ${isOpen ? "z-[2200]" : "z-0"}`}>
      <button
        ref={buttonRef}
        className={`${BED_CONTROL_FIELD_CLASS} relative`}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`${cabinetName} type`}
        onClick={() => {
          const nextIsOpen = !isOpen;

          setIsOpen(nextIsOpen);
          onOpenChange?.(nextIsOpen);
        }}
      >
        <span className="min-w-0 flex-1 truncate px-6 text-center">
          {getCabinetLabel(value)}
        </span>
        <span className="absolute right-3">
          <ChevronIcon isOpen={isOpen} />
        </span>
      </button>

      {isOpen ? (
        <div
          ref={paletteRef}
          className={`${BED_OPTION_PALETTE_CLASS} left-0 grid w-[min(22rem,calc(100vw-3rem))] grid-cols-3 gap-2`}
          role="listbox"
          aria-label={`${cabinetName} type options`}
        >
          {WALL_BED_CABINET_OPTIONS.map((option) => {
            const isAvailable = availability[option.id];
            const isSelected = value === option.id;

            return (
              <button
                key={option.id}
                className={`min-w-0 rounded-xl p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                  isSelected ? "bg-[#dfe8dc]" : "hover:bg-[#eef3eb]"
                } ${isAvailable ? "text-[#30483b]" : "cursor-not-allowed text-[#899487] opacity-65"}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={!isAvailable}
                onClick={() => {
                  if (!onChange(option.id)) {
                    return;
                  }

                  closeDropdown();
                  buttonRef.current?.focus();
                }}
              >
                <span
                  className="flex w-full items-center justify-center rounded-lg border border-[#c4d0bc] bg-white"
                  style={{ aspectRatio: "4 / 5" }}
                  aria-hidden="true"
                >
                  <SideCabinetOptionIcon type={option.id} />
                </span>
                <span className="mt-1.5 block break-words text-center font-sans text-[0.62rem] font-bold leading-tight">
                  {option.label}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

type CabinetWidthEditorProps = {
  cabinetName: string;
  onChange: (widthCm: number) => boolean;
  widthCm: number;
};

function CabinetWidthEditor({
  cabinetName,
  onChange,
  widthCm,
}: CabinetWidthEditorProps) {
  const [hasError, setHasError] = useState(false);
  const widthOptions: readonly number[] = getStandaloneCabinetWidthOptionsCm();
  const currentIndex = widthOptions.indexOf(widthCm);
  const changeWidth = (nextWidthCm: number) => {
    setHasError(!onChange(nextWidthCm));
  };

  return (
    <div
      className={`flex h-11 min-w-0 items-center gap-1 rounded-full border bg-[#fdfcf8] px-1.5 ${
        hasError ? "border-[#b86a5d] ring-2 ring-[#e9c7c0]" : "border-[#ccd9c8]"
      }`}
      role="group"
      aria-label={`${cabinetName} width`}
    >
      <button
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#405a49] hover:bg-[#eef3eb] disabled:opacity-35"
        type="button"
        aria-label={`Decrease ${cabinetName} width`}
        disabled={currentIndex <= 0}
        onClick={() => changeWidth(widthOptions[currentIndex - 1])}
      >
        <ArrowIcon direction="left" />
      </button>
      <output className="min-w-0 flex-1 text-center font-sans font-semibold text-[#30483b]">
        {widthCm}
      </output>
      <span className="rounded-full bg-[#eaf0e6] px-2 py-1 font-sans text-[0.7rem] font-semibold text-[#405a49]">
        cm
      </span>
      <button
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#405a49] hover:bg-[#eef3eb] disabled:opacity-35"
        type="button"
        aria-label={`Increase ${cabinetName} width`}
        disabled={currentIndex < 0 || currentIndex >= widthOptions.length - 1}
        onClick={() => changeWidth(widthOptions[currentIndex + 1])}
      >
        <ArrowIcon direction="right" />
      </button>
    </div>
  );
}

type StandaloneCabinetControlCardProps = Omit<
  BedControlCardProps,
  "onTypeChange" | "sizeAvailabilityByOrientation"
> & {
  mainTypeAvailability: CabinetSwapAvailability;
  onMainDoorStyleChange: (cabinetId: number, doorStyle: CabinetDoorStyle) => void;
  onMainHeightChange: (
    cabinetId: number,
    height: StandaloneCabinetHeight,
  ) => boolean;
  onMainTypeChange: (cabinetId: number, cabinetType: CabinetOptionId) => boolean;
  onMainWidthChange: (cabinetId: number, widthCm: number) => boolean;
};

function StandaloneCabinetControlCard({
  bed: cabinetGroup,
  bedTextures,
  cabinetPlacementAvailabilityByCabinetId,
  cabinetPlacementAvailabilityByType,
  cabinetSwapAvailabilityByCabinetId,
  mainTypeAvailability,
  offsetError,
  offsetInputValue,
  onAddCabinet,
  onCabinetDoorStyleChange,
  onCabinetHeightChange,
  onCabinetPlacementChange,
  onCabinetRemove,
  onCabinetSwap,
  onCabinetWidthChange,
  onMainDoorStyleChange,
  onMainHeightChange,
  onMainTypeChange,
  onMainWidthChange,
  onOffsetInputBlur,
  onOffsetInputChange,
  onOffsetStep,
  onOverbedSwap,
  onRemove,
  onTextureChange,
  onWallChange,
  overbedAdditionAvailability,
  overbedSwapAvailabilityByCabinetId,
  selectedTextureUrl,
  thumbnails,
  useStackedLayout,
  wallAvailability,
}: StandaloneCabinetControlCardProps) {
  const mainCabinet = cabinetGroup.standaloneCabinet;
  const offsetInputId = `cabinet-${cabinetGroup.id}-offset-input`;
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  if (!mainCabinet) {
    return null;
  }

  const mainCabinetControlValue: WallBedSideCabinetConfig = {
    doorStyle: mainCabinet.doorStyle,
    height: mainCabinet.height === "tall" ? "tall" : "short",
    id: cabinetGroup.id,
    name: cabinetGroup.name,
    placement: "right",
    type: mainCabinet.type,
    widthCm: mainCabinet.widthCm,
  };

  return (
    <article
      className={`relative flex min-h-[9rem] w-full flex-col gap-3 rounded-[1.65rem] border border-[#d4decf] bg-[#f7f5ef] px-2 py-4 shadow-[0_8px_18px_rgba(48,72,59,0.08)] sm:px-4 desktop-landscape:px-[2.125rem] ${
        isDropdownOpen ? "z-[2000]" : "z-0"
      }`}
    >
      <button
        className="absolute right-0 top-0 z-40 flex h-6 w-6 translate-x-1/2 -translate-y-1/2 items-center justify-center text-[#6d5f58] hover:text-[#8c4b3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] desktop-landscape:h-7 desktop-landscape:w-7 desktop-landscape:rounded-full desktop-landscape:border desktop-landscape:border-[#d6ddd1] desktop-landscape:bg-[#fdfcf8]"
        type="button"
        aria-label={`Remove ${cabinetGroup.name}`}
        onClick={() => onRemove(cabinetGroup.id)}
      >
        <CloseIcon />
      </button>

      <div className="absolute left-2 top-2 z-30">
        <WallSelectorDropdown
          availability={wallAvailability}
          bedName={cabinetGroup.name}
          value={cabinetGroup.wallId}
          onChange={(wallId) => onWallChange(cabinetGroup.id, wallId)}
          onOpenChange={setIsDropdownOpen}
        />
      </div>
      <div className="absolute right-3 top-2 z-30">
        <TexturePicker
          label={`${cabinetGroup.name} color`}
          textures={bedTextures}
          value={selectedTextureUrl}
          onChange={onTextureChange}
          onOpenChange={setIsDropdownOpen}
        />
      </div>

      <div className={`flex min-h-9 items-center justify-center px-[5.75rem] ${BED_CARD_TITLE_CLASS}`}>
        <AdaptivePillLabel
          maxFontSize={BED_CARD_TITLE_MAX_FONT_SIZE_PX}
          text={cabinetGroup.name}
        />
      </div>

      <div className={`relative mt-2 grid w-full gap-2.5 ${useStackedLayout ? "grid-cols-1" : "grid-cols-2"}`}>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={BED_PARAMETER_LABEL_CLASS}>Type</span>
          <StandaloneCabinetTypeDropdown
            availability={mainTypeAvailability}
            cabinetName={cabinetGroup.name}
            value={mainCabinet.type}
            onChange={(type) => onMainTypeChange(cabinetGroup.id, type)}
            onOpenChange={setIsDropdownOpen}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label className={BED_PARAMETER_LABEL_CLASS} htmlFor={offsetInputId}>
            Position From left wall
          </label>
          <span className={`flex h-11 min-w-0 items-center gap-1 rounded-full border bg-[#fdfcf8] px-1.5 ${offsetError ? "border-[#b86a5d] ring-2 ring-[#e9c7c0]" : "border-[#ccd9c8]"}`}>
            <button
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#405a49] hover:bg-[#eef3eb]"
              type="button"
              aria-label={`Decrease ${cabinetGroup.name} position`}
              onClick={() => onOffsetStep(cabinetGroup.id, -OFFSET_STEP_CM)}
            >
              <ArrowIcon direction="left" />
            </button>
            <AdaptiveOffsetInput
              id={offsetInputId}
              value={offsetInputValue}
              ariaLabel={`${cabinetGroup.name} position in centimeters`}
              isInvalid={Boolean(offsetError)}
              onBlur={() => onOffsetInputBlur(cabinetGroup.id)}
              onChange={(value) => onOffsetInputChange(cabinetGroup.id, value)}
            />
            <span className="rounded-full bg-[#eaf0e6] px-2 py-1 font-sans text-[0.7rem] font-semibold text-[#405a49]">cm</span>
            <button
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#405a49] hover:bg-[#eef3eb]"
              type="button"
              aria-label={`Increase ${cabinetGroup.name} position`}
              onClick={() => onOffsetStep(cabinetGroup.id, OFFSET_STEP_CM)}
            >
              <ArrowIcon direction="right" />
            </button>
          </span>
          {offsetError ? (
            <span className="px-2 text-center font-sans text-[0.68rem] font-bold text-[#9a463a]" role="status">
              {offsetError}
            </span>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={BED_PARAMETER_LABEL_CLASS}>Door</span>
          <CabinetDoorDropdown
            allowSplitDoor={mainCabinet.type === "cabinet-1" || mainCabinet.type === "cabinet-3"}
            cabinet={mainCabinetControlValue}
            fullDoorLabel="Full-door"
            onChange={(doorStyle) => onMainDoorStyleChange(cabinetGroup.id, doorStyle)}
            onOpenChange={setIsDropdownOpen}
            useStackedLayout={useStackedLayout}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={BED_PARAMETER_LABEL_CLASS}>Width</span>
          <CabinetWidthEditor
            cabinetName={cabinetGroup.name}
            widthCm={mainCabinet.widthCm}
            onChange={(widthCm) => onMainWidthChange(cabinetGroup.id, widthCm)}
          />
        </div>

        <div className="col-span-full flex min-w-0 flex-col gap-1.5">
          <PaletteSegmentedToggle
            ariaLabel={`${cabinetGroup.name} height`}
            value={mainCabinet.height}
            options={[
              { id: "normal", label: "Normal (200 cm)" },
              { id: "tall", label: "Tall (240 cm)" },
            ]}
            onChange={(height) => onMainHeightChange(cabinetGroup.id, height)}
          />
        </div>
      </div>

      {cabinetGroup.cabinets.map((cabinet) =>
        cabinet.placement === "top" ? (
          <TopCabinetControlSection
            key={cabinet.id}
            bed={cabinetGroup}
            cabinet={cabinet}
            overbedSwapAvailability={overbedSwapAvailabilityByCabinetId.get(cabinet.id) ?? {
              "top-cabinet": true,
              "bookshelf-overbed": false,
              "split-overbed": false,
              "bridge-overbed": false,
              "wall-shelf": false,
              "split-wall-shelf": false,
            }}
            onDoorStyleChange={(cabinetId, doorStyle) => onCabinetDoorStyleChange(cabinetGroup.id, cabinetId, doorStyle)}
            onRemove={(cabinetId) => onCabinetRemove(cabinetGroup.id, cabinetId)}
            onSwap={(cabinetId, overbedType) => onOverbedSwap(cabinetGroup.id, cabinetId, overbedType)}
            onSwapOpenChange={setIsDropdownOpen}
          />
        ) : (
          <CabinetControlSection
            key={cabinet.id}
            bed={cabinetGroup}
            cabinet={cabinet}
            cabinetPlacementAvailability={cabinetPlacementAvailabilityByCabinetId.get(cabinet.id) ?? { left: true, right: true }}
            cabinetSwapAvailability={cabinetSwapAvailabilityByCabinetId.get(cabinet.id) ?? {
              "cabinet-1": false,
              "cabinet-2": false,
              "cabinet-3": false,
            }}
            onDoorStyleChange={(cabinetId, doorStyle) => onCabinetDoorStyleChange(cabinetGroup.id, cabinetId, doorStyle)}
            onDoorOpenChange={setIsDropdownOpen}
            onHeightChange={(cabinetId, height) => onCabinetHeightChange(cabinetGroup.id, cabinetId, height)}
            onPlacementChange={(cabinetId, placement) => onCabinetPlacementChange(cabinetGroup.id, cabinetId, placement)}
            onRemove={(cabinetId) => onCabinetRemove(cabinetGroup.id, cabinetId)}
            onSwap={(cabinetId, type) => onCabinetSwap(cabinetGroup.id, cabinetId, type)}
            onSwapOpenChange={setIsDropdownOpen}
            onWidthChange={(cabinetId, widthCm) => onCabinetWidthChange(cabinetGroup.id, cabinetId, widthCm)}
            thumbnails={thumbnails.cabinets[cabinet.placement]}
            useStackedLayout={useStackedLayout}
          />
        ),
      )}

      {cabinetGroup.cabinets.length > 0 ? <div className="my-2 border-t-2 border-[#d4decf]" aria-hidden="true" /> : null}

      <AddCabinetDropdown
        bed={cabinetGroup}
        bedName={cabinetGroup.name}
        onAddCabinet={(type, placement, overbedType) =>
          onAddCabinet(cabinetGroup.id, type, placement, overbedType)
        }
        onOpenChange={setIsDropdownOpen}
        overbedAvailability={overbedAdditionAvailability}
        placementAvailabilityByType={cabinetPlacementAvailabilityByType}
        thumbnails={thumbnails.cabinets}
      />
    </article>
  );
}

type BedControlCardProps = {
  bed: WallBedConfig;
  bedTextures: BedTextureOption[];
  cabinetPlacementAvailabilityByCabinetId: ReadonlyMap<
    number,
    SideCabinetPlacementAvailability
  >;
  cabinetPlacementAvailabilityByType: CabinetPlacementAvailabilityByType;
  cabinetSwapAvailabilityByCabinetId: ReadonlyMap<
    number,
    CabinetSwapAvailability
  >;
  overbedAdditionAvailability: OverbedSwapAvailability;
  overbedSwapAvailabilityByCabinetId: ReadonlyMap<
    number,
    OverbedSwapAvailability
  >;
  offsetError: string;
  offsetInputValue: string;
  onAddCabinet: (
    bedId: number,
    cabinetType: CabinetOptionId,
    placement: CabinetPlacement,
    overbedType?: HorizontalOverbedCabinetType,
  ) => boolean;
  onCabinetDoorStyleChange: (
    bedId: number,
    cabinetId: number,
    doorStyle: CabinetDoorStyle,
  ) => void;
  onCabinetHeightChange: (
    bedId: number,
    cabinetId: number,
    height: SideCabinetHeight,
  ) => boolean;
  onCabinetPlacementChange: (
    bedId: number,
    cabinetId: number,
    placement: SideCabinetPlacement,
  ) => boolean;
  onCabinetRemove: (bedId: number, cabinetId: number) => void;
  onCabinetSwap: (
    bedId: number,
    cabinetId: number,
    cabinetType: CabinetOptionId,
  ) => boolean;
  onCabinetWidthChange: (
    bedId: number,
    cabinetId: number,
    widthCm: number,
  ) => boolean;
  onOffsetInputBlur: (bedId: number) => void;
  onOffsetInputChange: (bedId: number, value: string) => void;
  onOffsetStep: (bedId: number, direction: number) => void;
  onOverbedSwap: (
    bedId: number,
    cabinetId: number,
    overbedType: HorizontalOverbedCabinetType,
  ) => boolean;
  onRemove: (bedId: number) => void;
  onTypeChange: (
    bedId: number,
    orientation: BedOrientation,
    size: VerticalWallBedSize,
  ) => boolean;
  onTextureChange: (textureUrl: string) => void;
  onWallChange: (bedId: number, wallId: WallId) => void;
  selectedTextureUrl: string;
  sizeAvailabilityByOrientation: BedSizeAvailabilityByOrientation;
  thumbnails: WallBedThumbnailGroups;
  useStackedLayout: boolean;
  wallAvailability: WallAvailability;
};

function BedControlCard({
  bed,
  bedTextures,
  cabinetPlacementAvailabilityByCabinetId,
  cabinetPlacementAvailabilityByType,
  cabinetSwapAvailabilityByCabinetId,
  overbedAdditionAvailability,
  overbedSwapAvailabilityByCabinetId,
  offsetError,
  offsetInputValue,
  onAddCabinet,
  onCabinetDoorStyleChange,
  onCabinetHeightChange,
  onCabinetPlacementChange,
  onCabinetRemove,
  onCabinetSwap,
  onCabinetWidthChange,
  onOffsetInputBlur,
  onOffsetInputChange,
  onOffsetStep,
  onOverbedSwap,
  onRemove,
  onTextureChange,
  onTypeChange,
  onWallChange,
  sizeAvailabilityByOrientation,
  selectedTextureUrl,
  thumbnails,
  useStackedLayout,
  wallAvailability,
}: BedControlCardProps) {
  const offsetInputId = `bed-${bed.id}-offset-input`;
  const offsetErrorId = `bed-${bed.id}-offset-error`;
  const [isCabinetDoorDropdownOpen, setIsCabinetDoorDropdownOpen] =
    useState(false);
  const [isCabinetDropdownOpen, setIsCabinetDropdownOpen] = useState(false);
  const [isCabinetSwapOpen, setIsCabinetSwapOpen] = useState(false);
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
  const [isTextureDropdownOpen, setIsTextureDropdownOpen] = useState(false);
  const [isWallDropdownOpen, setIsWallDropdownOpen] = useState(false);

  return (
    <article
      className={`relative flex min-h-[9rem] w-full flex-col gap-3 rounded-[1.65rem] border border-[#d4decf] bg-[#f7f5ef] px-2 py-4 shadow-[0_8px_18px_rgba(48,72,59,0.08)] sm:min-h-[9.25rem] sm:px-4 desktop-landscape:px-[2.125rem] ${
        isTypeDropdownOpen ||
        isCabinetDropdownOpen ||
        isCabinetDoorDropdownOpen ||
        isCabinetSwapOpen ||
        isTextureDropdownOpen ||
        isWallDropdownOpen
          ? "z-[2000]"
          : "z-0"
      }`}
    >
      <button
        className="absolute right-0 top-0 z-40 flex h-6 w-6 translate-x-1/2 -translate-y-1/2 items-center justify-center text-[#6d5f58] transition-colors hover:text-[#8c4b3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background desktop-landscape:h-7 desktop-landscape:w-7 desktop-landscape:translate-x-[65%] desktop-landscape:-translate-y-[65%] desktop-landscape:rounded-full desktop-landscape:border desktop-landscape:border-[#d6ddd1] desktop-landscape:bg-[#fdfcf8] desktop-landscape:hover:border-[#c8b6ad] desktop-landscape:hover:bg-[#f3e9e3]"
        type="button"
        aria-label={`Remove ${bed.name}`}
        onClick={() => onRemove(bed.id)}
      >
        <CloseIcon />
      </button>

      <div className="absolute left-2 top-2 z-30">
        <WallSelectorDropdown
          availability={wallAvailability}
          bedName={bed.name}
          value={bed.wallId}
          onChange={(wallId) => onWallChange(bed.id, wallId)}
          onOpenChange={setIsWallDropdownOpen}
        />
      </div>
      <div className="absolute right-3 top-2 z-30">
        <TexturePicker
          label={`${bed.name} color`}
          textures={bedTextures}
          value={selectedTextureUrl}
          onChange={onTextureChange}
          onOpenChange={setIsTextureDropdownOpen}
        />
      </div>

      <div
        className={`flex min-h-9 min-w-0 items-center justify-center px-[5.75rem] sm:px-[7.75rem] ${BED_CARD_TITLE_CLASS}`}
      >
        <AdaptivePillLabel
          maxFontSize={BED_CARD_TITLE_MAX_FONT_SIZE_PX}
          text={bed.name}
        />
      </div>

      <div
        className={`relative mt-2 grid w-full self-center gap-1.5 sm:gap-2.5 ${
          useStackedLayout
            ? "grid-cols-1"
            : "grid-cols-2"
        }`}
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={BED_PARAMETER_LABEL_CLASS}>Type</span>
          <WallBedTypeDropdown
            bedName={bed.name}
            orientation={bed.orientation}
            size={bed.size}
            sizeAvailabilityByOrientation={sizeAvailabilityByOrientation}
            useStackedLayout={useStackedLayout}
            onOpenChange={setIsTypeDropdownOpen}
            onTypeChange={(orientation, size) =>
              onTypeChange(bed.id, orientation, size)
            }
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <label
            className={BED_PARAMETER_LABEL_CLASS}
            htmlFor={offsetInputId}
          >
            Position From left wall
          </label>
          <span
            className={`flex h-11 min-w-0 items-center gap-0.5 rounded-full border bg-[#fdfcf8] px-1 transition-colors sm:gap-1.5 sm:px-1.5 ${
              offsetError
                ? "border-[#b86a5d] ring-2 ring-[#e9c7c0]"
                : "border-[#ccd9c8] focus-within:border-[#8ca084]"
            }`}
          >
            <button
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#405a49] transition-colors hover:bg-[#eef3eb] hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] sm:h-8 sm:w-8"
              type="button"
              aria-label={`Decrease ${bed.name} position`}
              onClick={() => onOffsetStep(bed.id, -OFFSET_STEP_CM)}
            >
              <ArrowIcon direction="left" />
            </button>
            <AdaptiveOffsetInput
              id={offsetInputId}
              value={offsetInputValue}
              ariaDescribedBy={offsetError ? offsetErrorId : undefined}
              ariaLabel={`${bed.name} position in centimeters on ${getWallLabel(
                bed.wallId,
              )}`}
              isInvalid={Boolean(offsetError)}
              onBlur={() => onOffsetInputBlur(bed.id)}
              onChange={(value) => onOffsetInputChange(bed.id, value)}
            />
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#eaf0e6] px-1.5 py-0.5 font-sans text-[0.64rem] font-semibold text-[#405a49] sm:px-2.5 sm:py-1 sm:text-[0.7rem]">
              cm
            </span>
            <button
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#405a49] transition-colors hover:bg-[#eef3eb] hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] sm:h-8 sm:w-8"
              type="button"
              aria-label={`Increase ${bed.name} position`}
              onClick={() => onOffsetStep(bed.id, OFFSET_STEP_CM)}
            >
              <ArrowIcon direction="right" />
            </button>
          </span>
          {offsetError ? (
            <span
              id={offsetErrorId}
              className="block px-2 text-center font-sans text-[0.68rem] font-bold leading-tight text-[#9a463a]"
              role="status"
            >
              {offsetError}
            </span>
          ) : null}
        </div>
      </div>

      {bed.cabinets.map((cabinet) =>
        cabinet.placement === "top" ? (
          <TopCabinetControlSection
            key={cabinet.id}
            bed={bed}
            cabinet={cabinet}
            overbedSwapAvailability={
              overbedSwapAvailabilityByCabinetId.get(cabinet.id) ?? {
                "top-cabinet": false,
                "bookshelf-overbed": false,
                "split-overbed": false,
                "bridge-overbed": false,
                "wall-shelf": false,
                "split-wall-shelf": false,
              }
            }
            onDoorStyleChange={(cabinetId, doorStyle) =>
              onCabinetDoorStyleChange(bed.id, cabinetId, doorStyle)
            }
            onRemove={(cabinetId) => onCabinetRemove(bed.id, cabinetId)}
            onSwap={(cabinetId, overbedType) =>
              onOverbedSwap(bed.id, cabinetId, overbedType)
            }
            onSwapOpenChange={setIsCabinetSwapOpen}
          />
        ) : isSimpleVerticalSideAccessory(cabinet) ? (
          <SimpleVerticalSideAccessoryControlSection
            key={cabinet.id}
            availability={
              cabinetSwapAvailabilityByCabinetId.get(cabinet.id) ?? {
                "cabinet-1": cabinet.type === "cabinet-1",
                "cabinet-2": cabinet.type === "cabinet-2",
                "cabinet-3": false,
              }
            }
            cabinet={cabinet}
            onOpenChange={setIsCabinetSwapOpen}
            onPlacementChange={(placement) =>
              onCabinetPlacementChange(bed.id, cabinet.id, placement)
            }
            onRemove={() => onCabinetRemove(bed.id, cabinet.id)}
            onSwap={(cabinetId, cabinetType) =>
              onCabinetSwap(bed.id, cabinetId, cabinetType)
            }
            placementAvailability={
              cabinetPlacementAvailabilityByCabinetId.get(cabinet.id) ?? {
                left: cabinet.placement === "left",
                right: cabinet.placement === "right",
              }
            }
          />
        ) : (
          <CabinetControlSection
            key={cabinet.id}
            bed={bed}
            cabinet={cabinet}
            cabinetPlacementAvailability={
              cabinetPlacementAvailabilityByCabinetId.get(cabinet.id) ?? {
                left: cabinet.placement === "left",
                right: cabinet.placement === "right",
              }
            }
            cabinetSwapAvailability={
              cabinetSwapAvailabilityByCabinetId.get(cabinet.id) ?? {
                "cabinet-1": false,
                "cabinet-2": false,
                "cabinet-3": false,
              }
            }
            onDoorStyleChange={(cabinetId, doorStyle) =>
              onCabinetDoorStyleChange(bed.id, cabinetId, doorStyle)
            }
            onDoorOpenChange={setIsCabinetDoorDropdownOpen}
            onHeightChange={(cabinetId, height) =>
              onCabinetHeightChange(bed.id, cabinetId, height)
            }
            onPlacementChange={(cabinetId, placement) =>
              onCabinetPlacementChange(bed.id, cabinetId, placement)
            }
            onRemove={(cabinetId) => onCabinetRemove(bed.id, cabinetId)}
            onSwap={(cabinetId, cabinetType) =>
              onCabinetSwap(bed.id, cabinetId, cabinetType)
            }
            onSwapOpenChange={setIsCabinetSwapOpen}
            onWidthChange={(cabinetId, widthCm) =>
              onCabinetWidthChange(bed.id, cabinetId, widthCm)
            }
            thumbnails={thumbnails.cabinets[cabinet.placement]}
            useStackedLayout={useStackedLayout}
          />
        ),
      )}

      {bed.cabinets.length > 0 ? (
        <div
          className="my-2 border-t-2 border-[#d4decf]"
          aria-hidden="true"
        />
      ) : null}

      <AddCabinetDropdown
        bed={bed}
        bedName={bed.name}
        onAddCabinet={(cabinetType, placement, overbedType) =>
          onAddCabinet(bed.id, cabinetType, placement, overbedType)
        }
        onOpenChange={setIsCabinetDropdownOpen}
        overbedAvailability={overbedAdditionAvailability}
        placementAvailabilityByType={cabinetPlacementAvailabilityByType}
        thumbnails={thumbnails.cabinets}
      />
    </article>
  );
}

type BedControlsProps = {
  beds: WallBedConfig[];
  bedTextures: BedTextureOption[];
  canAddBed: boolean;
  mode: ConfigurationMode;
  getOffsetError: (bedId: number) => string;
  getOffsetInputValue: (bed: WallBedConfig) => string;
  onAddCabinet: (
    bedId: number,
    cabinetType: CabinetOptionId,
    placement: CabinetPlacement,
    overbedType?: HorizontalOverbedCabinetType,
  ) => boolean;
  onAddBed: () => void;
  onAddStandaloneCabinet: (cabinetType: CabinetOptionId) => boolean;
  onCabinetDoorStyleChange: (
    bedId: number,
    cabinetId: number,
    doorStyle: CabinetDoorStyle,
  ) => void;
  onCabinetHeightChange: (
    bedId: number,
    cabinetId: number,
    height: SideCabinetHeight,
  ) => boolean;
  onCabinetPlacementChange: (
    bedId: number,
    cabinetId: number,
    placement: SideCabinetPlacement,
  ) => boolean;
  onCabinetRemove: (bedId: number, cabinetId: number) => void;
  onCabinetSwap: (
    bedId: number,
    cabinetId: number,
    cabinetType: CabinetOptionId,
  ) => boolean;
  onCabinetWidthChange: (
    bedId: number,
    cabinetId: number,
    widthCm: number,
  ) => boolean;
  onOffsetInputBlur: (bedId: number) => void;
  onOffsetInputChange: (bedId: number, value: string) => void;
  onOffsetStep: (bedId: number, direction: number) => void;
  onStandaloneCabinetDoorStyleChange: (
    cabinetId: number,
    doorStyle: CabinetDoorStyle,
  ) => void;
  onStandaloneCabinetHeightChange: (
    cabinetId: number,
    height: StandaloneCabinetHeight,
  ) => boolean;
  onStandaloneCabinetTypeChange: (
    cabinetId: number,
    cabinetType: CabinetOptionId,
  ) => boolean;
  onStandaloneCabinetWidthChange: (
    cabinetId: number,
    widthCm: number,
  ) => boolean;
  onOverbedSwap: (
    bedId: number,
    cabinetId: number,
    overbedType: HorizontalOverbedCabinetType,
  ) => boolean;
  onRemove: (bedId: number) => void;
  onTypeChange: (
    bedId: number,
    orientation: BedOrientation,
    size: VerticalWallBedSize,
  ) => boolean;
  onTextureChange: (textureUrl: string) => void;
  onWallChange: (bedId: number, wallId: WallId) => void;
  roomDimensions: WallBedRoomDimensions;
  selectedTextureUrl: string;
  thumbnails: WallBedThumbnailGroups;
  useStackedLayout: boolean;
};

function BedControls({
  beds,
  bedTextures,
  canAddBed,
  mode,
  getOffsetError,
  getOffsetInputValue,
  onAddCabinet,
  onAddBed,
  onAddStandaloneCabinet,
  onCabinetDoorStyleChange,
  onCabinetHeightChange,
  onCabinetPlacementChange,
  onCabinetRemove,
  onCabinetSwap,
  onCabinetWidthChange,
  onOffsetInputBlur,
  onOffsetInputChange,
  onOffsetStep,
  onStandaloneCabinetDoorStyleChange,
  onStandaloneCabinetHeightChange,
  onStandaloneCabinetTypeChange,
  onStandaloneCabinetWidthChange,
  onOverbedSwap,
  onRemove,
  onTextureChange,
  onTypeChange,
  onWallChange,
  roomDimensions,
  selectedTextureUrl,
  thumbnails,
  useStackedLayout,
}: BedControlsProps) {
  const cabinetPlacementAvailabilityByBedId = useMemo(
    () =>
      new Map(
        beds.map((bed) => [
          bed.id,
          Object.fromEntries(
            WALL_BED_CABINET_OPTIONS.map((option) => [
              option.id,
              getCabinetPlacementAvailability(
                beds,
                bed,
                roomDimensions,
                option.id,
              ),
            ]),
          ) as CabinetPlacementAvailabilityByType,
        ] as const),
      ),
    [beds, roomDimensions],
  );
  const cabinetSwapAvailabilityByCabinetId = useMemo(
    () =>
      new Map(
        beds.flatMap((bed) =>
          bed.cabinets.filter(isSideCabinet).map((cabinet) => [
            cabinet.id,
            getCabinetSwapAvailability(
              beds,
              bed,
              cabinet,
              roomDimensions,
            ),
          ] as const),
        ),
      ),
    [beds, roomDimensions],
  );
  const cabinetSidePlacementAvailabilityByCabinetId = useMemo(
    () =>
      new Map(
        beds.flatMap((bed) =>
          bed.cabinets.filter(isSideCabinet).map((cabinet) => [
            cabinet.id,
            getCabinetSidePlacementAvailability(
              beds,
              bed,
              cabinet,
              roomDimensions,
            ),
          ] as const),
        ),
      ),
    [beds, roomDimensions],
  );
  const overbedAdditionAvailabilityByBedId = useMemo(
    () =>
      new Map(
        beds.map((bed) => [
          bed.id,
          getOverbedAdditionAvailability(beds, bed, roomDimensions),
        ] as const),
      ),
    [beds, roomDimensions],
  );
  const overbedSwapAvailabilityByCabinetId = useMemo(
    () =>
      new Map(
        beds.flatMap((bed) =>
          bed.cabinets.filter(isTopCabinet).map((cabinet) => [
            cabinet.id,
            getOverbedSwapAvailability(
              beds,
              bed,
              cabinet,
              roomDimensions,
            ),
          ] as const),
        ),
      ),
    [beds, roomDimensions],
  );
  const standaloneCabinetAdditionAvailability = useMemo(
    () =>
      Object.fromEntries(
        WALL_BED_CABINET_OPTIONS.map((option) => [
          option.id,
          Boolean(
            findNextStandaloneCabinetPlacement(
              beds,
              option.id,
              roomDimensions,
            ),
          ),
        ]),
      ) as Record<CabinetOptionId, boolean>,
    [beds, roomDimensions],
  );
  const standaloneCabinetTypeAvailabilityById = useMemo(
    () =>
      new Map(
        beds.map((cabinetGroup) => [
          cabinetGroup.id,
          Object.fromEntries(
            WALL_BED_CABINET_OPTIONS.map((option) => [
              option.id,
              cabinetGroup.standaloneCabinet?.type === option.id ||
                Boolean(
                  getStandaloneCabinetTypePlacement(
                    beds,
                    cabinetGroup,
                    option.id,
                    roomDimensions,
                  ),
                ),
            ]),
          ) as CabinetSwapAvailability,
        ] as const),
      ),
    [beds, roomDimensions],
  );
  const addBedButton = (
    <button
      className={`h-12 w-full rounded-full border px-3 font-sans text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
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
  );

  return (
    <section className="flex w-full max-w-[32rem] flex-col gap-3 desktop-landscape:max-w-[36rem]">
      <div className="flex flex-col gap-3">
        {beds.map((bed) => {
          if (mode === "cabinets") {
            return (
              <StandaloneCabinetControlCard
                key={bed.id}
                bed={bed}
                bedTextures={bedTextures}
                cabinetPlacementAvailabilityByCabinetId={cabinetSidePlacementAvailabilityByCabinetId}
                cabinetPlacementAvailabilityByType={cabinetPlacementAvailabilityByBedId.get(bed.id) ?? {
                  "cabinet-1": { left: false, right: false, top: false },
                  "cabinet-2": { left: false, right: false, top: false },
                  "cabinet-3": { left: false, right: false, top: false },
                }}
                cabinetSwapAvailabilityByCabinetId={cabinetSwapAvailabilityByCabinetId}
                mainTypeAvailability={standaloneCabinetTypeAvailabilityById.get(bed.id) ?? {
                  "cabinet-1": false,
                  "cabinet-2": false,
                  "cabinet-3": false,
                }}
                overbedAdditionAvailability={overbedAdditionAvailabilityByBedId.get(bed.id) ?? {
                  "top-cabinet": false,
                  "bookshelf-overbed": false,
                  "split-overbed": false,
                  "bridge-overbed": false,
                  "wall-shelf": false,
                  "split-wall-shelf": false,
                }}
                overbedSwapAvailabilityByCabinetId={overbedSwapAvailabilityByCabinetId}
                offsetError={getOffsetError(bed.id)}
                offsetInputValue={getOffsetInputValue(bed)}
                onAddCabinet={onAddCabinet}
                onCabinetDoorStyleChange={onCabinetDoorStyleChange}
                onCabinetHeightChange={onCabinetHeightChange}
                onCabinetPlacementChange={onCabinetPlacementChange}
                onCabinetRemove={onCabinetRemove}
                onCabinetSwap={onCabinetSwap}
                onCabinetWidthChange={onCabinetWidthChange}
                onMainDoorStyleChange={onStandaloneCabinetDoorStyleChange}
                onMainHeightChange={onStandaloneCabinetHeightChange}
                onMainTypeChange={onStandaloneCabinetTypeChange}
                onMainWidthChange={onStandaloneCabinetWidthChange}
                onOffsetInputBlur={onOffsetInputBlur}
                onOffsetInputChange={onOffsetInputChange}
                onOffsetStep={onOffsetStep}
                onOverbedSwap={onOverbedSwap}
                onRemove={onRemove}
                onTextureChange={onTextureChange}
                onWallChange={onWallChange}
                selectedTextureUrl={selectedTextureUrl}
                thumbnails={thumbnails}
                useStackedLayout={useStackedLayout}
                wallAvailability={getBedWallAvailability(beds, bed, roomDimensions)}
              />
            );
          }

          return (
            <BedControlCard
              key={bed.id}
              bed={bed}
              bedTextures={bedTextures}
              cabinetPlacementAvailabilityByCabinetId={
                cabinetSidePlacementAvailabilityByCabinetId
              }
              cabinetPlacementAvailabilityByType={
                cabinetPlacementAvailabilityByBedId.get(bed.id) ?? {
                  "cabinet-1": { left: false, right: false, top: false },
                  "cabinet-2": { left: false, right: false, top: false },
                  "cabinet-3": { left: false, right: false, top: false },
                }
              }
              cabinetSwapAvailabilityByCabinetId={
                cabinetSwapAvailabilityByCabinetId
              }
              overbedAdditionAvailability={
                overbedAdditionAvailabilityByBedId.get(bed.id) ?? {
                  "top-cabinet": false,
                  "bookshelf-overbed": false,
                  "split-overbed": false,
                  "bridge-overbed": false,
                  "wall-shelf": false,
                  "split-wall-shelf": false,
                }
              }
              overbedSwapAvailabilityByCabinetId={
                overbedSwapAvailabilityByCabinetId
              }
              offsetError={getOffsetError(bed.id)}
              offsetInputValue={getOffsetInputValue(bed)}
              onAddCabinet={onAddCabinet}
              onCabinetDoorStyleChange={onCabinetDoorStyleChange}
              onCabinetHeightChange={onCabinetHeightChange}
              onCabinetPlacementChange={onCabinetPlacementChange}
              onCabinetRemove={onCabinetRemove}
              onCabinetSwap={onCabinetSwap}
              onCabinetWidthChange={onCabinetWidthChange}
              onOffsetInputBlur={onOffsetInputBlur}
              onOffsetInputChange={onOffsetInputChange}
              onOffsetStep={onOffsetStep}
              onOverbedSwap={onOverbedSwap}
              onRemove={onRemove}
              onTextureChange={onTextureChange}
              onTypeChange={onTypeChange}
              onWallChange={onWallChange}
              sizeAvailabilityByOrientation={getBedSizeAvailabilityByOrientation(
                beds,
                bed,
                roomDimensions,
              )}
              selectedTextureUrl={selectedTextureUrl}
              thumbnails={thumbnails}
              useStackedLayout={useStackedLayout}
              wallAvailability={getBedWallAvailability(
                beds,
                bed,
                roomDimensions,
              )}
            />
          );
        })}
      </div>

      {beds.length === 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {addBedButton}
          <StandaloneCabinetAddDropdown
            availability={standaloneCabinetAdditionAvailability}
            compactParent
            onAdd={onAddStandaloneCabinet}
          />
        </div>
      ) : mode === "cabinets" ? (
        <StandaloneCabinetAddDropdown
          availability={standaloneCabinetAdditionAvailability}
          onAdd={onAddStandaloneCabinet}
        />
      ) : (
        addBedButton
      )}
    </section>
  );
}

const BUILD_RECEIPT_IMAGE_WIDTH = 980;
const BUILD_RECEIPT_IMAGE_PADDING = 64;
const BUILD_RECEIPT_BLUEPRINT_MAX_DEPTH = 720;
const BUILD_RECEIPT_ROOM_DIMENSION_TABLE_HEIGHT = 124;
const BUILD_RECEIPT_BED_TABLE_HEADER_HEIGHT = 48;
const BUILD_RECEIPT_BED_TABLE_ROW_HEIGHT = 50;
const BUILD_RECEIPT_EXPORT_SCALE = 2;
const BUILD_RECEIPT_GRID_SQUARE_METERS = 0.2;
const BUILD_RECEIPT_GRID_LABEL = "20x20 cm²";
const BUILD_RECEIPT_BED_ROW_TINT_SATURATION = 45;
const BUILD_RECEIPT_BED_CABINET_TINT_SATURATION =
  BUILD_RECEIPT_BED_ROW_TINT_SATURATION;
const BUILD_RECEIPT_BED_TINT_LIGHTNESS = 94;
const BUILD_RECEIPT_BEVEL_STYLE = {
  borderRadius: "28px",
} satisfies CSSProperties;

type BuildReceiptFurnitureRow = {
  depth: string;
  height: string;
  id: string;
  name: string;
  position: string;
  projection: string;
  tint?: string;
  width: string;
};

type BuildReceiptBedPosition = "closed" | "open";

type BuildReceiptPlanRect = {
  fill?: string;
  fitLabel?: boolean;
  id: string;
  label?: string;
  stroke?: string;
  strokeWidth?: number;
  x1: number;
  x2: number;
  z1: number;
  z2: number;
};

type BuildReceiptSvg = {
  aspectRatio: number;
  dataUrl: string;
  height: number;
  markup: string;
  width: number;
};

type BuildReceiptOverlayProps = {
  beds: WallBedConfig[];
  onClose: () => void;
  roomDimensions: WallBedRoomDimensions;
};

function ReceiptIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 3h12v18l-2-1.2L14 21l-2-1.2L10 21l-2-1.2L6 21V3Z" />
      <path d="M9 7h6" />
      <path d="M9 11h6" />
      <path d="M9 15h4" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}

function escapeSvgText(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatBlueprintMeasurement(valueMeters: number) {
  const centimeters = valueMeters * 100;
  const roundedCentimeters =
    Math.abs(centimeters - Math.round(centimeters)) < 0.05
      ? Math.round(centimeters)
      : Number(centimeters.toFixed(1));

  return `${roundedCentimeters} cm`;
}

function formatBlueprintPositionMeasurement(valueMeters: number) {
  return `${Math.round(valueMeters * 100)} cm`;
}

function getBuildReceiptBedTintBaseHue(pairIndex: number) {
  if (pairIndex === 0) {
    return 90;
  }

  if (pairIndex === 1) {
    return 0;
  }

  const adjustedPairIndex = pairIndex - 2;
  let levelStartIndex = 0;
  let levelSlotCount = 2;

  while (adjustedPairIndex >= levelStartIndex + levelSlotCount) {
    levelStartIndex += levelSlotCount;
    levelSlotCount *= 2;
  }

  const slotIndex = adjustedPairIndex - levelStartIndex;
  const slotSize = 180 / levelSlotCount;

  return slotSize * (slotIndex + 0.5);
}

function getBuildReceiptBedTint(
  index: number,
  saturation = BUILD_RECEIPT_BED_ROW_TINT_SATURATION,
) {
  const pairIndex = Math.floor(index / 2);
  const pairOffset = index % 2 === 0 ? 0 : 180;
  const hue = (getBuildReceiptBedTintBaseHue(pairIndex) + pairOffset) % 360;

  return `hsl(${Number(hue.toFixed(3))}, ${saturation}%, ${BUILD_RECEIPT_BED_TINT_LIGHTNESS}%)`;
}

function getBedMeasurementProjection(dimensions: WallBedDimensions) {
  const { bed, cabinet, hinge } = dimensions;

  if (cabinet.wallOffset !== undefined) {
    return (
      cabinet.wallOffset +
      hinge.z +
      bed.length -
      bed.pivotOffsetY
    );
  }

  return hinge.z + bed.length - bed.pivotOffsetY + cabinet.depth / 2;
}

function getBuildReceiptBedName(bed: WallBedConfig) {
  const topCabinet = bed.cabinets.find(isTopCabinet);

  return topCabinet ? `${bed.name} & ${topCabinet.name}` : bed.name;
}

function createBuildReceiptFurnitureRows(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
): BuildReceiptFurnitureRow[] {
  return beds.flatMap((bed, index) => {
    const dimensions = getBedDimensions(bed);
    const wallLength = getWallLength(bed.wallId, roomDimensions);
    const position = getBedPositionCentimeters(bed, wallLength) / 100;
    const bedRow = {
      id: `receipt-${bed.standaloneCabinet ? "cabinet" : "bed"}-${bed.id}`,
      name: bed.standaloneCabinet
        ? `${bed.name} (${getCabinetLabel(bed.standaloneCabinet.type)})`
        : `${bed.name} (${getOrientationLabel(bed.orientation)} ${getSizeLabel(
            bed.size,
          )})`,
      width: formatBlueprintMeasurement(dimensions.cabinet.width),
      height: formatBlueprintMeasurement(dimensions.cabinet.height),
      depth: formatBlueprintMeasurement(dimensions.cabinet.depth),
      projection: bed.standaloneCabinet
        ? "-"
        : formatBlueprintMeasurement(getBedMeasurementProjection(dimensions)),
      tint: getBuildReceiptBedTint(index),
      position: `${getWallLabel(bed.wallId)} ${formatBlueprintPositionMeasurement(
        position,
      )}`,
    } satisfies BuildReceiptFurnitureRow;
    const cabinetRows = getPositionedCabinets(bed).map(
      ({ cabinet, positionX, width }) => {
        const cabinetLeft =
          getPhysicalBedCenter(bed) + positionX - width / 2 + wallLength / 2;

        return {
          id: `receipt-cabinet-${cabinet.id}`,
          name: cabinet.name,
          width: formatBlueprintMeasurement(width),
          height: formatBlueprintMeasurement(
            getSideCabinetHeight(bed, cabinet),
          ),
          depth: formatBlueprintMeasurement(dimensions.cabinet.depth),
          projection: "-",
          tint: getBuildReceiptBedTint(
            index,
            BUILD_RECEIPT_BED_CABINET_TINT_SATURATION,
          ),
          position: `${getWallLabel(bed.wallId)} ${formatBlueprintPositionMeasurement(
            cabinetLeft,
          )}`,
        } satisfies BuildReceiptFurnitureRow;
      },
    );
    const topCabinet = bed.cabinets.find(isTopCabinet);
    const topCabinetRows = topCabinet
      ? (() => {
          const metrics = getBedAssemblyMetrics(bed);
          const width =
            bed.orientation === "horizontal"
              ? dimensions.cabinet.width
              : metrics.width;
          const center =
            bed.orientation === "horizontal"
              ? getPhysicalBedCenter(bed)
              : bed.offsetCm / 100;
          const left = center - width / 2 + wallLength / 2;
          const height =
            bed.orientation === "horizontal"
              ? CABINET_TOP_LEVEL - dimensions.cabinet.height
              : VERTICAL_TOP_CABINET_HEIGHT;

          return [
            {
              id: `receipt-cabinet-${topCabinet.id}`,
              name: topCabinet.name,
              width: formatBlueprintMeasurement(width),
              height: formatBlueprintMeasurement(height),
              depth: formatBlueprintMeasurement(dimensions.cabinet.depth),
              projection: "-",
              tint: getBuildReceiptBedTint(
                index,
                BUILD_RECEIPT_BED_CABINET_TINT_SATURATION,
              ),
              position: `${getWallLabel(bed.wallId)} ${formatBlueprintPositionMeasurement(
                left,
              )}`,
            } satisfies BuildReceiptFurnitureRow,
          ];
        })()
      : [];

    return [bedRow, ...cabinetRows, ...topCabinetRows];
  });
}

function createPlanRect(
  id: string,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  options: Pick<
    BuildReceiptPlanRect,
    "fill" | "fitLabel" | "label" | "stroke" | "strokeWidth"
  > = {},
): BuildReceiptPlanRect {
  return {
    id,
    x1: Math.min(x1, x2),
    x2: Math.max(x1, x2),
    z1: Math.min(z1, z2),
    z2: Math.max(z1, z2),
    ...options,
  };
}

function createInsetPlanRect(
  rect: BuildReceiptPlanRect,
  insetX: number,
  insetZ: number,
  id: string,
  options: Pick<
    BuildReceiptPlanRect,
    "fill" | "fitLabel" | "label" | "stroke" | "strokeWidth"
  > = {},
) {
  const width = rect.x2 - rect.x1;
  const depth = rect.z2 - rect.z1;
  const safeInsetX = Math.min(insetX, width * 0.35);
  const safeInsetZ = Math.min(insetZ, depth * 0.35);

  return createPlanRect(
    id,
    rect.x1 + safeInsetX,
    rect.z1 + safeInsetZ,
    rect.x2 - safeInsetX,
    rect.z2 - safeInsetZ,
    options,
  );
}

function createBuildReceiptPlanRects(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  bedPosition: BuildReceiptBedPosition,
): BuildReceiptPlanRect[] {
  const roomLeft = -roomDimensions.width / 2;
  const roomRight = roomDimensions.width / 2;
  const roomCenterZ =
    WALL_BED_SCENE_LAYOUT.wallSurfaceZ + roomDimensions.depth / 2;
  const rects: BuildReceiptPlanRect[] = [];

  beds.forEach((bed, index) => {
    const dimensions = getBedDimensions(bed);
    const cabinetBackProjection = getCabinetBackProjection(dimensions);
    const cabinetFrontProjection = getCabinetFrontProjection(dimensions);
    const openBedBackProjection =
      dimensions.cabinet.wallOffset === undefined
        ? cabinetFrontProjection
        : getCabinetCenterWallOffset(dimensions) +
          dimensions.hinge.z -
          dimensions.bed.pivotOffsetY;
    const bedCabinetHalfWidth = dimensions.cabinet.width / 2;
    const bedHalfWidth = dimensions.bed.width / 2;
    const projection = getBedFootprintProjection(dimensions);
    const physicalBedOffset = getPhysicalBedCenter(bed);
    const positionedCabinets = getPositionedCabinets(bed);
    const mattressFill = "#dcecf2";
    const cabinetFill = getBuildReceiptBedTint(
      index,
      BUILD_RECEIPT_BED_CABINET_TINT_SATURATION,
    );

    if (bed.wallId === "wall-b") {
      const bedCenterZ = roomCenterZ + physicalBedOffset;
      const bedCabinetRect = createPlanRect(
        `${bed.id}-cabinet`,
        roomRight - cabinetFrontProjection,
        bedCenterZ - bedCabinetHalfWidth,
        roomRight - cabinetBackProjection,
        bedCenterZ + bedCabinetHalfWidth,
        {
          fill: cabinetFill,
          fitLabel: true,
          label: getBuildReceiptBedName(bed),
        },
      );
      const sideCabinetRects = positionedCabinets.map(
        ({ cabinet, positionX, width }) => {
          const cabinetCenterZ = bedCenterZ + positionX;

          return createPlanRect(
            `cabinet-${cabinet.id}`,
            roomRight - cabinetFrontProjection,
            cabinetCenterZ - width / 2,
            roomRight - cabinetBackProjection,
            cabinetCenterZ + width / 2,
            { fill: cabinetFill, fitLabel: true, label: cabinet.name },
          );
        },
      );
      const cabinetRects = [bedCabinetRect, ...sideCabinetRects];

      if (bedPosition === "closed") {
        rects.push(...cabinetRects);

        return;
      }

      const bedRect = createPlanRect(
        `${bed.id}-bed`,
        roomRight - projection,
        bedCenterZ - bedHalfWidth,
        roomRight - openBedBackProjection,
        bedCenterZ + bedHalfWidth,
        { fill: "transparent" },
      );

      rects.push(
        ...cabinetRects,
        bedRect,
        createInsetPlanRect(bedRect, 0.1, 0.08, `${bed.id}-mattress`, {
          fill: mattressFill,
          stroke: "none",
        }),
      );

      return;
    }

    if (bed.wallId === "wall-c") {
      const bedCenterZ = roomCenterZ - physicalBedOffset;
      const bedCabinetRect = createPlanRect(
        `${bed.id}-cabinet`,
        roomLeft + cabinetBackProjection,
        bedCenterZ - bedCabinetHalfWidth,
        roomLeft + cabinetFrontProjection,
        bedCenterZ + bedCabinetHalfWidth,
        {
          fill: cabinetFill,
          fitLabel: true,
          label: getBuildReceiptBedName(bed),
        },
      );
      const sideCabinetRects = positionedCabinets.map(
        ({ cabinet, positionX, width }) => {
          const cabinetCenterZ = bedCenterZ - positionX;

          return createPlanRect(
            `cabinet-${cabinet.id}`,
            roomLeft + cabinetBackProjection,
            cabinetCenterZ - width / 2,
            roomLeft + cabinetFrontProjection,
            cabinetCenterZ + width / 2,
            { fill: cabinetFill, fitLabel: true, label: cabinet.name },
          );
        },
      );
      const cabinetRects = [bedCabinetRect, ...sideCabinetRects];

      if (bedPosition === "closed") {
        rects.push(...cabinetRects);

        return;
      }

      const bedRect = createPlanRect(
        `${bed.id}-bed`,
        roomLeft + openBedBackProjection,
        bedCenterZ - bedHalfWidth,
        roomLeft + projection,
        bedCenterZ + bedHalfWidth,
        { fill: "transparent" },
      );

      rects.push(
        ...cabinetRects,
        bedRect,
        createInsetPlanRect(bedRect, 0.1, 0.08, `${bed.id}-mattress`, {
          fill: mattressFill,
          stroke: "none",
        }),
      );

      return;
    }

    const bedCenterX = physicalBedOffset;
    const bedCabinetRect = createPlanRect(
      `${bed.id}-cabinet`,
      bedCenterX - bedCabinetHalfWidth,
      WALL_BED_SCENE_LAYOUT.wallSurfaceZ + cabinetBackProjection,
      bedCenterX + bedCabinetHalfWidth,
      WALL_BED_SCENE_LAYOUT.wallSurfaceZ + cabinetFrontProjection,
      {
        fill: cabinetFill,
        fitLabel: true,
        label: getBuildReceiptBedName(bed),
      },
    );
    const sideCabinetRects = positionedCabinets.map(
      ({ cabinet, positionX, width }) => {
        const cabinetCenterX = bedCenterX + positionX;

        return createPlanRect(
          `cabinet-${cabinet.id}`,
          cabinetCenterX - width / 2,
          WALL_BED_SCENE_LAYOUT.wallSurfaceZ + cabinetBackProjection,
          cabinetCenterX + width / 2,
          WALL_BED_SCENE_LAYOUT.wallSurfaceZ + cabinetFrontProjection,
          { fill: cabinetFill, fitLabel: true, label: cabinet.name },
        );
      },
    );
    const cabinetRects = [bedCabinetRect, ...sideCabinetRects];

    if (bedPosition === "closed") {
      rects.push(...cabinetRects);

      return;
    }

    const bedRect = createPlanRect(
      `${bed.id}-bed`,
      bedCenterX - bedHalfWidth,
      WALL_BED_SCENE_LAYOUT.wallSurfaceZ + openBedBackProjection,
      bedCenterX + bedHalfWidth,
      WALL_BED_SCENE_LAYOUT.wallSurfaceZ + projection,
      { fill: "transparent" },
    );
    rects.push(
      ...cabinetRects,
      bedRect,
      createInsetPlanRect(bedRect, 0.08, 0.1, `${bed.id}-mattress`, {
        fill: mattressFill,
        stroke: "none",
      }),
    );
  });

  return rects;
}

function getFittedPlanLabelFontSize(
  text: string,
  width: number,
  height: number,
) {
  const maximumFontSize = 18;
  const availableWidth = Math.max(1, width - 8);
  const availableHeight = Math.max(1, height - 6);
  const estimatedTextWidthAtMaximumSize = Math.max(
    1,
    text.length * maximumFontSize * 0.62,
  );

  return Number(
    Math.max(
      1,
      Math.min(
        maximumFontSize,
        availableHeight,
        (maximumFontSize * availableWidth) /
          estimatedTextWidthAtMaximumSize,
      ),
    ).toFixed(3),
  );
}

function createBuildReceiptSvg(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
  bedPosition: BuildReceiptBedPosition,
): BuildReceiptSvg {
  const imageWidth = BUILD_RECEIPT_IMAGE_WIDTH;
  const contentX = BUILD_RECEIPT_IMAGE_PADDING;
  const contentWidth = imageWidth - BUILD_RECEIPT_IMAGE_PADDING * 2;
  const roomWidth = Math.max(0.01, roomDimensions.width);
  const roomDepth = Math.max(0.01, roomDimensions.depth);
  const blueprintScale = Math.min(
    contentWidth / roomWidth,
    BUILD_RECEIPT_BLUEPRINT_MAX_DEPTH / roomDepth,
  );
  const blueprintWidth = roomWidth * blueprintScale;
  const blueprintHeight = roomDepth * blueprintScale;
  const furnitureRows = createBuildReceiptFurnitureRows(beds, roomDimensions);
  const bedTableHeight =
    42 +
    BUILD_RECEIPT_BED_TABLE_HEADER_HEIGHT +
    Math.max(1, furnitureRows.length) * BUILD_RECEIPT_BED_TABLE_ROW_HEIGHT;
  const imageHeight =
    BUILD_RECEIPT_IMAGE_PADDING +
    blueprintHeight +
    42 +
    BUILD_RECEIPT_ROOM_DIMENSION_TABLE_HEIGHT +
    34 +
    bedTableHeight +
    BUILD_RECEIPT_IMAGE_PADDING;
  const blueprintX = contentX + (contentWidth - blueprintWidth) / 2;
  const blueprintY = BUILD_RECEIPT_IMAGE_PADDING;
  const roomTableY = blueprintY + blueprintHeight + 42;
  const bedTableY =
    roomTableY + BUILD_RECEIPT_ROOM_DIMENSION_TABLE_HEIGHT + 34;
  const roomWorldLeft = -roomDimensions.width / 2;
  const roomWorldTop = WALL_BED_SCENE_LAYOUT.wallSurfaceZ;
  const mapX = (worldX: number) =>
    blueprintX + ((worldX - roomWorldLeft) / roomWidth) * blueprintWidth;
  const mapZ = (worldZ: number) =>
    blueprintY +
    ((worldZ - roomWorldTop) / roomDepth) * blueprintHeight;
  const planRects = createBuildReceiptPlanRects(
    beds,
    roomDimensions,
    bedPosition,
  );
  const bedTitleNoun = beds.length === 1 ? "bed" : "beds";
  const bedPositionTitle = bedPosition === "open" ? "opened" : "closed";
  const blueprintTitleY = blueprintY - 34;
  const gridSquareSize = blueprintScale * BUILD_RECEIPT_GRID_SQUARE_METERS;
  const gridLegendSquareSize = Math.min(Math.max(gridSquareSize, 22), 32);
  const gridLegendEqualsGap = 12;
  const gridLegendEqualsWidth = 18;
  const gridLegendLabelGap = 12;
  const gridLegendLabelWidth = 121;
  const gridLegendEqualsX = gridLegendSquareSize + gridLegendEqualsGap;
  const gridLegendLabelX =
    gridLegendEqualsX +
    gridLegendEqualsWidth +
    gridLegendLabelGap;
  const gridLegendWidth = gridLegendLabelX + gridLegendLabelWidth;
  const gridLegendX = contentX + contentWidth - gridLegendWidth;
  const gridLegendY = blueprintTitleY - gridLegendSquareSize / 2 - 2;
  const gridLegend = `
    <g transform="translate(${gridLegendX} ${gridLegendY})">
      <rect width="${gridLegendSquareSize}" height="${gridLegendSquareSize}" class="grid-legend-square" />
      <text x="${gridLegendEqualsX}" y="${gridLegendSquareSize / 2 + 8}" class="grid-legend-text">=</text>
      <text x="${gridLegendWidth}" y="${gridLegendSquareSize / 2 + 8}" class="grid-legend-text" text-anchor="end">${BUILD_RECEIPT_GRID_LABEL}</text>
    </g>
  `;
  const gridLines = Array.from({
    length:
      Math.floor(roomWidth / BUILD_RECEIPT_GRID_SQUARE_METERS + 0.0001) + 1,
  })
    .map((_, index) => {
      const x = mapX(
        roomWorldLeft + index * BUILD_RECEIPT_GRID_SQUARE_METERS,
      );

      return `<path d="M ${x} ${blueprintY} V ${blueprintY + blueprintHeight}" class="grid-line" />`;
    })
    .join("") +
    Array.from({
      length:
        Math.floor(roomDepth / BUILD_RECEIPT_GRID_SQUARE_METERS + 0.0001) + 1,
    })
      .map((_, index) => {
        const y = mapZ(
          roomWorldTop + index * BUILD_RECEIPT_GRID_SQUARE_METERS,
        );

        return `<path d="M ${blueprintX} ${y} H ${blueprintX + blueprintWidth}" class="grid-line" />`;
      })
      .join("");
  const rectMarkup = planRects
    .map((rect) => {
      const x = mapX(rect.x1);
      const y = mapZ(rect.z1);
      const width = mapX(rect.x2) - x;
      const height = mapZ(rect.z2) - y;
      const stroke = rect.stroke ?? "#111111";
      const fill = rect.fill ?? "transparent";
      const strokeWidth = rect.strokeWidth ?? 2.4;
      const labelCenterX = x + width / 2;
      const labelCenterY = y + height / 2;
      const shouldRotateFittedLabel = Boolean(rect.fitLabel && height > width);
      const fittedLabelWidth = shouldRotateFittedLabel ? height : width;
      const fittedLabelHeight = shouldRotateFittedLabel ? width : height;
      const fittedLabelTransform = shouldRotateFittedLabel
        ? ` transform="rotate(90 ${labelCenterX} ${labelCenterY})"`
        : "";
      const label = rect.label
        ? rect.fitLabel
          ? `<text x="${labelCenterX}" y="${labelCenterY}" class="plan-label" style="font-size:${getFittedPlanLabelFontSize(
              rect.label,
              fittedLabelWidth,
              fittedLabelHeight,
            )}px" text-anchor="middle" dominant-baseline="middle"${fittedLabelTransform}>${escapeSvgText(rect.label)}</text>`
          : `<text x="${x + width / 2}" y="${y + height / 2 + 6}" class="plan-label" text-anchor="middle">${escapeSvgText(
              rect.label,
            )}</text>`
        : "";

      return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />${label}`;
    })
    .join("");
  const roomDimensionHeaders = ["Wall A", "Wall B/C", "Height"];
  const roomDimensionValues = [
    formatBlueprintMeasurement(roomDimensions.width),
    formatBlueprintMeasurement(roomDimensions.depth),
    formatBlueprintMeasurement(roomDimensions.height),
  ];
  const roomColumnWidth = contentWidth / 3;
  const roomDimensionTable = `
    <text x="${contentX}" y="${roomTableY}" class="table-title">Room dimensions</text>
    <g transform="translate(${contentX} ${roomTableY + 18})">
      <rect width="${contentWidth}" height="84" class="table-outer" />
      <path d="M 0 38 H ${contentWidth}" class="table-line" />
      <path d="M ${roomColumnWidth} 0 V 84" class="table-line" />
      <path d="M ${roomColumnWidth * 2} 0 V 84" class="table-line" />
      ${roomDimensionHeaders
        .map(
          (label, index) =>
            `<text x="${roomColumnWidth * index + roomColumnWidth / 2}" y="25" class="table-head" text-anchor="middle">${label}</text>`,
        )
        .join("")}
      ${roomDimensionValues
        .map(
          (value, index) =>
            `<text x="${roomColumnWidth * index + roomColumnWidth / 2}" y="64" class="table-value" text-anchor="middle">${value}</text>`,
        )
        .join("")}
    </g>
  `;
  const bedColumns = [
    { label: "Piece", width: 230 },
    { label: "Width", width: (contentWidth - 230) / 5 },
    { label: "Depth", width: (contentWidth - 230) / 5 },
    { label: "Height", width: (contentWidth - 230) / 5 },
    { label: "Projection", width: (contentWidth - 230) / 5 },
    { label: "Position", width: (contentWidth - 230) / 5 },
  ];
  const bedColumnOffsets = bedColumns.reduce<number[]>((offsets, column) => {
    offsets.push((offsets[offsets.length - 1] ?? 0) + column.width);

    return offsets;
  }, []);
  const bedRowValues =
    furnitureRows.length > 0
      ? furnitureRows
      : [
          {
            id: "receipt-bed-empty",
            name: "No furniture selected",
            width: "-",
            height: "-",
            depth: "-",
            projection: "-",
            position: "-",
          },
        ];
  const bedTableRowFills = bedRowValues
    .map((row, rowIndex) => {
      if (!row.tint) {
        return "";
      }

      const y =
        BUILD_RECEIPT_BED_TABLE_HEADER_HEIGHT +
        rowIndex * BUILD_RECEIPT_BED_TABLE_ROW_HEIGHT;

      return `<rect x="0" y="${y}" width="${contentWidth}" height="${BUILD_RECEIPT_BED_TABLE_ROW_HEIGHT}" fill="${row.tint}" />`;
    })
    .join("");
  const bedTableRows = bedRowValues
    .map((row, rowIndex) => {
      const y =
        BUILD_RECEIPT_BED_TABLE_HEADER_HEIGHT +
        rowIndex * BUILD_RECEIPT_BED_TABLE_ROW_HEIGHT;
      const values = [
        row.name,
        row.width,
        row.depth,
        row.height,
        row.projection,
        row.position,
      ];

      return `
        <path d="M 0 ${y} H ${contentWidth}" class="table-line" />
        ${values
          .map((value, columnIndex) => {
            const previousOffset =
              columnIndex === 0 ? 0 : bedColumnOffsets[columnIndex - 1];
            const column = bedColumns[columnIndex];
            const x =
              columnIndex === 0
                ? previousOffset + 14
                : previousOffset + column.width / 2;
            const anchor = columnIndex === 0 ? "start" : "middle";

            return `<text x="${x}" y="${y + 31}" class="table-value table-small" text-anchor="${anchor}">${escapeSvgText(
              value,
            )}</text>`;
          })
          .join("")}
      `;
    })
    .join("");
  const bedTable = `
    <text x="${contentX}" y="${bedTableY}" class="table-title">Furniture</text>
    <g transform="translate(${contentX} ${bedTableY + 18})">
      <rect width="${contentWidth}" height="${bedTableHeight - 42}" class="table-outer" />
      ${bedTableRowFills}
      <path d="M 0 ${BUILD_RECEIPT_BED_TABLE_HEADER_HEIGHT} H ${contentWidth}" class="table-line" />
      ${bedColumnOffsets
        .slice(0, -1)
        .map((offset) => `<path d="M ${offset} 0 V ${bedTableHeight - 42}" class="table-line" />`)
        .join("")}
      ${bedColumns
        .map((column, index) => {
          const previousOffset = index === 0 ? 0 : bedColumnOffsets[index - 1];
          const x =
            index === 0 ? previousOffset + 14 : previousOffset + column.width / 2;
          const anchor = index === 0 ? "start" : "middle";

          return `<text x="${x}" y="31" class="table-head table-small" text-anchor="${anchor}">${column.label}</text>`;
        })
        .join("")}
      ${bedTableRows}
      <rect width="${contentWidth}" height="${bedTableHeight - 42}" class="table-outline" />
    </g>
  `;
  const markup = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${imageWidth}" height="${imageHeight}" viewBox="0 0 ${imageWidth} ${imageHeight}">
      <style>
        .grid-line { fill: none; stroke: #d7e4e8; stroke-width: 1; }
        .grid-legend-square { fill: #d7e4e8; fill-opacity: 1; stroke: #b9ced4; stroke-width: 1.4; }
        .grid-legend-text { fill: #111111; font-family: Arial, sans-serif; font-size: 25px; font-weight: 700; }
        .plan-label { fill: #111111; font-family: Arial, sans-serif; font-size: 18px; font-weight: 700; }
        .table-title { fill: #111111; font-family: Arial, sans-serif; font-size: 26px; font-weight: 700; }
        .table-head { fill: #111111; font-family: Arial, sans-serif; font-size: 18px; font-weight: 700; }
        .table-value { fill: #111111; font-family: Arial, sans-serif; font-size: 20px; font-weight: 600; }
        .table-small { font-size: 17px; }
        .footer-note { fill: #344238; font-family: Arial, sans-serif; font-size: 17px; font-weight: 600; }
        .table-line { fill: none; stroke: #111111; stroke-width: 1.7; }
        .table-outer { fill: rgba(255,255,255,0.5); stroke: #111111; stroke-width: 2; }
        .table-outline { fill: none; stroke: #111111; stroke-width: 2; }
      </style>
      <rect width="${imageWidth}" height="${imageHeight}" fill="#fdfcf8" />
      <rect x="${blueprintX}" y="${blueprintY}" width="${blueprintWidth}" height="${blueprintHeight}" fill="#f7fbfc" stroke="#111111" stroke-width="3" />
      ${gridLines}
      <rect x="${blueprintX}" y="${blueprintY}" width="${blueprintWidth}" height="${blueprintHeight}" fill="none" stroke="#111111" stroke-width="3" />
      <text x="${contentX + contentWidth / 2}" y="${blueprintTitleY}" class="table-title" text-anchor="middle">Room blueprint - ${bedTitleNoun} ${bedPositionTitle}</text>
      ${gridLegend}
      <text x="${blueprintX + blueprintWidth / 2}" y="${blueprintY - 8}" class="table-head" text-anchor="middle">Wall A</text>
      ${rectMarkup}
      <text x="${blueprintX + blueprintWidth + 18}" y="${blueprintY + blueprintHeight / 2}" class="table-head" text-anchor="middle" transform="rotate(90 ${blueprintX + blueprintWidth + 18} ${blueprintY + blueprintHeight / 2})">Wall B</text>
      <text x="${blueprintX - 18}" y="${blueprintY + blueprintHeight / 2}" class="table-head" text-anchor="middle" transform="rotate(-90 ${blueprintX - 18} ${blueprintY + blueprintHeight / 2})">Wall C</text>
      ${roomDimensionTable}
      ${bedTable}
      <text x="${contentX + contentWidth / 2}" y="${imageHeight - 30}" class="footer-note" text-anchor="middle">Position distance is measured from the left side of the wall</text>
    </svg>
  `.trim();

  return {
    aspectRatio: imageWidth / imageHeight,
    dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`,
    height: imageHeight,
    markup,
    width: imageWidth,
  };
}

function downloadBuildReceiptImage(receipt: BuildReceiptSvg, filename: string) {
  const image = new Image();
  const svgBlob = new Blob([receipt.markup], {
    type: "image/svg+xml;charset=utf-8",
  });
  const objectUrl = URL.createObjectURL(svgBlob);

  image.onload = () => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    canvas.width = Math.ceil(receipt.width * BUILD_RECEIPT_EXPORT_SCALE);
    canvas.height = Math.ceil(receipt.height * BUILD_RECEIPT_EXPORT_SCALE);

    if (!context) {
      URL.revokeObjectURL(objectUrl);

      return;
    }

    context.fillStyle = "#fdfcf8";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(objectUrl);
    canvas.toBlob((blob) => {
      if (!blob) {
        return;
      }

      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(downloadUrl);
    }, "image/png");
  };
  image.src = objectUrl;
}

function BuildReceiptOverlay({
  beds,
  onClose,
  roomDimensions,
}: BuildReceiptOverlayProps) {
  const receipts = useMemo(
    () => [
      {
        alt: "Open wall bed room blueprint with room dimensions and bed cabinet table",
        filename: "wall-bed-blueprint-open.png",
        label: "open",
        receipt: createBuildReceiptSvg(beds, roomDimensions, "open"),
      },
      {
        alt: "Closed wall bed room blueprint with room dimensions and bed cabinet table",
        filename: "wall-bed-blueprint-closed.png",
        label: "closed",
        receipt: createBuildReceiptSvg(beds, roomDimensions, "closed"),
      },
    ],
    [beds, roomDimensions],
  );
  const panelStyle = {
    ...BUILD_RECEIPT_BEVEL_STYLE,
    aspectRatio: `${receipts[0].receipt.width} / ${receipts[0].receipt.height}`,
  } satisfies CSSProperties;

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", closeOnEscape);

    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[2500] overflow-y-auto bg-black/75 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-label="Room blueprint receipt"
      onClick={onClose}
    >
      <div
        className="relative z-10 flex min-h-[calc(100svh-3rem)] w-full flex-col items-center justify-center gap-4 py-12"
      >
        <div className="grid w-full max-w-[34rem] grid-cols-1 items-start gap-x-4 gap-y-20 wide-desktop-landscape:max-w-[70rem] wide-desktop-landscape:grid-cols-2 wide-desktop-landscape:gap-y-4">
          {receipts.map((receiptItem) => (
            <div
              key={`receipt-${receiptItem.label}`}
              className="relative min-w-0"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                className="absolute bottom-[calc(100%+0.5rem)] left-1/2 z-10 flex h-10 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-[#fdfcf8] px-4 font-sans text-sm font-bold capitalize text-[#22352b] shadow-[0_12px_34px_rgba(0,0,0,0.24)] transition-colors hover:bg-[#eef3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-black/60"
                type="button"
                onClick={() =>
                  downloadBuildReceiptImage(
                    receiptItem.receipt,
                    receiptItem.filename,
                  )
                }
              >
                <DownloadIcon />
                <span>Export {receiptItem.label}</span>
              </button>

              <div
                className="w-full overflow-hidden bg-[#fdfcf8] p-2 shadow-[0_28px_90px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-white/35"
                style={panelStyle}
              >
                <img
                  className="block h-full w-full select-none object-fill"
                  src={receiptItem.receipt.dataUrl}
                  alt={receiptItem.alt}
                  draggable={false}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

type PricePaySectionProps = {
  beds: WallBedConfig[];
  roomDimensions: WallBedRoomDimensions;
};

function PricePaySection({ beds, roomDimensions }: PricePaySectionProps) {
  const reviewRootRef = useRef<HTMLDivElement>(null);
  const reviewButtonRef = useRef<HTMLButtonElement>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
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
    <>
      <section
        className="w-full shrink-0 px-2 pt-3 sm:px-3 desktop-landscape:px-8"
        aria-label="Price and payment"
      >
        <div className="mx-auto flex w-full max-w-[32rem] flex-nowrap items-center justify-between gap-2 border-t border-[#d8e2d4] pt-4 sm:gap-4 desktop-landscape:max-w-[36rem]">
          <div className="flex min-w-0 flex-1 items-center desktop-landscape:flex-none desktop-landscape:shrink-0">
            <span className="flex w-full min-w-0 font-sans font-bold leading-none text-[#22352b] desktop-landscape:hidden">
              <AdaptivePillLabel
                align="left"
                maxFontSize={MOBILE_PRICE_VALUE_MAX_FONT_SIZE_PX}
                minFontSize={14}
                text={formatKwdPrice(orderReview.totalKwd)}
              />
            </span>
            <span className="hidden truncate font-sans text-2xl font-bold leading-none text-[#22352b] desktop-landscape:block">
              {formatKwdPrice(orderReview.totalKwd)}
            </span>
          </div>
          <div
            ref={reviewRootRef}
            className="relative ml-auto flex min-w-0 shrink-0 items-center justify-end gap-1 sm:gap-3"
          >
            <button
              className="flex h-10 cursor-pointer items-center whitespace-nowrap font-sans text-xs font-bold text-[#30483b] transition-colors hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8] sm:px-1 sm:text-sm"
              type="button"
              onClick={() => {
                setIsReviewOpen(false);
                setIsReceiptOpen(true);
              }}
            >
              <span className="desktop-landscape:hidden">Blueprint</span>
              <span className="hidden desktop-landscape:inline">
                Show blueprint
              </span>
            </button>

            <button
              ref={reviewButtonRef}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#30483b] transition-colors hover:bg-[#eef3eb] hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8] sm:h-10 sm:w-10"
              type="button"
              aria-label="Review order"
              aria-controls={isReviewOpen ? "wall-bed-order-review" : undefined}
              aria-expanded={isReviewOpen}
              aria-haspopup="dialog"
              title="Review order"
              onClick={() => setIsReviewOpen((currentIsOpen) => !currentIsOpen)}
            >
              <ReceiptIcon />
            </button>

            {isReviewOpen ? (
              <div
                id="wall-bed-order-review"
                className="absolute bottom-[calc(100%+0.65rem)] right-0 z-[1200] w-[min(20rem,calc(100vw-2rem))] rounded-[1.15rem] border border-[#ccd9c8] bg-[#fdfcf8] p-3 shadow-[0_18px_42px_rgba(48,72,59,0.18)]"
                role="dialog"
                aria-label="Order review"
              >
                <div className="max-h-[min(18rem,55svh)] overflow-y-auto pr-1 [scrollbar-color:#b0b0b0_transparent] [scrollbar-width:thin]">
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
                                className="font-sans text-xs font-semibold text-[#596d60]"
                              >
                                <span className="block truncate">
                                  {childItem.label}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))
                  ) : (
                    <p className="px-1 py-3 font-sans text-sm font-semibold text-[#6b7a6b]">
                      No furniture selected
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
              className="h-10 shrink-0 cursor-pointer rounded-full bg-[#30483b] px-4 font-sans text-sm font-bold text-[#fdfcf8] transition-colors hover:bg-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8] sm:h-12 sm:px-8 sm:text-base"
              type="button"
              onClick={() => setIsReviewOpen(false)}
            >
              Continue
            </button>
          </div>
        </div>
      </section>

      {isReceiptOpen ? (
        <BuildReceiptOverlay
          beds={beds}
          roomDimensions={roomDimensions}
          onClose={() => setIsReceiptOpen(false)}
        />
      ) : null}
    </>
  );
}

function createSceneCodeAttachment(
  cabinet: WallBedCabinetConfig,
): SceneCodeAttachment {
  if (isSimpleVerticalSideAccessory(cabinet)) {
    return {
      kind: "simple-vertical-accessory",
      placement: cabinet.placement,
      variant: cabinet.simpleAccessory,
    };
  }

  if (isSideCabinet(cabinet)) {
    return {
      doorStyle: cabinet.doorStyle,
      height: cabinet.height,
      kind: "side-cabinet",
      placement: cabinet.placement,
      type: cabinet.type,
      widthCm: cabinet.widthCm,
    };
  }

  return {
    compartmentCount: cabinet.compartmentCount,
    doorStyle: cabinet.doorStyle === "full" ? "full" : "none",
    kind: "top",
    type: cabinet.type,
  };
}

function createSceneCodeState(
  beds: WallBedConfig[],
  configurationMode: ConfigurationMode,
  roomDimensions: WallBedRoomDimensions,
  textureId: string,
): SceneCodeState {
  const mode: SceneCodeMode =
    beds.length === 0
      ? "empty"
      : configurationMode === "cabinets"
        ? "cabinets"
        : "beds";
  const groups = beds.map(
    (bed): SceneCodeBedGroup | SceneCodeStandaloneCabinetGroup => {
      const attachments = bed.cabinets.map(createSceneCodeAttachment);

      if (mode === "cabinets") {
        if (!bed.standaloneCabinet) {
          throw new Error("Cabinet scene contains a bed.");
        }

        return {
          attachments,
          doorStyle: bed.standaloneCabinet.doorStyle,
          height: bed.standaloneCabinet.height,
          kind: "standalone-cabinet",
          offsetCm: bed.offsetCm,
          type: bed.standaloneCabinet.type,
          wallId: bed.wallId,
          widthCm: bed.standaloneCabinet.widthCm,
        };
      }

      if (bed.standaloneCabinet) {
        throw new Error("Bed scene contains a standalone cabinet.");
      }

      return {
        attachments,
        kind: "bed",
        offsetCm: bed.offsetCm,
        orientation: bed.orientation,
        size: bed.size,
        wallId: bed.wallId,
      };
    },
  );

  return {
    groups,
    mode,
    roomDimensions: {
      depth: normalizeRoomDimensionMeters(roomDimensions.depth),
      height: normalizeRoomDimensionMeters(roomDimensions.height),
      width: normalizeRoomDimensionMeters(roomDimensions.width),
    },
    textureId,
  };
}

function createCabinetFromSceneCode(
  attachment: SceneCodeAttachment,
  id: number,
  bed: WallBedConfig,
): WallBedCabinetConfig {
  if (attachment.kind === "side-cabinet") {
    return {
      ...createCabinetConfig(
        id,
        attachment.type,
        attachment.placement,
        attachment.widthCm,
      ),
      doorStyle: attachment.doorStyle,
      height: attachment.height,
    };
  }

  if (attachment.kind === "simple-vertical-accessory") {
    const cabinetType: CabinetOptionId =
      attachment.variant === "three-side-shelves"
        ? "cabinet-1"
        : "cabinet-2";
    const cabinet = createSimpleVerticalSideAccessoryConfig(
      id,
      cabinetType,
      attachment.placement,
    );

    if (!cabinet) {
      throw new Error("Scene side accessory is invalid.");
    }

    return cabinet;
  }

  return {
    ...createTopCabinetConfig(id, bed, attachment.type),
    compartmentCount: attachment.compartmentCount,
    doorStyle: attachment.doorStyle,
  };
}

function createBedsFromSceneCode(state: SceneCodeState) {
  let nextCabinetId = 1;
  const beds = state.groups.map((group, index): WallBedConfig => {
    const id = index + 1;
    let bed: WallBedConfig;

    if (group.kind === "bed") {
      bed = {
        ...createDefaultBed(id, group.offsetCm, group.size, group.wallId),
        orientation: group.orientation,
      };
    } else {
      bed = {
        ...createStandaloneCabinetGroup(
          id,
          group.type,
          group.offsetCm,
          group.wallId,
        ),
        standaloneCabinet: {
          doorStyle: group.doorStyle,
          height: group.height,
          type: group.type,
          widthCm: group.widthCm,
        },
      };
    }

    const cabinets = group.attachments.map((attachment) => {
      const cabinet = createCabinetFromSceneCode(
        attachment,
        nextCabinetId,
        bed,
      );
      nextCabinetId += 1;
      return cabinet;
    });

    return {
      ...bed,
      cabinets,
    };
  });

  return state.mode === "cabinets"
    ? renameStandaloneCabinetGroups(beds)
    : renameBeds(beds);
}

type InitialBuildSceneState = {
  beds: WallBedConfig[];
  configurationMode: ConfigurationMode;
  roomDimensions: WallBedRoomDimensions;
  textureId: string;
};

function createDefaultBuildSceneState(): InitialBuildSceneState {
  return {
    beds: [],
    configurationMode: null,
    roomDimensions: {
      ...WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
      width: DEFAULT_ROOM_WIDTH_METERS,
    },
    textureId: DEFAULT_BED_TEXTURE_OPTION.id,
  };
}

function createInitialBuildSceneState(
  initialSceneCode?: string,
): InitialBuildSceneState {
  if (!initialSceneCode) {
    return createDefaultBuildSceneState();
  }

  const scene = decodeSceneCode(initialSceneCode);

  if (!scene) {
    return createDefaultBuildSceneState();
  }

  try {
    const beds = createBedsFromSceneCode(scene);
    const roomDimensionMinimums = getRoomDimensionLowerBounds(beds);
    const roomIsLargeEnough = ROOM_DIMENSION_FIELDS.every(
      ({ id }) =>
        scene.roomDimensions[id] + BED_INTERVAL_EPSILON >=
        roomDimensionMinimums[id],
    );

    if (
      !roomIsLargeEnough ||
      (beds.length > 0 &&
        !areBedPlacementsValid(beds, scene.roomDimensions))
    ) {
      return createDefaultBuildSceneState();
    }

    return {
      beds,
      configurationMode:
        scene.mode === "beds"
          ? "beds"
          : scene.mode === "cabinets"
            ? "cabinets"
            : null,
      roomDimensions: scene.roomDimensions,
      textureId: scene.textureId,
    };
  } catch {
    return createDefaultBuildSceneState();
  }
}

type VerticalWallBedShowcaseProps = {
  initialSceneCode?: string;
};

export function VerticalWallBedShowcase({
  initialSceneCode,
}: VerticalWallBedShowcaseProps = {}) {
  const [initialScene] = useState(() =>
    createInitialBuildSceneState(initialSceneCode),
  );
  const { isOpen, open, close } = useVerticalWallBedControls();
  const parameterPanelRef = useRef<HTMLDivElement>(null);
  const parameterDragScrollRef = useRef<ParameterDragScrollState | null>(null);
  const [beds, setBeds] = useState<WallBedConfig[]>(initialScene.beds);
  const [configurationMode, setConfigurationMode] =
    useState<ConfigurationMode>(initialScene.configurationMode);
  const [cameraZoomResetKey, setCameraZoomResetKey] = useState(0);
  const [areCabinetDoorsOpen, setAreCabinetDoorsOpen] = useState(false);
  const [bedTextures, setBedTextures] = useState<BedTextureOption[]>([
    DEFAULT_BED_TEXTURE_OPTION,
  ]);
  const [selectedBedTextureId, setSelectedBedTextureId] = useState(
    initialScene.textureId,
  );
  const [wallBedThumbnails, setWallBedThumbnails] =
    useState<WallBedThumbnailGroups>(() => createEmptyWallBedThumbnailGroups());
  const [offsetInputErrors, setOffsetInputErrors] = useState<
    Record<number, string>
  >({});
  const [offsetInputValues, setOffsetInputValues] = useState<
    Record<number, string>
  >({});
  const [showMeasurements, setShowMeasurements] = useState(false);
  const [showNames, setShowNames] = useState(true);
  const [isTopCornerViewActive, setIsTopCornerViewActive] = useState(false);
  const [isParameterDragScrolling, setIsParameterDragScrolling] =
    useState(false);
  const [mobileCanvasHeightPercent, setMobileCanvasHeightPercent] = useState(
    MOBILE_CANVAS_DEFAULT_HEIGHT_PERCENT,
  );
  const [roomDimensionInputs, setRoomDimensionInputs] =
    useState<RoomDimensionInputValues>({
      width: formatRoomDimensionInputValue(
        initialScene.roomDimensions.width,
      ),
      depth: formatRoomDimensionInputValue(
        initialScene.roomDimensions.depth,
      ),
      height: formatRoomDimensionInputValue(
        initialScene.roomDimensions.height,
      ),
    });
  const [roomDimensionWarnings, setRoomDimensionWarnings] =
    useState<RoomDimensionWarningMessages>({
      width: "",
      depth: "",
      height: "",
    });
  const [roomDimensions, setRoomDimensions] =
    useState<WallBedRoomDimensions>(initialScene.roomDimensions);
  const selectedBedTextureUrl = useMemo(
    () =>
      bedTextures.find((texture) => texture.id === selectedBedTextureId)?.url ??
      createBedTextureUrl(selectedBedTextureId),
    [bedTextures, selectedBedTextureId],
  );
  const sceneCode = useMemo(
    () =>
      encodeSceneCode(
        createSceneCodeState(
          beds,
          configurationMode,
          roomDimensions,
          selectedBedTextureId,
        ),
      ),
    [beds, configurationMode, roomDimensions, selectedBedTextureId],
  );

  useEffect(() => {
    const nextPathname = beds.length === 0 ? "/build" : `/build/${sceneCode}`;

    if (window.location.pathname === nextPathname) {
      return;
    }

    window.history.replaceState(
      null,
      "",
      `${nextPathname}${window.location.search}${window.location.hash}`,
    );
  }, [beds.length, sceneCode]);
  const hasCabinetDoors = useMemo(
    () =>
      beds.some((bed) =>
        Boolean(
          bed.standaloneCabinet &&
            bed.standaloneCabinet.doorStyle !== "none",
        ) ||
        bed.cabinets.some((cabinet) => cabinet.doorStyle !== "none"),
      ),
    [beds],
  );

  useEffect(() => {
    if (!hasCabinetDoors) {
      setAreCabinetDoorsOpen(false);
    }
  }, [hasCabinetDoors]);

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

  const roomDimensionMinimums = useMemo(
    () => getRoomDimensionMinimums(beds, roomDimensions),
    [beds, roomDimensions],
  );
  const safeRoomDimensions = roomDimensions;
  const roomDimensionValidation = {
    width: {
      ...parseRoomDimensionInput(
        roomDimensionInputs.width,
        roomDimensionMinimums.width,
      ),
      ...(roomDimensionWarnings.width
        ? {
            isValid: false,
            isEmpty: false,
            message: roomDimensionWarnings.width,
          }
        : {}),
    },
    height: {
      ...parseRoomDimensionInput(
        roomDimensionInputs.height,
        roomDimensionMinimums.height,
      ),
      ...(roomDimensionWarnings.height
        ? {
            isValid: false,
            isEmpty: false,
            message: roomDimensionWarnings.height,
          }
        : {}),
    },
    depth: {
      ...parseRoomDimensionInput(
        roomDimensionInputs.depth,
        roomDimensionMinimums.depth,
      ),
      ...(roomDimensionWarnings.depth
        ? {
            isValid: false,
            isEmpty: false,
            message: roomDimensionWarnings.depth,
          }
        : {}),
    },
  } satisfies Record<RoomDimensionId, RoomDimensionValidation>;
  const nextBedPlacement = useMemo(
    () => findNextBedPlacement(beds, safeRoomDimensions),
    [beds, safeRoomDimensions],
  );
  const occupiedWalls = useMemo(
    () => ({
      wallA: beds.some((bed) => bed.wallId === "wall-a"),
      wallB: beds.some((bed) => bed.wallId === "wall-b"),
      wallC: beds.some((bed) => bed.wallId === "wall-c"),
    }),
    [beds],
  );
  const wallBedFitBounds = useMemo<WallBedSceneFitBounds>(() => {
    const fitBeds =
      beds.length > 0 ? beds : [createDefaultBed(1, 0, "single")];
    const hasSideWallBeds = fitBeds.some((bed) => bed.wallId !== "wall-a");
    const occupiedWallCount = [
      occupiedWalls.wallA,
      occupiedWalls.wallB,
      occupiedWalls.wallC,
    ].filter(Boolean).length;
    const hasOnlySideWallBeds =
      occupiedWallCount === 1 &&
      (occupiedWalls.wallB || occupiedWalls.wallC);
    const wallAFitBeds = fitBeds.filter((bed) => bed.wallId === "wall-a");
    const visualIntervals = wallAFitBeds.map((bed) => {
      const interval = getBedInterval(bed);

      return {
        left: interval.left,
        right: interval.right,
      };
    });
    const wallAVisualWidth =
      visualIntervals.length > 0
        ? Math.max(...visualIntervals.map((interval) => interval.right)) -
          Math.min(...visualIntervals.map((interval) => interval.left))
        : 0;
    const width = hasOnlySideWallBeds
      ? safeRoomDimensions.depth
      : hasSideWallBeds
        ? Math.max(
            safeRoomDimensions.width,
            safeRoomDimensions.depth,
            wallAVisualWidth,
          )
        : wallAVisualWidth;
    const wallAForegroundZ =
      wallAFitBeds.length > 0
        ? Math.max(...wallAFitBeds.map((bed) => {
            const dimensions = getBedDimensions(bed);

            return getOpenBedForegroundZ(dimensions, getWallBedZ(dimensions));
          }))
        : WALL_BED_SCENE_LAYOUT.wallSurfaceZ;
    const foregroundZ = Math.max(
      wallAForegroundZ,
      hasSideWallBeds
        ? WALL_BED_SCENE_LAYOUT.wallSurfaceZ + safeRoomDimensions.depth
        : WALL_BED_SCENE_LAYOUT.wallSurfaceZ,
    );
    const maxY = Math.max(
      ...fitBeds.map(
        (bed) =>
          WALL_BED_SCENE_LAYOUT.contentYOffset +
          getBedAssemblyHeight(bed),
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
  }, [
    beds,
    occupiedWalls.wallA,
    occupiedWalls.wallB,
    occupiedWalls.wallC,
    safeRoomDimensions.depth,
    safeRoomDimensions.width,
  ]);
  const applyRoomDimensionValue = (
    dimension: RoomDimensionId,
    value: number,
  ) => {
    const normalizedValue = normalizeRoomDimensionMeters(value);
    const nextRoomDimensions = {
      ...safeRoomDimensions,
      [dimension]: normalizedValue,
    };
    const wallOrder: WallId[] =
      dimension === "depth"
        ? ["wall-b", "wall-c", "wall-a"]
        : ["wall-a", "wall-b", "wall-c"];
    const nextBeds = findValidBedLayout(
      beds,
      nextRoomDimensions,
      dimension === "width" || dimension === "depth" ? wallOrder : undefined,
    );

    if (nextBeds === null) {
      return false;
    }

    setRoomDimensions((currentDimensions) => ({
      ...currentDimensions,
      [dimension]: normalizedValue,
    }));

    if (dimension === "width" || dimension === "depth") {
      setBeds(nextBeds);
      setOffsetInputErrors({});
      setOffsetInputValues({});
    }

    return true;
  };
  const updateRoomDimensionInput = (
    dimension: RoomDimensionId,
    value: string,
  ) => {
    setRoomDimensionWarnings((currentWarnings) => ({
      ...currentWarnings,
      [dimension]: "",
    }));
    setRoomDimensionInputs((currentInputs) => ({
      ...currentInputs,
      [dimension]: value,
    }));
  };
  const commitRoomDimensionInput = (dimension: RoomDimensionId) => {
    const minimumValue = roomDimensionMinimums[dimension];
    const inputValue = roomDimensionInputs[dimension];
    const normalizedValue = inputValue.trim();
    const rawCentimeters = normalizedValue
      ? evaluateArithmeticExpression(normalizedValue)
      : null;
    const rawValue =
      rawCentimeters === null || !Number.isFinite(rawCentimeters)
        ? null
        : rawCentimeters / 100;

    if (rawValue !== null && rawValue > ROOM_DIMENSION_MAX_METERS) {
      if (!applyRoomDimensionValue(dimension, ROOM_DIMENSION_MAX_METERS)) {
        return;
      }

      setRoomDimensionInputs((currentInputs) => ({
        ...currentInputs,
        [dimension]: formatRoomDimensionInputValue(ROOM_DIMENSION_MAX_METERS),
      }));
      setRoomDimensionWarnings((currentWarnings) => ({
        ...currentWarnings,
        [dimension]: createRoomDimensionMaximumMessage(
          ROOM_DIMENSION_MAX_METERS,
        ),
      }));

      return;
    }

    if (
      !normalizedValue ||
      (rawValue !== null && rawValue > 0 && rawValue < minimumValue)
    ) {
      if (!applyRoomDimensionValue(dimension, minimumValue)) {
        return;
      }

      setRoomDimensionInputs((currentInputs) => ({
        ...currentInputs,
        [dimension]: formatRoomDimensionInputValue(minimumValue),
      }));
      setRoomDimensionWarnings((currentWarnings) => ({
        ...currentWarnings,
        [dimension]: createRoomDimensionMinimumMessage(minimumValue),
      }));

      return;
    }

    const parsedValue = parseRoomDimensionInput(
      inputValue,
      minimumValue,
    );

    if (!parsedValue.isValid) {
      return;
    }

    if (!applyRoomDimensionValue(dimension, parsedValue.value)) {
      return;
    }

    setRoomDimensionWarnings((currentWarnings) => ({
      ...currentWarnings,
      [dimension]: "",
    }));
    setRoomDimensionInputs((currentInputs) => ({
      ...currentInputs,
      [dimension]: formatRoomDimensionInputValue(
        normalizeRoomDimensionMeters(parsedValue.value),
      ),
    }));
  };
  const updateBedType = (
    bedId: number,
    orientation: BedOrientation,
    size: VerticalWallBedSize,
  ) => {
    const targetBed = beds.find((bed) => bed.id === bedId);

    if (!targetBed) {
      return false;
    }

    if (
      targetBed.orientation === orientation &&
      targetBed.size === size
    ) {
      return true;
    }

    const placement = findBedTypeChangePlacement(
      beds,
      targetBed,
      {
        orientation,
        size,
      },
      safeRoomDimensions,
    );

    if (!placement) {
      setOffsetInputErrors((currentErrors) => ({
        ...currentErrors,
        [bedId]: "Insufficient space.",
      }));

      return false;
    }

    setBeds(renameCabinets(placement.beds));
    setCameraZoomResetKey((currentKey) => currentKey + 1);
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );

    return true;
  };
  const updateBedWall = (bedId: number, wallId: WallId) => {
    const targetBed = beds.find((bed) => bed.id === bedId);

    if (!targetBed || targetBed.wallId === wallId) {
      return;
    }

    const placement = findBedWallPlacement(
      beds,
      targetBed,
      wallId,
      safeRoomDimensions,
    );

    if (!placement) {
      setOffsetInputErrors((currentErrors) => ({
        ...currentErrors,
        [bedId]: "Insufficient space.",
      }));

      return;
    }

    setBeds(placement.beds);
    setCameraZoomResetKey((currentKey) => currentKey + 1);
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );
  };
  const updateBedTexture = (textureUrl: string) => {
    const texture = bedTextures.find((option) => option.url === textureUrl);

    if (!texture) {
      return;
    }

    setSelectedBedTextureId(texture.id);
  };
  const updateBedPosition = (bedId: number, positionCm: number) => {
    setBeds((currentBeds) => {
      const targetBed = currentBeds.find((bed) => bed.id === bedId);

      if (!targetBed) {
        return currentBeds;
      }

      const wallLength = getWallLength(targetBed.wallId, safeRoomDimensions);

      return currentBeds.map((bed) =>
        bed.id === bedId
          ? {
              ...bed,
              offsetCm: getBedOffsetFromPositionCentimeters(
                targetBed,
                positionCm,
                wallLength,
              ),
            }
          : bed,
      );
    });
  };
  const getOffsetInputValue = (bed: WallBedConfig) =>
    offsetInputValues[bed.id] ??
    formatOffsetCentimeters(
      getBedPositionCentimeters(
        bed,
        getWallLength(bed.wallId, safeRoomDimensions),
      ),
    );
  const getOffsetError = (bedId: number) => offsetInputErrors[bedId] ?? "";
  const clearOffsetInputValue = (bedId: number) => {
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );
  };
  const updateOffsetInput = (bedId: number, value: string) => {
    const targetBed = beds.find((bed) => bed.id === bedId);
    const parsedPosition = parseOffsetInput(value);

    setOffsetInputValues((currentValues) => ({
      ...currentValues,
      [bedId]:
        value.trim() !== "" && parsedPosition !== null
          ? formatOffsetCentimeters(parsedPosition)
          : value,
    }));

    if (!targetBed) {
      return;
    }

    const positionBounds = getBedPositionBoundsCentimeters(
      beds,
      targetBed,
      safeRoomDimensions,
    );

    if (!positionBounds) {
      return;
    }

    if (value.trim() === "") {
      setOffsetInputErrors((currentErrors) => ({
        ...currentErrors,
        [bedId]: createOffsetMinimumMessage(positionBounds.min),
      }));

      return;
    }

    if (parsedPosition === null) {
      setOffsetInputErrors((currentErrors) => ({
        ...currentErrors,
        [bedId]: "Enter a number.",
      }));

      return;
    }

    if (parsedPosition < positionBounds.min) {
      setOffsetInputErrors((currentErrors) => ({
        ...currentErrors,
        [bedId]: createOffsetMinimumMessage(positionBounds.min),
      }));

      return;
    }

    if (parsedPosition > positionBounds.max) {
      setOffsetInputErrors((currentErrors) => ({
        ...currentErrors,
        [bedId]: createOffsetMaximumMessage(positionBounds.max),
      }));

      return;
    }

    const wallLength = getWallLength(targetBed.wallId, safeRoomDimensions);
    const center =
      getBedOffsetFromPositionCentimeters(
        targetBed,
        parsedPosition,
        wallLength,
      ) / 100;
    const allowedRanges = getAllowedBedCenterRanges(
      beds,
      targetBed,
      safeRoomDimensions,
    );

    if (
      !isBedCenterAllowed(
        beds,
        targetBed,
        center,
        allowedRanges,
        safeRoomDimensions,
      )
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

    if (!targetBed) {
      return;
    }

    const positionBounds = getBedPositionBoundsCentimeters(
      beds,
      targetBed,
      safeRoomDimensions,
    );

    if (!positionBounds) {
      return;
    }

    let committedPosition = parsedPosition;

    if (
      inputValue.trim() === "" ||
      (parsedPosition !== null && parsedPosition < positionBounds.min)
    ) {
      committedPosition = positionBounds.min;
    } else if (
      parsedPosition !== null &&
      parsedPosition > positionBounds.max
    ) {
      committedPosition = positionBounds.max;
    }

    if (committedPosition === null) {
      return;
    }

    if (
      committedPosition === positionBounds.min ||
      committedPosition === positionBounds.max
    ) {
      updateBedPosition(bedId, committedPosition);
      setOffsetInputErrors((currentErrors) =>
        removeRecordEntry(currentErrors, bedId),
      );
      clearOffsetInputValue(bedId);

      return;
    }

    const wallLength = getWallLength(targetBed.wallId, safeRoomDimensions);
    const center =
      getBedOffsetFromPositionCentimeters(
        targetBed,
        committedPosition,
        wallLength,
      ) / 100;
    const allowedRanges = getAllowedBedCenterRanges(
      beds,
      targetBed,
      safeRoomDimensions,
    );

    if (
      !isBedCenterAllowed(
        beds,
        targetBed,
        center,
        allowedRanges,
        safeRoomDimensions,
      )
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

    const wallLength = getWallLength(targetBed.wallId, safeRoomDimensions);
    const currentPosition = getBedPositionCentimeters(
      targetBed,
      wallLength,
    );
    const allowedRanges = getAllowedBedCenterRanges(
      beds,
      targetBed,
      safeRoomDimensions,
    );
    const nextCenter = getClosestAllowedCenter(
      beds,
      targetBed,
      allowedRanges,
      getBedOffsetFromPositionCentimeters(
        targetBed,
        currentPosition + direction,
        wallLength,
      ) / 100,
      safeRoomDimensions,
    );

    if (nextCenter === undefined) {
      return;
    }

    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    clearOffsetInputValue(bedId);
    setBeds((currentBeds) =>
      currentBeds.map((bed) =>
        bed.id === bedId
          ? {
              ...bed,
              offsetCm: roundOffsetCentimeters(nextCenter * 100),
            }
          : bed,
      ),
    );
  };
  const addCabinet = (
    bedId: number,
    cabinetType: CabinetOptionId,
    placement: CabinetPlacement,
    overbedType: HorizontalOverbedCabinetType =
      TOP_WALL_BED_CABINET_OPTION.id,
  ) => {
    const targetBed = beds.find((bed) => bed.id === bedId);

    if (!targetBed) {
      return false;
    }

    const cabinetIds = beds.flatMap((bed) =>
      bed.cabinets.map((cabinet) => cabinet.id),
    );
    const nextCabinetId =
      cabinetIds.length > 0 ? Math.max(...cabinetIds) + 1 : 1;
    const cabinetPlacement = getCabinetAdditionPlacement(
      beds,
      targetBed,
      cabinetType,
      placement,
      safeRoomDimensions,
      nextCabinetId,
      overbedType,
    );

    if (!cabinetPlacement) {
      return false;
    }

    setBeds(renameCabinets(cabinetPlacement.beds));
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );

    return true;
  };
  const updateCabinetWidth = (
    bedId: number,
    cabinetId: number,
    widthCm: number,
  ) => {
    const targetBed = beds.find((bed) => bed.id === bedId);
    const cabinet = targetBed?.cabinets.find(
      (candidateCabinet) => candidateCabinet.id === cabinetId,
    );

    if (
      !targetBed ||
      !cabinet ||
      !isSideCabinet(cabinet) ||
      !(targetBed.standaloneCabinet
        ? getStandaloneCabinetWidthOptionsCm()
        : getCabinetWidthOptionsCm(cabinet.type)
      ).some((option) => option === widthCm)
    ) {
      return false;
    }

    if (cabinet.widthCm === widthCm) {
      return true;
    }

    const cabinetPlacement = getCabinetWidthPlacement(
      beds,
      targetBed,
      cabinetId,
      widthCm,
      safeRoomDimensions,
    );

    if (!cabinetPlacement) {
      return false;
    }

    setBeds(renameCabinets(cabinetPlacement.beds));
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );

    return true;
  };
  const updateCabinetHeight = (
    bedId: number,
    cabinetId: number,
    height: SideCabinetHeight,
  ) => {
    const targetBed = beds.find((bed) => bed.id === bedId);
    const cabinet = targetBed?.cabinets.find(
      (candidateCabinet) => candidateCabinet.id === cabinetId,
    );

    if (
      !targetBed ||
      !cabinet ||
      !isSideCabinet(cabinet) ||
      !isSideCabinetHeightAdjustable(targetBed, cabinet)
    ) {
      return false;
    }

    if (cabinet.height === height) {
      return true;
    }

    const candidateBed = {
      ...targetBed,
      cabinets: targetBed.cabinets.map((candidateCabinet) =>
        candidateCabinet.id === cabinetId && isSideCabinet(candidateCabinet)
          ? {
              ...candidateCabinet,
              doorStyle:
                height === "short" &&
                candidateCabinet.type === "cabinet-1" &&
                candidateCabinet.doorStyle === "half"
                  ? "none"
                  : candidateCabinet.doorStyle,
              height,
            }
          : candidateCabinet,
      ),
    };
    const cabinetPlacement = findCabinetChangePlacement(
      beds,
      targetBed,
      candidateBed,
      safeRoomDimensions,
    );

    if (!cabinetPlacement) {
      return false;
    }

    setBeds(renameCabinets(cabinetPlacement.beds));
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );

    return true;
  };
  const updateCabinetPlacement = (
    bedId: number,
    cabinetId: number,
    placement: SideCabinetPlacement,
  ) => {
    const targetBed = beds.find((bed) => bed.id === bedId);
    const cabinet = targetBed?.cabinets.find(
      (candidateCabinet) => candidateCabinet.id === cabinetId,
    );

    if (!targetBed || !cabinet || !isSideCabinet(cabinet)) {
      return false;
    }

    if (cabinet.placement === placement) {
      return true;
    }

    const cabinetPlacement = getCabinetSidePlacement(
      beds,
      targetBed,
      cabinet,
      placement,
      safeRoomDimensions,
    );

    if (!cabinetPlacement) {
      return false;
    }

    setBeds(renameCabinets(cabinetPlacement.beds));
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );

    return true;
  };
  const swapCabinet = (
    bedId: number,
    cabinetId: number,
    cabinetType: CabinetOptionId,
  ) => {
    const targetBed = beds.find((bed) => bed.id === bedId);
    const cabinet = targetBed?.cabinets.find(
      (candidateCabinet) => candidateCabinet.id === cabinetId,
    );

    if (!targetBed || !cabinet || !isSideCabinet(cabinet)) {
      return false;
    }

    if (cabinet.type === cabinetType) {
      return true;
    }

    const cabinetPlacement = getCabinetSwapPlacement(
      beds,
      targetBed,
      cabinet,
      cabinetType,
      safeRoomDimensions,
    );

    if (!cabinetPlacement) {
      return false;
    }

    setBeds(renameCabinets(cabinetPlacement.beds));
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );

    return true;
  };
  const swapOverbed = (
    bedId: number,
    cabinetId: number,
    overbedType: HorizontalOverbedCabinetType,
  ) => {
    const targetBed = beds.find((bed) => bed.id === bedId);
    const cabinet = targetBed?.cabinets.find(
      (candidateCabinet) => candidateCabinet.id === cabinetId,
    );

    if (!targetBed || !cabinet || !isTopCabinet(cabinet)) {
      return false;
    }

    if (cabinet.type === overbedType) {
      return true;
    }

    const cabinetPlacement = getOverbedSwapPlacement(
      beds,
      targetBed,
      cabinet,
      overbedType,
      safeRoomDimensions,
    );

    if (!cabinetPlacement) {
      return false;
    }

    setBeds(renameCabinets(cabinetPlacement.beds));
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );

    return true;
  };
  const updateCabinetDoorStyle = (
    bedId: number,
    cabinetId: number,
    doorStyle: CabinetDoorStyle,
  ) => {
    const targetBed = beds.find((bed) => bed.id === bedId);
    const targetCabinet = targetBed?.cabinets.find(
      (cabinet) => cabinet.id === cabinetId,
    );

    if (
      !targetBed ||
      !targetCabinet ||
      (isTopCabinet(targetCabinet) &&
        targetCabinet.type === "bookshelf-overbed" &&
        doorStyle !== "none") ||
      (doorStyle === "half" &&
        (!isSideCabinet(targetCabinet) ||
          !isSideCabinetSplitDoorAvailable(targetBed, targetCabinet)))
    ) {
      return;
    }

    const candidateBed = {
      ...targetBed,
      cabinets: targetBed.cabinets.map((cabinet) =>
        cabinet.id === cabinetId ? { ...cabinet, doorStyle } : cabinet,
      ),
    };
    const cabinetPlacement = findCabinetChangePlacement(
      beds,
      targetBed,
      candidateBed,
      safeRoomDimensions,
    );

    if (!cabinetPlacement) {
      return;
    }

    setBeds(renameCabinets(cabinetPlacement.beds));
  };
  const removeCabinet = (bedId: number, cabinetId: number) => {
    const targetBed = beds.find((bed) => bed.id === bedId);

    if (!targetBed) {
      return;
    }

    const candidateBed = {
      ...targetBed,
      cabinets: targetBed.cabinets.filter(
        (cabinet) => cabinet.id !== cabinetId,
      ),
    };

    if (candidateBed.cabinets.length === targetBed.cabinets.length) {
      return;
    }

    const cabinetPlacement = findCabinetChangePlacement(
      beds,
      targetBed,
      candidateBed,
      safeRoomDimensions,
    );

    if (!cabinetPlacement) {
      return;
    }

    setBeds(renameCabinets(cabinetPlacement.beds));
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );
  };
  const updateStandaloneCabinetType = (
    cabinetId: number,
    cabinetType: CabinetOptionId,
  ) => {
    const targetCabinet = beds.find((bed) => bed.id === cabinetId);

    if (!targetCabinet?.standaloneCabinet) {
      return false;
    }

    if (targetCabinet.standaloneCabinet.type === cabinetType) {
      return true;
    }

    const placement = getStandaloneCabinetTypePlacement(
      beds,
      targetCabinet,
      cabinetType,
      safeRoomDimensions,
    );

    if (!placement) {
      return false;
    }

    setBeds(renameStandaloneCabinetGroups(placement.beds));
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, cabinetId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, cabinetId),
    );

    return true;
  };
  const updateStandaloneCabinetWidth = (
    cabinetId: number,
    widthCm: number,
  ) => {
    const targetCabinet = beds.find((bed) => bed.id === cabinetId);

    if (
      !targetCabinet?.standaloneCabinet ||
      !getStandaloneCabinetWidthOptionsCm().some(
        (option) => option === widthCm,
      )
    ) {
      return false;
    }

    const candidateCabinet = {
      ...targetCabinet,
      cabinets: targetCabinet.cabinets.map((cabinet) =>
        isTopCabinet(cabinet)
          ? {
              ...cabinet,
              compartmentCount: widthCm >= 60 ? (2 as const) : (1 as const),
            }
          : cabinet,
      ),
      standaloneCabinet: {
        ...targetCabinet.standaloneCabinet,
        widthCm,
      },
    };
    const placement = findCabinetChangePlacement(
      beds,
      targetCabinet,
      candidateCabinet,
      safeRoomDimensions,
    );

    if (!placement) {
      return false;
    }

    setBeds(renameStandaloneCabinetGroups(placement.beds));

    return true;
  };
  const updateStandaloneCabinetHeight = (
    cabinetId: number,
    height: StandaloneCabinetHeight,
  ) => {
    const targetCabinet = beds.find((bed) => bed.id === cabinetId);

    if (!targetCabinet?.standaloneCabinet) {
      return false;
    }

    const candidateCabinet = {
      ...targetCabinet,
      standaloneCabinet: {
        ...targetCabinet.standaloneCabinet,
        height,
      },
    };
    const placement = findCabinetChangePlacement(
      beds,
      targetCabinet,
      candidateCabinet,
      safeRoomDimensions,
    );

    if (!placement) {
      return false;
    }

    setBeds(renameStandaloneCabinetGroups(placement.beds));

    return true;
  };
  const updateStandaloneCabinetDoorStyle = (
    cabinetId: number,
    doorStyle: CabinetDoorStyle,
  ) => {
    const targetCabinet = beds.find((bed) => bed.id === cabinetId);

    if (
      !targetCabinet?.standaloneCabinet ||
      (doorStyle === "half" &&
        targetCabinet.standaloneCabinet.type === "cabinet-2")
    ) {
      return;
    }

    const candidateCabinet = {
      ...targetCabinet,
      standaloneCabinet: {
        ...targetCabinet.standaloneCabinet,
        doorStyle,
      },
    };
    const placement = findCabinetChangePlacement(
      beds,
      targetCabinet,
      candidateCabinet,
      safeRoomDimensions,
    );

    if (placement) {
      setBeds(renameStandaloneCabinetGroups(placement.beds));
    }
  };
  const addStandaloneCabinet = (cabinetType: CabinetOptionId) => {
    const placement = findNextStandaloneCabinetPlacement(
      beds,
      cabinetType,
      safeRoomDimensions,
    );

    if (!placement) {
      return false;
    }

    const nextId =
      beds.length > 0 ? Math.max(...beds.map((bed) => bed.id)) + 1 : 1;
    const nextCabinets = renameStandaloneCabinetGroups(
      placement.beds.map((cabinet) =>
        cabinet.id === -1
          ? {
              ...cabinet,
              id: nextId,
              name: `Cabinet ${nextId}`,
            }
          : cabinet,
      ),
    );

    setBeds(nextCabinets);
    setConfigurationMode("cabinets");
    setCameraZoomResetKey((currentKey) => currentKey + 1);

    return true;
  };
  const addBed = () => {
    const placement = findNextBedPlacement(
      beds,
      safeRoomDimensions,
    );

    if (placement === null) {
      return;
    }

    const nextId =
      beds.length > 0 ? Math.max(...beds.map((bed) => bed.id)) + 1 : 1;
    const nextBeds = renameBeds(
      placement.beds.map((bed) =>
        bed.id === -1
          ? {
              ...bed,
              id: nextId,
              name: `Bed ${nextId}`,
            }
          : bed,
      ),
    );

    setBeds(nextBeds);
    setConfigurationMode("beds");
    setCameraZoomResetKey((currentKey) => currentKey + 1);
  };
  const removeBed = (bedId: number) => {
    setBeds((currentBeds) => {
      const remainingBeds = currentBeds.filter((bed) => bed.id !== bedId);

      if (remainingBeds.length === 0) {
        setConfigurationMode(null);
      }

      return configurationMode === "cabinets"
        ? renameStandaloneCabinetGroups(remainingBeds)
        : renameBeds(remainingBeds);
    });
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
    <div className="flex h-svh max-h-svh w-full flex-col gap-0 overflow-hidden p-4 sm:p-6 desktop-landscape:flex-row desktop-landscape:items-center desktop-landscape:gap-10 desktop-landscape:p-8 wide-desktop-landscape:p-10">
      <section
        className="wall-bed-scene-shell relative mx-auto h-[var(--mobile-canvas-height)] w-full shrink-0 max-w-full overflow-hidden rounded-[28px] border border-white/80 bg-[#fbfaf7] ring-1 ring-black/5 desktop-landscape:mx-0 desktop-landscape:h-auto desktop-landscape:aspect-[4/3] desktop-landscape:w-[min(61vw,calc(133.333svh-5.333rem))] desktop-landscape:max-w-none wide-desktop-landscape:w-[min(64vw,calc(133.333svh-6.667rem))]"
        style={
          {
            "--mobile-canvas-height": `${mobileCanvasHeightPercent}svh`,
          } as CSSProperties
        }
        aria-label="Interactive room furniture viewer"
      >
        <WallBedScene
          cameraZoomResetKey={cameraZoomResetKey}
          className="h-full min-h-0 bg-[#fbfaf7]"
          controlsClassName="inset-x-0 top-[2.5%] z-20 flex justify-center px-[4%]"
          fitBounds={wallBedFitBounds}
          isTopCornerViewActive={isTopCornerViewActive}
          occupiedWalls={occupiedWalls}
          primaryLightWall={beds[0]?.wallId}
          roomDimensions={safeRoomDimensions}
          showNames={showNames}
          controls={
            configurationMode === "cabinets" && !hasCabinetDoors ? null : (
            <div className="pointer-events-auto hidden w-full justify-center desktop-landscape:flex">
              <BedAndDoorControls
                areDoorsOpen={areCabinetDoorsOpen}
                closeBed={close}
                closeDoors={() => setAreCabinetDoorsOpen(false)}
                desktop
                hasCabinetDoors={hasCabinetDoors}
                isBedOpen={isOpen}
                openBed={open}
                openDoors={() => setAreCabinetDoorsOpen(true)}
                showBedControl={configurationMode !== "cabinets"}
              />
            </div>
            )
          }
        >
          {beds.map((bed) => {
            const dimensions = getBedDimensions(bed);
            const measurementMode = getBedMeasurementMode(bed, beds);
            const cabinetAddOns = createCabinetAddOns(
              bed,
              areCabinetDoorsOpen,
              showMeasurements,
              showNames,
              selectedBedTextureUrl,
            );
            const transform = getWallBedTransform(
              bed,
              dimensions,
              safeRoomDimensions,
            );

            if (bed.standaloneCabinet) {
              const standaloneDimensions =
                dimensions as VerticalWallBedDimensions;
              const mainCabinet = bed.standaloneCabinet;

              return (
                <group
                  key={bed.id}
                  position={transform.position}
                  rotation={transform.rotation}
                >
                  <Cabinet
                    compartmentCount={
                      mainCabinet.height === "tall"
                        ? TALL_SIDE_CABINET_COMPARTMENT_COUNT
                        : 4
                    }
                    dimensions={standaloneDimensions}
                    doorStyle={mainCabinet.doorStyle}
                    doorHinge="right"
                    height={standaloneDimensions.cabinet.height}
                    isOpen={areCabinetDoorsOpen}
                    label={showNames ? bed.name : undefined}
                    positionX={0}
                    showMeasurements={showMeasurements}
                    standalone
                    variant={mainCabinet.type}
                    width={standaloneDimensions.cabinet.width}
                    woodTextureUrl={selectedBedTextureUrl}
                  />
                  {cabinetAddOns.map((addOn) => (
                    <group key={addOn.id}>
                      {addOn.render({
                        dimensions: standaloneDimensions,
                        isOpen: false,
                      })}
                    </group>
                  ))}
                </group>
              );
            }

            return (
              <group
                key={bed.id}
                position={transform.position}
                rotation={transform.rotation}
              >
                {bed.orientation === "horizontal" ? (
                  <HorizontalWallBed
                    addOns={cabinetAddOns}
                    isOpen={isOpen}
                    dimensions={dimensions}
                    label={showNames ? bed.name : undefined}
                    measurementMode={measurementMode}
                    showMeasurements={showMeasurements}
                    size={bed.size}
                    woodTextureUrl={selectedBedTextureUrl}
                  />
                ) : (
                  <VerticalWallBed
                    addOns={cabinetAddOns}
                    isOpen={isOpen}
                    dimensions={dimensions}
                    label={showNames ? bed.name : undefined}
                    measurementMode={measurementMode}
                    showMeasurements={showMeasurements}
                    size={bed.size}
                    woodTextureUrl={selectedBedTextureUrl}
                  />
                )}
              </group>
            );
          })}
        </WallBedScene>
        <div
          className={`absolute right-3 top-3 z-30 sm:right-4 sm:top-4 ${
            hasCabinetDoors
              ? "desktop-landscape:bottom-4 desktop-landscape:top-auto"
              : ""
          }`}
        >
          <TopCornerCameraButton
            isActive={isTopCornerViewActive}
            small
            onToggle={() =>
              setIsTopCornerViewActive((isActive) => !isActive)
            }
          />
        </div>
      </section>

      {configurationMode === "cabinets" && !hasCabinetDoors ? null : (
      <div className="flex w-full shrink-0 justify-center py-1 desktop-landscape:hidden sm:py-1.5">
        <BedAndDoorControls
          areDoorsOpen={areCabinetDoorsOpen}
          closeBed={close}
          closeDoors={() => setAreCabinetDoorsOpen(false)}
          hasCabinetDoors={hasCabinetDoors}
          isBedOpen={isOpen}
          openBed={open}
          openDoors={() => setAreCabinetDoorsOpen(true)}
          showBedControl={configurationMode !== "cabinets"}
        />
      </div>
      )}

      <MobileCanvasResizeHandle
        canvasHeightPercent={mobileCanvasHeightPercent}
        onCanvasHeightChange={setMobileCanvasHeightPercent}
      />

      <aside className="flex min-h-0 w-full min-w-0 flex-1 desktop-landscape:mt-0 desktop-landscape:self-stretch desktop-landscape:items-start desktop-landscape:justify-center desktop-landscape:pt-4">
        <div className="mx-auto flex h-full min-h-0 w-full max-w-[38rem] flex-col pt-3 sm:pt-4 desktop-landscape:mx-0 desktop-landscape:max-h-[calc(100svh-2rem)] desktop-landscape:max-w-[42rem] desktop-landscape:pt-0">
          <div
            ref={parameterPanelRef}
            className={`flex min-h-0 w-full flex-1 touch-pan-y flex-col items-center gap-7 overflow-y-auto overscroll-contain px-2 pb-5 [overflow-anchor:none] [scrollbar-color:transparent_transparent] [scrollbar-gutter:auto] [scrollbar-width:none] [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#bdbdbd] [&::-webkit-scrollbar-thumb:hover]:bg-[#9a9a9a] sm:px-3 desktop-landscape:gap-7 desktop-landscape:px-8 desktop-landscape:[scrollbar-color:#b0b0b0_transparent] desktop-landscape:[scrollbar-gutter:stable] desktop-landscape:[scrollbar-width:thin] desktop-landscape:[&::-webkit-scrollbar]:w-2 ${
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
            <section className="flex w-full max-w-[32rem] flex-col gap-7 desktop-landscape:max-w-[36rem]">
              <div className="flex items-start gap-2 px-1">
                <h2 className="mt-[1.625rem] flex h-6 w-[5.5rem] min-w-0 shrink-0 items-center font-sans font-bold text-[#22352b] sm:mt-[1.6875rem] sm:h-[1.65rem] desktop-landscape:mt-7 desktop-landscape:h-7 desktop-landscape:w-[clamp(8.5rem,30%,10rem)]">
                  <span className="flex min-w-0 flex-1 desktop-landscape:hidden">
                    <AdaptivePillLabel
                      align="left"
                      maxFontSize={16}
                      text="Room size:"
                    />
                  </span>
                  <span className="hidden min-w-0 flex-1 desktop-landscape:flex">
                    <AdaptivePillLabel
                      align="left"
                      maxFontSize={ROOM_DIMENSIONS_TITLE_MAX_FONT_SIZE_PX}
                      text="Room dimensions:"
                    />
                  </span>
                </h2>
                <RoomDimensionControls
                  inputValues={roomDimensionInputs}
                  onInputCommit={commitRoomDimensionInput}
                  onInputChange={updateRoomDimensionInput}
                  validation={roomDimensionValidation}
                />
              </div>
              <SceneVisibilityControls
                isMeasurementsChecked={showMeasurements}
                isNamesChecked={showNames}
                onMeasurementChange={setShowMeasurements}
                onNamesChange={setShowNames}
              />
            </section>

            <BedControls
              beds={beds}
              bedTextures={bedTextures}
              canAddBed={nextBedPlacement !== null}
              mode={configurationMode}
              getOffsetError={getOffsetError}
              getOffsetInputValue={getOffsetInputValue}
              onAddCabinet={addCabinet}
              onAddBed={addBed}
              onAddStandaloneCabinet={addStandaloneCabinet}
              onCabinetDoorStyleChange={updateCabinetDoorStyle}
              onCabinetHeightChange={updateCabinetHeight}
              onCabinetPlacementChange={updateCabinetPlacement}
              onCabinetRemove={removeCabinet}
              onCabinetSwap={swapCabinet}
              onCabinetWidthChange={updateCabinetWidth}
              onOffsetInputBlur={commitOffsetInput}
              onOffsetInputChange={updateOffsetInput}
              onOffsetStep={stepOffsetInput}
              onStandaloneCabinetDoorStyleChange={
                updateStandaloneCabinetDoorStyle
              }
              onStandaloneCabinetHeightChange={
                updateStandaloneCabinetHeight
              }
              onStandaloneCabinetTypeChange={updateStandaloneCabinetType}
              onStandaloneCabinetWidthChange={updateStandaloneCabinetWidth}
              onOverbedSwap={swapOverbed}
              onRemove={removeBed}
              onTextureChange={updateBedTexture}
              onTypeChange={updateBedType}
              onWallChange={updateBedWall}
              roomDimensions={safeRoomDimensions}
              selectedTextureUrl={selectedBedTextureUrl}
              thumbnails={wallBedThumbnails}
              useStackedLayout={false}
            />
          </div>

          <PricePaySection
            beds={beds}
            roomDimensions={safeRoomDimensions}
          />
        </div>
      </aside>
    </div>
  );
}
