import { formatTextureDisplayName } from "../domain/assets";
import { BED_CONTROL_FIELD_CLASS, BED_OPTION_PALETTE_CLASS, BED_TYPE_PILL_LABEL_MAX_FONT_SIZE_PX, DEFAULT_BED_TEXTURE_OPTION, FLOATING_DROPDOWN_VIEWPORT_PADDING_PX, TEXTURE_PALETTE_PREFERRED_MAX_HEIGHT_PX, WALL_OPTIONS } from "../domain/constants";
import { getWallLabel } from "../domain/model";
import { type BedOrientation, type BedSizeAvailabilityByOrientation, type BedTextureOption, type BedTypeUnavailabilityReason, type WallAvailability, type WallId } from "../domain/types";
import { AdaptivePillLabel, ChevronIcon, PaletteSegmentedToggle } from "./ControlPrimitives";
import { scrollOpenDropdownIntoView, scrollOpenFloatingDropdownAboveIntoView } from "./dom-utils";
import { VERTICAL_WALL_BED_SIZE_OPTIONS, type VerticalWallBedSize, WALL_BED_ORIENTATION_OPTIONS } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type WallSelectorDropdownProps = {
  availability: WallAvailability;
  bedName: string;
  onChange: (wallId: WallId) => void;
  onOpenChange?: (isOpen: boolean) => void;
  value: WallId;
};

export function WallSelectorDropdown({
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
                className={`flex h-9 w-full items-center justify-between gap-1 whitespace-nowrap rounded-[0.7rem] px-2.5 font-sans font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${
                  !isAvailable
                    ? "cursor-not-allowed text-[0.65rem] text-[#9aa394] opacity-60"
                    : isSelected
                      ? "bg-[#dfe8dc] text-xs text-[#22352b]"
                      : "text-xs text-[#30483b] hover:bg-[#eef3eb]"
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
                  <span className="text-[0.6rem] font-semibold">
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

export type TexturePickerProps = {
  className?: string;
  label: string;
  onChange: (textureUrl: string) => void;
  onOpenChange?: (isOpen: boolean) => void;
  textures: BedTextureOption[];
  value: string;
};

export type TexturePalettePosition = {
  left: number;
  maxHeight: number;
  top: number;
};

export function TexturePicker({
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

export type WallBedTypeDropdownProps = {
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

export function getBedTypeUnavailableMessage(
  reason: BedTypeUnavailabilityReason | null,
) {
  if (reason === "not-implemented") {
    return "Not available yet";
  }

  return "Insufficient space";
}

export function WallBedTypeDropdown({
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
    // Preserve the controlled preview state when the selected orientation changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
