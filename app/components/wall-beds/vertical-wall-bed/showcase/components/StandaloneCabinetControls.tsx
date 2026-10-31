import { BED_CARD_TITLE_CLASS, BED_CONTROL_FIELD_CLASS, BED_OPTION_PALETTE_CLASS, BED_PARAMETER_LABEL_CLASS, FURNITURE_CARD_HEADER_CLASS, OFFSET_STEP_CM, TEMPORARILY_HIDE_CARD_COLOR_PICKERS } from "../domain/constants";
import { getCabinetLabel, getStandaloneCabinetWidthOptionsCm } from "../domain/model";
import { type CabinetOptionId, type CabinetSwapAvailability, type StandaloneCabinetHeight, type WallBedSideCabinetConfig } from "../domain/types";
import { AddCabinetDropdown } from "./AddCabinetDropdowns";
import { AnimatedCollapse, CollapsibleTitle, RemoveControl, useCollapsibleItems } from "./CollapsibleControls";
import { CabinetControlSection, TopCabinetControlSection } from "./CabinetControlSections";
import { CabinetDoorDropdown, SideCabinetOptionIcon } from "./CabinetFields";
import { type BedControlCardProps } from "./control-types";
import { AdaptiveOffsetInput, AdaptivePillLabel, ArrowIcon, ChevronIcon, PaletteSegmentedToggle } from "./ControlPrimitives";
import { scrollOpenDropdownIntoView } from "./dom-utils";
import { TexturePicker, WallSelectorDropdown } from "./WallBedFields";
import { type CabinetDoorStyle } from "@/app/components/wall-beds/vertical-wall-bed/add-ons";
import { WALL_BED_CABINET_OPTIONS } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { useCallback, useEffect, useRef, useState } from "react";

export type StandaloneCabinetTypeDropdownProps = {
  availability: CabinetSwapAvailability;
  cabinetName: string;
  onChange: (cabinetType: CabinetOptionId) => boolean;
  onOpenChange?: (isOpen: boolean) => void;
  value: CabinetOptionId;
};

export function StandaloneCabinetTypeDropdown({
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
        <AdaptivePillLabel text={getCabinetLabel(value)} />
        <span className="shrink-0 text-[#6d7d6f]">
          <ChevronIcon isOpen={isOpen} />
        </span>
      </button>

      {isOpen ? (
        <div
          ref={paletteRef}
          className={`${BED_OPTION_PALETTE_CLASS} left-0 grid w-[min(22rem,calc(100vw-3rem))] grid-cols-3 gap-2`}
          data-type-dropdown
          role="listbox"
          aria-label={`${cabinetName} type options`}
        >
          {WALL_BED_CABINET_OPTIONS.map((option) => {
            const isAvailable = availability[option.id];
            const isSelected = value === option.id;

            return (
              <button
                key={option.id}
                className={`min-w-0 rounded-xl p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] ${isSelected ? "bg-[#dfe8dc]" : "hover:bg-[#eef3eb]"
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

export type CabinetWidthEditorProps = {
  cabinetName: string;
  onChange: (widthCm: number) => boolean;
  widthCm: number;
};

export function CabinetWidthEditor({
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
      className={`flex h-11 min-w-0 items-center gap-0.5 rounded-full border bg-[#fdfcf8] px-1 sm:gap-1.5 sm:px-1.5 ${hasError ? "border-[#b86a5d] ring-2 ring-[#e9c7c0]" : "border-[#ccd9c8]"
        }`}
      role="group"
      aria-label={`${cabinetName} width`}
      data-invalid={hasError || undefined}
    >
      <button
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#405a49] hover:bg-[#eef3eb] sm:h-8 sm:w-8 disabled:opacity-35"
        type="button"
        aria-label={`Decrease ${cabinetName} width`}
        disabled={currentIndex <= 0}
        onClick={() => changeWidth(widthOptions[currentIndex - 1])}
      >
        <ArrowIcon direction="left" />
      </button>
      <output className="min-w-0 flex-1 text-center font-sans font-semibold text-[#30483b]">
        <AdaptivePillLabel text={String(widthCm)} />
      </output>
      <span className="shrink-0 whitespace-nowrap rounded-full bg-[#eaf0e6] px-1.5 py-0.5 font-sans text-[0.64rem] font-semibold text-[#405a49] sm:px-2.5 sm:py-1 sm:text-[0.7rem]">
        cm
      </span>
      <button
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#405a49] hover:bg-[#eef3eb] sm:h-8 sm:w-8 disabled:opacity-35"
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

export type StandaloneCabinetControlCardProps = Omit<
  BedControlCardProps,
  | "onSimpleSizeChange"
  | "onTypeChange"
  | "simpleSizeAvailability"
  | "sizeAvailabilityByOrientation"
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

export function StandaloneCabinetControlCard({
  isExpanded,
  onExpandedChange,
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
  const cabinetCollapse = useCollapsibleItems(cabinetGroup.cabinets.map((cabinet) => cabinet.id));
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
      data-showcase-card={cabinetGroup.id}
      data-cabinet-ids={cabinetGroup.cabinets.map((cabinet) => cabinet.id).join(",")}
      data-collapsed={!isExpanded}
      data-sizing-key="standalone-cabinet"
      className={`relative flex w-full flex-col rounded-[1.65rem] border-0 bg-[#f7f5ef] px-2 py-3 shadow-[0_8px_18px_rgba(48,72,59,0.08)] sm:px-4 desktop-landscape:px-[2.125rem] desktop-landscape:py-4 ${isDropdownOpen ? "z-[2000]" : "z-0"
        }`}
    >
      {!TEMPORARILY_HIDE_CARD_COLOR_PICKERS && (
        <RemoveControl name={cabinetGroup.name} isExpanded={isExpanded} onRemove={() => onRemove(cabinetGroup.id)} />
      )}
      <div data-showcase-core className="flex flex-col">
        <div className={`${FURNITURE_CARD_HEADER_CLASS} ${isExpanded ? "-mt-1 mb-1" : ""} ${isExpanded || TEMPORARILY_HIDE_CARD_COLOR_PICKERS ? "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]" : "grid-cols-1"}`}>
          <div hidden={!isExpanded} className="z-30 min-w-0 max-w-full justify-self-start">
            <WallSelectorDropdown
              availability={wallAvailability}
              bedName={cabinetGroup.name}
              value={cabinetGroup.wallId}
              onChange={(wallId) => onWallChange(cabinetGroup.id, wallId)}
              onOpenChange={setIsDropdownOpen}
            />
          </div>
          <CollapsibleTitle name={cabinetGroup.name} isExpanded={isExpanded} onExpandedChange={onExpandedChange} className={`min-h-9 ${TEMPORARILY_HIDE_CARD_COLOR_PICKERS ? "col-start-2 px-1" : isExpanded ? "px-1" : "px-10"} ${BED_CARD_TITLE_CLASS}`} />
          {/* TEMPORARY: keep the same X in place when collapsed; the shared flag restores the picker. */}
          <div hidden={!isExpanded && !TEMPORARILY_HIDE_CARD_COLOR_PICKERS} className={`z-30 min-w-0 max-w-full justify-self-end ${TEMPORARILY_HIDE_CARD_COLOR_PICKERS ? "col-start-3" : "self-center"}`}>
            {TEMPORARILY_HIDE_CARD_COLOR_PICKERS ? (
              <RemoveControl name={cabinetGroup.name} inline onRemove={() => onRemove(cabinetGroup.id)} />
            ) : (
              <TexturePicker
                label={`${cabinetGroup.name} color`}
                textures={bedTextures}
                value={selectedTextureUrl}
                onChange={onTextureChange}
                onOpenChange={setIsDropdownOpen}
              />
            )}
          </div>
        </div>
        <AnimatedCollapse isExpanded={isExpanded}>
          <div data-showcase-primary className="flex flex-col gap-3 pt-4">
            <div className={`relative grid w-full gap-2.5 ${useStackedLayout ? "grid-cols-1" : "grid-cols-2"}`}>
              <div data-showcase-preview-field className="flex min-w-0 flex-col gap-1.5">
                <span className={BED_PARAMETER_LABEL_CLASS}>Type</span>
                <StandaloneCabinetTypeDropdown
                  availability={mainTypeAvailability}
                  cabinetName={cabinetGroup.name}
                  value={mainCabinet.type}
                  onChange={(type) => onMainTypeChange(cabinetGroup.id, type)}
                  onOpenChange={setIsDropdownOpen}
                />
              </div>

              <div data-showcase-preview-field className="flex min-w-0 flex-col gap-1.5">
                <label className={BED_PARAMETER_LABEL_CLASS} htmlFor={offsetInputId}>
                  Position from left wall
                </label>
                <span data-setting-field aria-invalid={Boolean(offsetError) || undefined} className={`flex h-11 min-w-0 items-center gap-0.5 rounded-full border bg-[#fdfcf8] px-1 sm:gap-1.5 sm:px-1.5 ${offsetError ? "border-[#b86a5d] ring-2 ring-[#e9c7c0]" : "border-[#ccd9c8]"}`}>
                  <button
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#405a49] hover:bg-[#eef3eb] sm:h-8 sm:w-8"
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
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-[#eaf0e6] px-1.5 py-0.5 font-sans text-[0.64rem] font-semibold text-[#405a49] sm:px-2.5 sm:py-1 sm:text-[0.7rem]">cm</span>
                  <button
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#405a49] hover:bg-[#eef3eb] sm:h-8 sm:w-8"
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

          </div>
        </AnimatedCollapse>
      </div>
      {cabinetGroup.cabinets.length > 0 ? <AnimatedCollapse isExpanded={isExpanded}><div className="flex flex-col gap-3 pt-3">
        {cabinetGroup.cabinets.map((cabinet) =>
          cabinet.placement === "top" ? (
            <TopCabinetControlSection
              isExpanded={cabinetCollapse.isExpanded(cabinet.id)}
              onExpandedChange={() => cabinetCollapse.toggle(cabinet.id)}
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
              isExpanded={cabinetCollapse.isExpanded(cabinet.id)}
              onExpandedChange={() => cabinetCollapse.toggle(cabinet.id)}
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

      </div></AnimatedCollapse> : null}
      <AnimatedCollapse isExpanded={isExpanded}>
        <div data-showcase-addition className="pt-3">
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
        </div>
      </AnimatedCollapse>
    </article>
  );
}
