import { BED_PARAMETER_LABEL_CLASS, CABINET_CARD_TITLE_CLASS, OFFSET_INPUT_MAX_FONT_SIZE_PX } from "../domain/constants";
import { isSideCabinetHeightAdjustable, isSideCabinetSplitDoorAvailable } from "../domain/geometry";
import { getCabinetWidthOptionsCm, getStandaloneCabinetWidthOptionsCm } from "../domain/model";
import { type CabinetOptionId, type CabinetSwapAvailability, type OverbedSwapAvailability, type SideCabinetHeight, type SideCabinetPlacement, type SideCabinetPlacementAvailability, type ThumbnailUrlMap, type WallBedConfig, type WallBedSideCabinetConfig, type WallBedTopCabinetConfig } from "../domain/types";
import { CabinetDoorDropdown, SideCabinetHeightToggle, SideCabinetPlacementToggle } from "./CabinetFields";
import { CabinetSwapControl, OverbedSwapControl, SimpleVerticalSideAccessorySwapControl } from "./CabinetSwapControls";
import { AdaptivePillLabel, ArrowIcon, PaletteSegmentedToggle } from "./ControlPrimitives";
import { type CabinetDoorStyle } from "@/app/components/wall-beds/vertical-wall-bed/add-ons";
import { type HorizontalOverbedCabinetType, isSimpleHorizontalOverbedShelfType, type SimpleVerticalSideAccessoryType, TOP_WALL_BED_CABINET_OPTION } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { type ReactNode, useState } from "react";
import { type CollapseControlProps, AnimatedCollapse, CollapsibleTitle, RemoveControl } from "./CollapsibleControls";

type CabinetSectionHeaderProps = CollapseControlProps & {
  children: ReactNode;
  name: string;
  onRemove: () => void;
};

function CabinetSectionHeader({ children, isExpanded, name, onExpandedChange, onRemove }: CabinetSectionHeaderProps) {
  return (
    <div className="grid min-h-9 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-baseline gap-1 [&_[data-pill-label]]:flex">
      <div hidden={!isExpanded} className="z-30 min-w-0 max-w-full self-center justify-self-start desktop-landscape:-ml-[1.625rem]">
        {children}
      </div>
      <CollapsibleTitle name={name} isExpanded={isExpanded} onExpandedChange={onExpandedChange} className={`col-start-2 min-h-9 px-1 ${CABINET_CARD_TITLE_CLASS}`} />
      <div className={`z-30 col-start-3 min-w-0 max-w-full justify-self-end transition-[margin-right] duration-[260ms] ease-[ease] motion-reduce:transition-none ${isExpanded ? "-mr-1" : ""}`}>
        <RemoveControl inline name={name} onRemove={onRemove} />
      </div>
    </div>
  );
}

export type SimpleVerticalSideAccessoryControlSectionProps = CollapseControlProps & {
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

export function SimpleVerticalSideAccessoryControlSection({
  isExpanded,
  onExpandedChange,
  availability,
  cabinet,
  onOpenChange,
  onPlacementChange,
  onRemove,
  onSwap,
  placementAvailability,
}: SimpleVerticalSideAccessoryControlSectionProps) {
  return (
    <section data-showcase-cabinet={cabinet.id} data-collapsed={!isExpanded} className="relative mt-2 border-t-2 border-[#d4decf] pt-3">
      <CabinetSectionHeader name={cabinet.name} isExpanded={isExpanded} onExpandedChange={onExpandedChange} onRemove={onRemove}>
        <SimpleVerticalSideAccessorySwapControl
          availability={availability}
          cabinet={cabinet}
          onOpenChange={onOpenChange}
          onSwap={onSwap}
        />
      </CabinetSectionHeader>
      <AnimatedCollapse isExpanded={isExpanded}><div data-showcase-cabinet-body className="flow-root">
        <div className="mt-5">
          <SideCabinetPlacementToggle
            availability={placementAvailability}
            value={cabinet.placement}
            onChange={onPlacementChange}
          />
        </div>
      </div></AnimatedCollapse>
    </section>
  );
}

export type CabinetControlSectionProps = CollapseControlProps & {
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

export function CabinetControlSection({
  isExpanded,
  onExpandedChange,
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
    <section data-showcase-cabinet={cabinet.id} data-collapsed={!isExpanded} className="relative mt-2 border-t-2 border-[#d4decf] pt-3">
      <CabinetSectionHeader name={cabinet.name} isExpanded={isExpanded} onExpandedChange={onExpandedChange} onRemove={() => onRemove(cabinet.id)}>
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
      </CabinetSectionHeader>
      <AnimatedCollapse isExpanded={isExpanded}><div data-showcase-cabinet-body className="flow-root">
        <div
          className={`relative mt-5 grid w-full self-center gap-1.5 sm:gap-2.5 ${useStackedLayout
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
                className={`flex h-11 min-w-0 items-center gap-0.5 rounded-full border bg-[#fdfcf8] px-1 transition-colors sm:gap-1.5 sm:px-1.5 ${hasWidthError
                  ? "border-[#b86a5d] ring-2 ring-[#e9c7c0]"
                  : "border-[#ccd9c8] focus-within:border-[#8ca084]"
                  }`}
                role="group"
                aria-label={`${cabinet.name} width`}
                aria-describedby={hasWidthError ? widthErrorId : undefined}
                data-invalid={hasWidthError || undefined}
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
                className={`relative grid h-11 w-full grid-cols-2 overflow-hidden rounded-full border bg-[#fdfcf8] font-sans text-[0.82rem] font-semibold text-[#30483b] transition-colors ${hasWidthError
                  ? "border-[#b86a5d] ring-2 ring-[#e9c7c0]"
                  : "border-[#ccd9c8]"
                  }`}
                role="group"
                aria-label={`${cabinet.name} width`}
                aria-describedby={hasWidthError ? widthErrorId : undefined}
                data-invalid={hasWidthError || undefined}
              >
                <span
                  className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[#dfe8dc] transition-transform duration-300 ease-out ${cabinet.widthCm === 100 ? "translate-x-full" : "translate-x-0"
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
                    <AdaptivePillLabel text={`${widthCm} cm`} />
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
      </div></AnimatedCollapse>
    </section>
  );
}

export type TopCabinetControlSectionProps = CollapseControlProps & {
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

export function TopCabinetControlSection({
  isExpanded,
  onExpandedChange,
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
    <section data-showcase-cabinet={cabinet.id} data-collapsed={!isExpanded} className="relative mt-2 border-t-2 border-[#d4decf] pt-3">
      <CabinetSectionHeader name={cabinet.name} isExpanded={isExpanded} onExpandedChange={onExpandedChange} onRemove={() => onRemove(cabinet.id)}>
        {!isHorizontalQueenStandard ? (
          <OverbedSwapControl
            availability={overbedSwapAvailability}
            bed={bed}
            cabinet={cabinet}
            onOpenChange={onSwapOpenChange}
            onSwap={onSwap}
          />
        ) : null}
      </CabinetSectionHeader>
      <AnimatedCollapse isExpanded={isExpanded}><div data-showcase-cabinet-body className="flow-root">
        {hasParameters ? (
          <div className="mt-5">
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
      </div></AnimatedCollapse>
    </section>
  );
}

