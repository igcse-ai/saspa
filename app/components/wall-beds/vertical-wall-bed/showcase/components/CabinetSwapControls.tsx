import { getOverbedOptions } from "../domain/model";
import { type CabinetOptionId, type CabinetSwapAvailability, type OverbedSwapAvailability, type SideCabinetPlacement, type SideCabinetPlacementAvailability, type ThumbnailUrlMap, type WallBedConfig, type WallBedSideCabinetConfig, type WallBedTopCabinetConfig } from "../domain/types";
import { OverbedOptionIcon, SideCabinetOptionIcon, SimpleVerticalSideAccessoryIcon } from "./CabinetFields";
import { createThumbnailPreviewStyle, SwapIcon } from "./ControlPrimitives";
import { scrollOpenDropdownIntoView } from "./dom-utils";
import { type HorizontalOverbedCabinetType, SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS, type SimpleVerticalSideAccessoryType, WALL_BED_CABINET_OPTIONS } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { useCallback, useEffect, useRef, useState } from "react";

export type CabinetSwapControlProps = {
  availability: CabinetSwapAvailability;
  cabinet: WallBedSideCabinetConfig;
  onOpenChange?: (isOpen: boolean) => void;
  onPlacementChange: (placement: SideCabinetPlacement) => boolean;
  onSwap: (cabinetId: number, cabinetType: CabinetOptionId) => boolean;
  placementAvailability: SideCabinetPlacementAvailability;
  thumbnails: ThumbnailUrlMap;
};

export function CabinetSwapControl({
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

export type SimpleVerticalSideAccessorySwapControlProps = {
  availability: CabinetSwapAvailability;
  cabinet: WallBedSideCabinetConfig & {
    simpleAccessory: SimpleVerticalSideAccessoryType;
  };
  onOpenChange?: (isOpen: boolean) => void;
  onSwap: (cabinetId: number, cabinetType: CabinetOptionId) => boolean;
};

export function SimpleVerticalSideAccessorySwapControl({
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

export type OverbedSwapControlProps = {
  availability: OverbedSwapAvailability;
  bed: WallBedConfig;
  cabinet: WallBedTopCabinetConfig;
  onOpenChange?: (isOpen: boolean) => void;
  onSwap: (
    cabinetId: number,
    overbedType: HorizontalOverbedCabinetType,
  ) => boolean;
};

export function OverbedSwapControl({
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

