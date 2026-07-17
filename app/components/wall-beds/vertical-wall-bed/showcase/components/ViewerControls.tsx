import { COMPACT_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX, MOBILE_CANVAS_KEYBOARD_STEP_PERCENT, MOBILE_CANVAS_MAX_HEIGHT_PERCENT, MOBILE_CANVAS_MIN_HEIGHT_PERCENT, MOBILE_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX, OPEN_CLOSE_BUTTON_CLASS } from "../domain/constants";
import { AdaptivePillLabel } from "./ControlPrimitives";
import { type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, useCallback, useRef, useState } from "react";

export type OpenCloseToggleProps = {
  compact?: boolean;
  isOpen: boolean;
  itemLabel?: "bed" | "door";
  roomy?: boolean;
  open: () => void;
  close: () => void;
};

export function OpenCloseToggle({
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
            : "h-10 text-[0.76rem]"
          : "h-[clamp(2.4rem,7cqw,3.5rem)] text-[clamp(0.72rem,2cqw,1rem)] desktop-landscape:h-[clamp(2.15rem,6.5cqw,3.25rem)] desktop-landscape:text-[clamp(0.68rem,1.8cqw,0.95rem)]"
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
                COMPACT_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX +
                (roomy ? 1 : 0.5)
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
                COMPACT_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX +
                (roomy ? 1 : 0.5)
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

export type BedAndDoorControlsProps = {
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

export function BedAndDoorControls({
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
      ? "w-[10.5rem] shrink-0"
      : "w-[49%] max-w-[10rem] shrink-0"
    : "w-[clamp(10.5rem,31cqw,14.5rem)] shrink-0 desktop-landscape:w-[clamp(9.75rem,27cqw,13.75rem)]";

  return (
    <div
      className={`flex items-center gap-1.5 sm:gap-2 ${
        hasMultipleControls
          ? desktop
            ? "w-auto justify-center gap-3"
            : "w-full justify-between"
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

export type SceneVisibilityToggleProps = {
  compactOnMobile?: boolean;
  isChecked: boolean;
  label: string;
  onChange: (isChecked: boolean) => void;
};

export function SceneVisibilityToggle({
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

export type SceneVisibilityControlsProps = {
  isMeasurementsChecked: boolean;
  isNamesChecked: boolean;
  onMeasurementChange: (isChecked: boolean) => void;
  onNamesChange: (isChecked: boolean) => void;
};

export type MobileCanvasResizeState = {
  pointerId: number;
  startHeightPercent: number;
  startY: number;
  viewportHeight: number;
};

export function SceneVisibilityControls({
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

export type MobileCanvasResizeHandleProps = {
  canvasHeightPercent: number;
  onCanvasHeightChange: (heightPercent: number) => void;
};

export function clampMobileCanvasHeightPercent(heightPercent: number) {
  return Math.min(
    MOBILE_CANVAS_MAX_HEIGHT_PERCENT,
    Math.max(MOBILE_CANVAS_MIN_HEIGHT_PERCENT, heightPercent),
  );
}

export function MobileCanvasResizeHandle({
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

export type TopCornerCameraButtonProps = {
  compact?: boolean;
  isActive: boolean;
  onToggle: () => void;
  small?: boolean;
};

export function TopCornerCameraButton({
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
