import { BED_OPTION_PALETTE_CLASS } from "../domain/constants";
import { getCabinetLabel, getOverbedLabel, getOverbedOptions } from "../domain/model";
import { type CabinetCategory, type CabinetOptionId, type CabinetPlacement, type CabinetPlacementAvailabilityByType, type OverbedSwapAvailability, type SideCabinetPlacement, type WallBedConfig, type WallBedThumbnailGroups } from "../domain/types";
import { OverbedOptionIcon, SideCabinetOptionIcon, SideCabinetPlacementToggle, SimpleVerticalSideAccessoryIcon } from "./CabinetFields";
import { ChevronIcon, createThumbnailPreviewStyle, PaletteSegmentedToggle } from "./ControlPrimitives";
import { scrollOpenDropdownIntoView } from "./dom-utils";
import { type HorizontalOverbedCabinetType, SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS, type SimpleVerticalSideAccessoryType, TOP_WALL_BED_CABINET_OPTION, WALL_BED_CABINET_OPTIONS } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export type AddCabinetDropdownProps = {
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

export function AddCabinetDropdown({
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

export type StandaloneCabinetAddDropdownProps = {
  availability: Record<CabinetOptionId, boolean>;
  compactParent?: boolean;
  onAdd: (cabinetType: CabinetOptionId) => boolean;
};

export function StandaloneCabinetAddDropdown({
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

