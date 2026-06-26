"use client";

import { useMemo, useState } from "react";
import {
  WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
  WallBedScene,
  WALL_BED_SCENE_LAYOUT,
  type WallBedSceneFitBounds,
  type WallBedRoomDimensions,
} from "../WallBedScene";
import {
  DEFAULT_VERTICAL_WALL_BED_SIZE,
  VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE,
  VERTICAL_WALL_BED_SIZE_OPTIONS,
  type VerticalWallBedDimensions,
  type VerticalWallBedSize,
} from "./constants";
import { useVerticalWallBedControls } from "./use-vertical-wall-bed";
import { VerticalWallBed } from "./VerticalWallBed";

const CABINET_BACK_WALL_GAP = 0.051;
const TOGGLE_BUTTON_CLASS =
  "relative z-10 rounded-full px-4 text-center transition-colors duration-200 hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-6";
const OPEN_CLOSE_BUTTON_CLASS =
  "relative z-10 rounded-full px-[clamp(0.5rem,1.5cqw,1rem)] text-center transition-colors duration-200 hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const ROOM_DIMENSION_INPUT_CLASS =
  "min-w-0 flex-1 bg-transparent text-center font-sans text-[0.78rem] font-semibold text-[#22352b] outline-none placeholder:text-[#98a491] sm:text-base";
const BED_ROOM_CLEARANCE = 0.12;
const OPEN_BED_CAMERA_FOREGROUND_CLEARANCE = 0.22;
const OPEN_BED_CAMERA_VERTICAL_CLEARANCE = 0.1;

type BedOrientation = "vertical" | "horizontal";
type RoomDimensionId = keyof WallBedRoomDimensions;
type RoomDimensionInputValues = Record<RoomDimensionId, string>;
type RoomDimensionMinimums = Record<RoomDimensionId, number>;
type RoomDimensionValidation = {
  isValid: boolean;
  isEmpty: boolean;
  message: string;
  value: number;
};

const ROOM_DIMENSION_FIELDS = [
  { id: "width", label: "Room width" },
  { id: "depth", label: "Room depth" },
  { id: "height", label: "Room height" },
] as const satisfies ReadonlyArray<{
  id: RoomDimensionId;
  label: string;
}>;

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

type OrientationToggleProps = {
  selectedOrientation: BedOrientation;
  onSelectOrientation: (orientation: BedOrientation) => void;
};

function OrientationToggle({
  selectedOrientation,
  onSelectOrientation,
}: OrientationToggleProps) {
  const isVertical = selectedOrientation === "vertical";

  return (
    <div
      className="relative grid h-14 w-full max-w-[26rem] grid-cols-2 overflow-hidden rounded-full border border-[#d3ddd0] bg-[#fdfcf8] p-1 font-sans text-sm font-semibold text-[#30483b] shadow-[0_16px_36px_rgba(48,72,59,0.14)]"
      role="group"
      aria-label="Bed orientation"
    >
      <span
        className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[#dfe8dc] transition-transform duration-300 ease-out ${
          isVertical ? "translate-x-0" : "translate-x-full"
        }`}
        aria-hidden="true"
      />
      <button
        className={TOGGLE_BUTTON_CLASS}
        type="button"
        aria-pressed={isVertical}
        onClick={() => onSelectOrientation("vertical")}
      >
        Vertical
      </button>
      <button
        className={TOGGLE_BUTTON_CLASS}
        type="button"
        aria-pressed={!isVertical}
        onClick={() => onSelectOrientation("horizontal")}
      >
        Horizontal
      </button>
    </div>
  );
}

type BedSizeToggleProps = {
  selectedSize: VerticalWallBedSize;
  onSelectSize: (size: VerticalWallBedSize) => void;
};

const SIZE_TOGGLE_THUMB_TRANSLATE = {
  single: "translate-x-0",
  twin: "translate-x-full",
  queen: "translate-x-[200%]",
} satisfies Record<VerticalWallBedSize, string>;

function BedSizeToggle({
  selectedSize,
  onSelectSize,
}: BedSizeToggleProps) {
  return (
    <div
      className="relative grid h-14 w-full max-w-[26rem] grid-cols-3 overflow-hidden rounded-full border border-[#d3ddd0] bg-[#fdfcf8] p-1 font-sans text-sm font-semibold text-[#30483b] shadow-[0_16px_36px_rgba(48,72,59,0.14)]"
      role="group"
      aria-label="Bed size"
    >
      <span
        className={`absolute inset-y-1 left-1 w-[calc(33.333333%-0.25rem)] rounded-full bg-[#dfe8dc] transition-transform duration-300 ease-out ${
          SIZE_TOGGLE_THUMB_TRANSLATE[selectedSize]
        }`}
        aria-hidden="true"
      />

      {VERTICAL_WALL_BED_SIZE_OPTIONS.map((option) => (
        <button
          key={option.id}
          className={TOGGLE_BUTTON_CLASS}
          type="button"
          aria-pressed={selectedSize === option.id}
          onClick={() => onSelectSize(option.id)}
        >
          {option.label}
        </button>
      ))}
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
    <label className="flex w-full max-w-[26rem] items-center gap-2 px-1 font-sans text-sm font-semibold text-[#30483b]">
      <input
        checked={isChecked}
        className="h-4 w-4 accent-[#8ca084]"
        type="checkbox"
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <span>Show measurements</span>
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

function getRoomDimensionMinimums(
  dimensions: VerticalWallBedDimensions,
  wallBedZ: number,
): RoomDimensionMinimums {
  const { cabinet } = dimensions;
  const wallRenderScale = WALL_BED_SCENE_LAYOUT.wallRenderScale;

  return {
    width: roundRoomDimensionMinimum(
      (cabinet.width + BED_ROOM_CLEARANCE * 2) / wallRenderScale,
    ),
    height: roundRoomDimensionMinimum(
      (cabinet.height + BED_ROOM_CLEARANCE) / wallRenderScale,
    ),
    depth: roundRoomDimensionMinimum(
      getOpenBedForegroundZ(dimensions, wallBedZ) -
        WALL_BED_SCENE_LAYOUT.wallSurfaceZ,
    ),
  };
}

function parseRoomDimensionInput(
  input: string,
  minimumValue: number,
): RoomDimensionValidation {
  const normalizedInput = input.trim().replace(",", ".");
  const invalidValue = {
    isValid: false,
    isEmpty: false,
    message: "Enter centimeters only.",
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

  if (!/^\d+(?:\.\d*)?$/.test(normalizedInput)) {
    return invalidValue;
  }

  const value = Number(normalizedInput) / 100;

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
        className="h-5 w-5"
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
        <path d="M8.5 12h7" />
      </svg>
    </button>
  );
}

type RoomDimensionControlsProps = {
  inputValues: RoomDimensionInputValues;
  isTopCornerViewActive: boolean;
  onInputChange: (dimension: RoomDimensionId, value: string) => void;
  onToggleTopCornerView: () => void;
  validation: Record<RoomDimensionId, RoomDimensionValidation>;
};

function RoomDimensionControls({
  inputValues,
  isTopCornerViewActive,
  onInputChange,
  onToggleTopCornerView,
  validation,
}: RoomDimensionControlsProps) {
  return (
    <div
      className="flex w-full max-w-[30rem] items-start gap-1.5 sm:max-w-[26rem] sm:gap-3"
      role="group"
      aria-label="Room measurements"
    >
      <div className="grid min-w-0 flex-1 grid-cols-3 gap-1.5 sm:gap-3">
        {ROOM_DIMENSION_FIELDS.map((field) => {
          const fieldValidation = validation[field.id];
          const isInvalid =
            !fieldValidation.isValid && !fieldValidation.isEmpty;
          const messageId = `room-${field.id}-message`;

          return (
            <label key={field.id} className="min-w-0">
              <span className="mb-1 block px-0.5 font-sans text-[0.58rem] font-semibold leading-tight text-[#596d60] sm:mb-2 sm:px-1 sm:text-xs">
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
                  inputMode="decimal"
                  value={inputValues[field.id]}
                  aria-invalid={isInvalid}
                  aria-describedby={messageId}
                  onChange={(event) =>
                    onInputChange(field.id, event.currentTarget.value)
                  }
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

      <div className="pt-4 sm:pt-6">
        <TopCornerCameraButton
          isActive={isTopCornerViewActive}
          onToggle={onToggleTopCornerView}
        />
      </div>
    </div>
  );
}

export function VerticalWallBedShowcase() {
  const { isOpen, open, close } = useVerticalWallBedControls();
  const [selectedOrientation, setSelectedOrientation] =
    useState<BedOrientation>("vertical");
  const [selectedSize, setSelectedSize] = useState<VerticalWallBedSize>(
    DEFAULT_VERTICAL_WALL_BED_SIZE,
  );
  const [showMeasurements, setShowMeasurements] = useState(true);
  const [isTopCornerViewActive, setIsTopCornerViewActive] = useState(false);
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
  const dimensions = VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE[selectedSize];
  const { cabinet } = dimensions;
  const wallBedZ =
    WALL_BED_SCENE_LAYOUT.wallSurfaceZ +
    cabinet.depth / 2 +
    CABINET_BACK_WALL_GAP;
  const roomDimensionMinimums = getRoomDimensionMinimums(dimensions, wallBedZ);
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
  const wallBedFitBounds = useMemo<WallBedSceneFitBounds>(() => {
    const openBedForegroundZ = getOpenBedForegroundZ(dimensions, wallBedZ);
    const openBedWidth =
      Math.max(
        dimensions.cabinet.width,
        dimensions.bed.width + dimensions.leg.width * 2,
      ) +
      BED_ROOM_CLEARANCE * 2;

    return {
      foregroundZ: openBedForegroundZ,
      maxY:
        WALL_BED_SCENE_LAYOUT.contentYOffset + dimensions.cabinet.height,
      minY:
        WALL_BED_SCENE_LAYOUT.floorWorldY -
        OPEN_BED_CAMERA_VERTICAL_CLEARANCE,
      width: openBedWidth,
    };
  }, [dimensions, wallBedZ]);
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

    setRoomDimensions((currentDimensions) => ({
      ...currentDimensions,
      [dimension]: parsedValue.value,
    }));
  };

  return (
    <div className="flex min-h-svh w-full flex-col gap-6 p-4 sm:gap-8 sm:p-6 lg:flex-row lg:items-center lg:gap-10 lg:p-8 xl:p-10">
      <section
        className="relative mx-auto aspect-[4/3] w-full max-w-[calc(133.333svh-2.667rem)] overflow-hidden rounded-[28px] border border-white/80 bg-[#fbfaf7] shadow-[0_24px_70px_rgba(31,28,24,0.14),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(99,87,69,0.08)] ring-1 ring-black/5 sm:max-w-[calc(133.333svh-4rem)] lg:mx-0 lg:w-[min(64vw,calc(133.333svh-5.333rem))] lg:max-w-none xl:w-[min(66vw,calc(133.333svh-6.667rem))]"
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
          <group position={[0, 0, wallBedZ]}>
            <VerticalWallBed
              isOpen={isOpen}
              dimensions={dimensions}
              showMeasurements={showMeasurements}
            />
          </group>
        </WallBedScene>
      </section>

      <aside className="-mt-4.5 w-full min-w-0 sm:-mt-5.5 lg:mt-0 lg:flex lg:flex-1 lg:self-stretch lg:items-start lg:justify-center lg:pt-4">
        <div className="mx-auto flex max-h-[min(30rem,50svh)] w-full max-w-[34rem] flex-col items-center gap-5 overflow-y-auto overscroll-contain px-10 pb-16 pt-8 lg:mx-0 lg:max-h-[calc(100svh-8rem)]">
          <section className="flex w-full max-w-[26rem] flex-col gap-4">
            <MeasurementVisibilityToggle
              isChecked={showMeasurements}
              onChange={setShowMeasurements}
            />
            <OrientationToggle
              selectedOrientation={selectedOrientation}
              onSelectOrientation={setSelectedOrientation}
            />
            <BedSizeToggle
              selectedSize={selectedSize}
              onSelectSize={setSelectedSize}
            />
          </section>

          <section className="flex w-full max-w-[26rem] flex-col gap-3">
            <RoomDimensionControls
              inputValues={roomDimensionInputs}
              isTopCornerViewActive={isTopCornerViewActive}
              onInputChange={updateRoomDimensionInput}
              onToggleTopCornerView={() =>
                setIsTopCornerViewActive((isActive) => !isActive)
              }
              validation={roomDimensionValidation}
            />
          </section>
        </div>
      </aside>
    </div>
  );
}
