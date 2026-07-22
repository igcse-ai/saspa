import { BED_CARD_TITLE_CLASS, BED_CARD_TITLE_MAX_FONT_SIZE_PX, BED_PARAMETER_LABEL_CLASS, OFFSET_STEP_CM } from "../domain/constants";
import { getWallLabel, isSideCabinet, isSimpleVerticalSideAccessory, isTopCabinet } from "../domain/model";
import { findNextStandaloneCabinetPlacement, getBedSizeAvailabilityByOrientation, getBedWallAvailability, getCabinetPlacementAvailability, getCabinetSidePlacementAvailability, getCabinetSwapAvailability, getOverbedAdditionAvailability, getOverbedSwapAvailability, getSimpleBedSizeAvailability, getStandaloneCabinetTypePlacement } from "../domain/transitions";
import { type BedOrientation, type BedTextureOption, type CabinetOptionId, type CabinetPlacement, type CabinetPlacementAvailabilityByType, type CabinetSwapAvailability, type ConfigurationMode, type SideCabinetHeight, type SideCabinetPlacement, type StandaloneCabinetHeight, type WallBedConfig, type WallBedThumbnailGroups, type WallId } from "../domain/types";
import { AddCabinetDropdown, StandaloneCabinetAddDropdown } from "./AddCabinetDropdowns";
import { CabinetControlSection, SimpleVerticalSideAccessoryControlSection, TopCabinetControlSection } from "./CabinetControlSections";
import { type BedControlCardProps } from "./control-types";
import { AdaptiveOffsetInput, AdaptivePillLabel, ArrowIcon, CloseIcon, PaletteSegmentedToggle } from "./ControlPrimitives";
import { StandaloneCabinetControlCard } from "./StandaloneCabinetControls";
import { TexturePicker, WallBedTypeDropdown, WallSelectorDropdown } from "./WallBedFields";
import { type CabinetDoorStyle } from "@/app/components/wall-beds/vertical-wall-bed/add-ons";
import { type HorizontalOverbedCabinetType, SIMPLE_WALL_BED_SIZE_OPTIONS, type SimpleWallBedSize, type VerticalWallBedSize, WALL_BED_CABINET_OPTIONS } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { type WallBedRoomDimensions } from "@/app/components/wall-beds/WallBedScene";
import { useMemo, useState } from "react";

export function BedControlCard({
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
  onSimpleSizeChange,
  onTextureChange,
  onTypeChange,
  onWallChange,
  sizeAvailabilityByOrientation,
  simpleSizeAvailability,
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

      {bed.size === "simple" ? (
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={BED_PARAMETER_LABEL_CLASS}>Size</span>
          <PaletteSegmentedToggle
            ariaLabel={`${bed.name} frame size in centimeters`}
            compact
            value={bed.simpleSize}
            options={SIMPLE_WALL_BED_SIZE_OPTIONS.map((option) => ({
              id: option.id,
              label:
                bed.orientation === "horizontal"
                  ? `${option.lengthCm} x ${option.widthCm}`
                  : `${option.widthCm} x ${option.lengthCm}`,
              disabled: !simpleSizeAvailability[option.id],
              disabledDescription: "Insufficient space",
            }))}
            onChange={(simpleSize) =>
              onSimpleSizeChange(bed.id, simpleSize)
            }
          />
        </div>
      ) : null}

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

export type BedControlsProps = {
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
  onSimpleSizeChange: (
    bedId: number,
    simpleSize: SimpleWallBedSize,
  ) => boolean;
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

export function BedControls({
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
  onSimpleSizeChange,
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
      {canAddBed ? "Add wall bed" : "Insufficient space"}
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
              onSimpleSizeChange={onSimpleSizeChange}
              onTextureChange={onTextureChange}
              onTypeChange={onTypeChange}
              onWallChange={onWallChange}
              sizeAvailabilityByOrientation={getBedSizeAvailabilityByOrientation(
                beds,
                bed,
                roomDimensions,
              )}
              simpleSizeAvailability={getSimpleBedSizeAvailability(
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

