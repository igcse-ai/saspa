import { COMPACT_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX, MOBILE_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX, OPEN_CLOSE_BUTTON_CLASS } from "../domain/constants";
import { AdaptivePillLabel } from "./ControlPrimitives";
import { useEffect, useId, useRef, useState } from "react";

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
      className={`relative grid w-full grid-cols-2 overflow-hidden rounded-full border border-transparent bg-[#fdfcf8] font-sans font-semibold text-[#30483b] ${
        compact
          ? roomy
            ? "h-11 text-[0.78rem]"
            : "h-11 text-[0.76rem]"
          : "h-11 text-[clamp(0.72rem,2cqw,0.95rem)]"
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
  hasCabinetDoors,
  isBedOpen,
  openBed,
  openDoors,
  showBedControl = true,
}: BedAndDoorControlsProps) {
  const hasMultipleControls = hasCabinetDoors && showBedControl;
  return (
    <div className={`flex w-full max-w-[14.5rem] flex-col items-center gap-2 sm:flex-row sm:justify-center ${hasMultipleControls ? "sm:max-w-[22rem]" : ""}`}>
      {showBedControl ? (
        <div className="w-full min-w-0 sm:flex-1">
          <OpenCloseToggle
            compact={hasCabinetDoors}
            isOpen={isBedOpen}
            open={openBed}
            close={closeBed}
          />
        </div>
      ) : null}
      {hasCabinetDoors ? (
        <div className="w-full min-w-0 sm:flex-1">
          <OpenCloseToggle
            compact
            isOpen={areDoorsOpen}
            itemLabel="door"
            open={openDoors}
            close={closeDoors}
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

export function SceneVisibilityMenu({
  isMeasurementsChecked,
  isNamesChecked,
  onMeasurementChange,
  onNamesChange,
}: SceneVisibilityControlsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent | FocusEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        className="flex h-11 w-11 items-center justify-center rounded-full border border-transparent bg-[#fdfcf8] text-[#405a49] hover:bg-[#eef3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]"
        aria-label="Display options"
        title="Display options"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((value) => !value)}
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2" />
          <circle cx="13" cy="6" r="2" /><circle cx="8" cy="12" r="2" /><circle cx="16" cy="18" r="2" />
        </svg>
      </button>
      {isOpen ? (
        <div id={panelId} className="absolute left-0 top-[calc(100%+0.5rem)] z-40 flex w-60 max-w-[calc(100vw-2rem)] flex-col gap-4 rounded-2xl border border-[#ccd9c8] bg-[#fdfcf8] p-4 shadow-[0_12px_32px_rgba(34,53,43,0.15)]" role="group" aria-label="Display options">
          <SceneVisibilityToggle isChecked={isMeasurementsChecked} label="Show measurements" onChange={onMeasurementChange} />
          <SceneVisibilityToggle isChecked={isNamesChecked} label="Show names" onChange={onNamesChange} />
        </div>
      ) : null}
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
          ? "h-11 w-11"
          : compact
            ? "h-10 w-10"
            : "h-12 w-12 sm:h-14 sm:w-14"
      } ${
        isActive
          ? "border-transparent bg-[#dfe8dc] text-[#22352b]"
          : "border-transparent bg-[#fdfcf8] text-[#405a49] hover:bg-[#eef3eb]"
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
            ? "h-5 w-5"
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
