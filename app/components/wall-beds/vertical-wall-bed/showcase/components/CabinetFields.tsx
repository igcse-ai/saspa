import { BED_CONTROL_FIELD_CLASS, BED_OPTION_PALETTE_CLASS } from "../domain/constants";
import { getBedDimensions } from "../domain/geometry";
import { type CabinetOptionId, type SideCabinetHeight, type SideCabinetPlacement, type SideCabinetPlacementAvailability, type WallBedCabinetConfig, type WallBedConfig, type WallBedSideCabinetConfig } from "../domain/types";
import { AdaptivePillLabel, ChevronIcon, PaletteSegmentedToggle } from "./ControlPrimitives";
import { scrollOpenDropdownIntoView } from "./dom-utils";
import { CABINET_TOP_LEVEL, type CabinetDoorStyle, VERTICAL_TOP_CABINET_HEIGHT } from "@/app/components/wall-beds/vertical-wall-bed/add-ons";
import { type HorizontalOverbedCabinetType, isSimpleHorizontalOverbedShelfType, type SimpleVerticalSideAccessoryType, TOP_WALL_BED_CABINET_OPTION } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { useCallback, useEffect, useRef, useState } from "react";

export type CabinetDoorDropdownProps = {
  allowSplitDoor: boolean;
  cabinet: WallBedCabinetConfig;
  disabled?: boolean;
  fullDoorLabel: string;
  onChange: (doorStyle: CabinetDoorStyle) => void;
  onOpenChange?: (isOpen: boolean) => void;
  useStackedLayout: boolean;
};

export function CabinetDoorDropdown({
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

export type SideCabinetHeightToggleProps = {
  cabinet: WallBedSideCabinetConfig;
  standalone?: boolean;
  onChange: (height: SideCabinetHeight) => boolean;
};

export function SideCabinetHeightToggle({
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

export type SideCabinetPlacementToggleProps = {
  availability: SideCabinetPlacementAvailability;
  onChange: (placement: SideCabinetPlacement) => void;
  value: SideCabinetPlacement | null;
};

export function SideCabinetPlacementToggle({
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

export type ThumbnailClothesHangerProps = {
  drop: number;
  left: number;
  right: number;
  scale?: number;
  top: number;
};

export function ThumbnailClothesHanger({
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

export function SideCabinetOptionIcon({ type }: { type: CabinetOptionId }) {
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

export function SimpleVerticalSideAccessoryIcon({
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

export function OverbedOptionIcon({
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
  const isHorizontalTwinBookshelf =
    type === "bookshelf-overbed" &&
    bed.orientation === "horizontal" &&
    bed.size === "twin";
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
          {horizontalDividers(isHorizontalTwinBookshelf ? 2 : 3)}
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
